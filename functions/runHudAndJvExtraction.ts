import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { closingId } = await req.json();

        // Get closing record
        const closing = await base44.asServiceRole.entities.Closing.get(closingId);
        if (!closing) {
            return Response.json({ error: 'Closing not found' }, { status: 404 });
        }

        // Get HUD document
        const hudDoc = await base44.asServiceRole.entities.InboundDocument.get(closing.hudDocumentId);
        if (!hudDoc) {
            return Response.json({ error: 'HUD document not found' }, { status: 404 });
        }

        // Extract HUD fields using AI
        const hudExtractionResult = await base44.integrations.Core.InvokeLLM({
            prompt: `You are a HUD-1 Settlement Statement extraction assistant. Extract the following fields from this HUD document with confidence scores and source attribution.

Required fields to extract:
- propertyAddress: Full property address
- borrowerName: Full borrower name(s)
- borrowerAddress: Borrower mailing address
- sellerName: Seller name
- lenderName: Lender institution name
- lenderAddress: Lender address
- contractSalesPrice: Contract sales price (line 101)
- loanAmount: Principal amount of new loan (line 202)
- settlementDate: Settlement/closing date
- fundingDate: Funding date
- disbursementDate: Disbursement date
- fileNumber: File number
- grossAmountDueToBorrower: Gross amount due from borrower (line 120)
- totalPaidByBorrower: Total paid by/for borrower (line 220)
- cashAtSettlement: Cash at settlement from/to borrower (line 303)
- depositAmount: Deposit amount (line 201)
- settlementCharges: Settlement charges to borrower (line 103)
- county: County from property address
- state: State from property address

For each field, provide:
1. value: The extracted value
2. confidence: 0.0-1.0 confidence score
3. source: { page: number, line: "line number or section", snippet: "exact text snippet" }

If a field cannot be found or extracted, set confidence to 0 and value to null.`,
            file_urls: [hudDoc.fileUrl],
            response_json_schema: {
                type: "object",
                properties: {
                    fields: {
                        type: "object",
                        additionalProperties: {
                            type: "object",
                            properties: {
                                value: { type: ["string", "number", "null"] },
                                confidence: { type: "number" },
                                source: {
                                    type: "object",
                                    properties: {
                                        page: { type: "number" },
                                        line: { type: "string" },
                                        snippet: { type: "string" }
                                    }
                                }
                            }
                        }
                    },
                    extractionSummary: { type: "string" }
                }
            }
        });

        const hudFields = hudExtractionResult.fields || {};

        // Extract JV if present
        let jvFields = {};
        let jvExtractionConfidence = {};

        if (closing.jvDocumentId) {
            const jvDoc = await base44.asServiceRole.entities.InboundDocument.get(closing.jvDocumentId);
            
            if (jvDoc) {
                const jvExtractionResult = await base44.integrations.Core.InvokeLLM({
                    prompt: `You are a Joint Venture Agreement extraction assistant. Extract the following fields from this JV agreement with confidence scores and source attribution.

Required fields to extract:
- parties: Array of party names in the JV
- effectiveDate: Effective date of agreement
- propertyReference: Referenced property address or description
- revenueSplitTerms: Revenue or profit split terms
- responsibilities: Summary of each party's responsibilities
- templateVersion: Any version identifier or template reference
- terminationClause: Summary of termination provisions
- keyTermsSnippet: Brief quote of 1-2 key terms for evidence

For each field, provide:
1. value: The extracted value
2. confidence: 0.0-1.0 confidence score
3. source: { page: number, section: "section name", snippet: "exact text snippet" }`,
                    file_urls: [jvDoc.fileUrl],
                    response_json_schema: {
                        type: "object",
                        properties: {
                            fields: {
                                type: "object",
                                additionalProperties: {
                                    type: "object",
                                    properties: {
                                        value: { type: ["string", "number", "array", "null"] },
                                        confidence: { type: "number" },
                                        source: {
                                            type: "object",
                                            properties: {
                                                page: { type: "number" },
                                                section: { type: "string" },
                                                snippet: { type: "string" }
                                            }
                                        }
                                    }
                                }
                            },
                            extractionSummary: { type: "string" }
                        }
                    }
                });

                jvFields = jvExtractionResult.fields || {};
                jvExtractionConfidence = Object.keys(jvFields).reduce((acc, key) => {
                    acc[key] = jvFields[key]?.confidence || 0;
                    return acc;
                }, {});
            }
        }

        // Build confidence maps
        const hudExtractionConfidence = Object.keys(hudFields).reduce((acc, key) => {
            acc[key] = hudFields[key]?.confidence || 0;
            return acc;
        }, {});

        // Update closing record
        await base44.asServiceRole.entities.Closing.update(closingId, {
            extractedHudFields: hudFields,
            extractedJvFields: jvFields
        });

        // Update document extraction status
        await base44.asServiceRole.entities.InboundDocument.update(closing.hudDocumentId, {
            extractionStatus: 'COMPLETE'
        });

        if (closing.jvDocumentId) {
            await base44.asServiceRole.entities.InboundDocument.update(closing.jvDocumentId, {
                extractionStatus: 'COMPLETE'
            });
        }

        // Create audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'WEBHOOK_RECEIVED',
            entityType: 'Closing',
            entityId: closingId,
            userId: user.id,
            userEmail: user.email,
            action: 'HUD_JV_EXTRACTION_COMPLETE',
            metadata: {
                hudConfidence: hudExtractionConfidence,
                jvConfidence: jvExtractionConfidence,
                timestamp: new Date().toISOString()
            }
        });

        return Response.json({
            success: true,
            hudFields,
            jvFields,
            hudExtractionConfidence,
            jvExtractionConfidence
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});