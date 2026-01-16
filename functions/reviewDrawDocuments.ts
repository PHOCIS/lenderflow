import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { drawRequestId } = await req.json();

        // Get draw request
        const drawRequest = await base44.asServiceRole.entities.DrawRequest.get(drawRequestId);
        if (!drawRequest) {
            return Response.json({ error: 'Draw request not found' }, { status: 404 });
        }

        // Get supporting documents
        const supportDocs = await base44.asServiceRole.entities.InboundDocument.filter({
            drawRequestId,
            type: 'DRAW_SUPPORT'
        });

        if (!supportDocs || supportDocs.length === 0) {
            return Response.json({ 
                error: 'No supporting documents uploaded for this draw request' 
            }, { status: 400 });
        }

        // Get account for context
        const account = await base44.asServiceRole.entities.PassportAccount.get(drawRequest.passportAccountId);

        // AI review of documents
        const docUrls = supportDocs.map(d => d.fileUrl);

        const aiReview = await base44.integrations.Core.InvokeLLM({
            prompt: `You are a construction draw compliance reviewer. Review these supporting documents for a draw request and identify any issues or flags.

Draw Request Details:
- Draw Number: ${drawRequest.drawNumber}
- Requested Amount: $${drawRequest.requestedAmount}
- Purpose/Notes: ${drawRequest.notes || 'Not provided'}
- Payment Method: ${drawRequest.paymentMethod}

Review for:
1. Amount Consistency: Does invoice/receipt total match requested amount?
2. Payee Name: Does payee name match destination bank details (if visible)?
3. Duplicate Detection: Does this invoice number appear to be a duplicate?
4. Scope of Work: Is scope of work clearly defined and property referenced?
5. Document Quality: Are documents clear, complete, and professional?

Provide:
- aiReviewStatus: PASS | FAIL | NEEDS_REVIEW
- flags: Array of specific issues found (e.g., "Invoice total $5,000 does not match requested $6,000")
- suggestedChecks: Array of recommended manual checks based on draw purpose
- summary: Brief summary for admin/approver`,
            file_urls: docUrls,
            response_json_schema: {
                type: "object",
                properties: {
                    aiReviewStatus: {
                        type: "string",
                        enum: ["PASS", "FAIL", "NEEDS_REVIEW"]
                    },
                    flags: {
                        type: "array",
                        items: { type: "string" }
                    },
                    suggestedChecks: {
                        type: "array",
                        items: { type: "string" }
                    },
                    summary: { type: "string" },
                    detectedAmounts: {
                        type: "array",
                        items: { type: "number" }
                    },
                    detectedPayees: {
                        type: "array",
                        items: { type: "string" }
                    },
                    detectedInvoiceNumbers: {
                        type: "array",
                        items: { type: "string" }
                    }
                }
            }
        });

        // Update draw request with AI review
        await base44.asServiceRole.entities.DrawRequest.update(drawRequestId, {
            aiReviewStatus: aiReview.aiReviewStatus,
            aiFlags: aiReview.flags || [],
            aiSuggestedChecks: aiReview.suggestedChecks || [],
            aiReviewedAt: new Date().toISOString(),
            aiReviewedBy: 'SYSTEM',
            supportingDocIds: supportDocs.map(d => d.id)
        });

        // Create audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'DRAW_REVIEWED',
            entityType: 'DrawRequest',
            entityId: drawRequestId,
            userId: 'SYSTEM',
            userEmail: 'ai-compliance@phocis.com',
            action: 'AI_DRAW_DOCUMENT_REVIEW',
            metadata: {
                status: aiReview.aiReviewStatus,
                flagCount: aiReview.flags?.length || 0,
                documentCount: supportDocs.length,
                timestamp: new Date().toISOString()
            }
        });

        return Response.json({
            success: true,
            aiReviewStatus: aiReview.aiReviewStatus,
            flags: aiReview.flags,
            suggestedChecks: aiReview.suggestedChecks,
            summary: aiReview.summary
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});