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

        // GATE: Required fields must be confirmed
        if (!closing.requiredFieldsConfirmed) {
            return Response.json({ 
                error: 'Required fields must be confirmed before compliance can run' 
            }, { status: 400 });
        }

        // GATE: Disclosures must be signed
        const disclosures = await base44.asServiceRole.entities.DisclosureSignature.filter({
            closingId,
            invalidatedAt: null
        });

        const hasPhocisDisclosure = disclosures.some(d => d.disclosureType === 'PHOCIS');
        const hasPassportDisclosure = disclosures.some(d => d.disclosureType === 'PASSPORT');

        if (!hasPhocisDisclosure || !hasPassportDisclosure) {
            return Response.json({ 
                error: 'Both PHOCIS and PASSPORT disclosures must be signed before compliance can run' 
            }, { status: 400 });
        }

        // Get account
        const account = await base44.asServiceRole.entities.PassportAccount.get(closing.accountId);

        const hudFields = closing.extractedHudFields || {};
        const jvFields = closing.extractedJvFields || {};

        // TILE 1: Amount Match
        const amountMatchResult = await runAmountMatchTile(hudFields, account);

        // TILE 2: License Posture
        const licensePo stureResult = await runLicensePostureTile(hudFields, account);

        // TILE 3: JV Risk
        const jvRiskResult = await runJvRiskTile(jvFields, account);

        // TILE 4: Interest-Bearing Review
        const interestBearingResult = await runInterestBearingReviewTile(account, hasPhocisDisclosure, hasPassportDisclosure);

        // Determine overall status
        const tiles = [amountMatchResult, licensePo stureResult, jvRiskResult, interestBearingResult];
        const hasFail = tiles.some(t => t.outcome === 'FAIL');
        const hasReview = tiles.some(t => t.outcome === 'NEEDS_REVIEW');

        const overallStatus = hasFail ? 'FAIL' : hasReview ? 'NEEDS_REVIEW' : 'PASS';

        const rationaleSummary = hasFail 
            ? 'Compliance check failed. Review findings and correct issues before account activation.'
            : hasReview
            ? 'Compliance check requires manual review. Address flagged items before proceeding.'
            : 'All compliance checks passed. Account ready for activation.';

        // Create audit run record (IMMUTABLE)
        const auditRun = await base44.asServiceRole.entities.ClosingAuditRun.create({
            closingId,
            createdBy: user.email,
            inputSnapshot: {
                requiredFields: {
                    propertyAddress: hudFields.propertyAddress?.value,
                    borrowerName: hudFields.borrowerName?.value,
                    loanAmount: hudFields.loanAmount?.value,
                    settlementDate: hudFields.settlementDate?.value
                },
                accountLane: {
                    earnEnabled: account.earnEnabled,
                    earnProgram: account.earnProgram,
                    clientEarnRate: account.clientEarnRate
                },
                hudDocId: closing.hudDocumentId,
                jvDocId: closing.jvDocumentId,
                disclosuresSigned: { phocis: hasPhocisDisclosure, passport: hasPassportDisclosure }
            },
            findingsSnapshot: {
                amountMatch: amountMatchResult,
                licensePosture: licensePo stureResult,
                jvRisk: jvRiskResult,
                interestBearingReview: interestBearingResult
            },
            scoreStatus: overallStatus,
            rationaleSummary,
            botVersion: 'v1.0-CA',
            sourceAttribution: buildSourceAttribution(hudFields, jvFields),
            hudExtractionConfidence: Object.keys(hudFields).reduce((acc, k) => {
                acc[k] = hudFields[k]?.confidence || 0;
                return acc;
            }, {}),
            jvExtractionConfidence: Object.keys(jvFields).reduce((acc, k) => {
                acc[k] = jvFields[k]?.confidence || 0;
                return acc;
            }, {})
        });

        // Create individual finding records
        for (const tile of tiles) {
            await base44.asServiceRole.entities.ComplianceFinding.create({
                auditRunId: auditRun.id,
                tileName: tile.tileName,
                outcome: tile.outcome,
                reason: tile.reason,
                evidence: tile.evidence,
                severity: tile.outcome === 'FAIL' ? 'HIGH' : tile.outcome === 'NEEDS_REVIEW' ? 'MEDIUM' : 'LOW'
            });
        }

        // Update closing
        await base44.asServiceRole.entities.Closing.update(closingId, {
            complianceStatus: overallStatus,
            latestAuditRunId: auditRun.id
        });

        // Create audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'WEBHOOK_RECEIVED',
            entityType: 'Closing',
            entityId: closingId,
            userId: user.id,
            userEmail: user.email,
            action: 'COMPLIANCE_RUN_COMPLETE',
            metadata: {
                status: overallStatus,
                auditRunId: auditRun.id,
                timestamp: new Date().toISOString()
            }
        });

        return Response.json({
            success: true,
            status: overallStatus,
            rationaleSummary,
            auditRunId: auditRun.id,
            findings: tiles
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});

function runAmountMatchTile(hudFields, account) {
    const loanAmount = hudFields.loanAmount?.value;
    const expectedDeposit = account.expectedDepositAmount;

    if (!loanAmount) {
        return {
            tileName: 'AMOUNT_MATCH',
            outcome: 'NEEDS_REVIEW',
            reason: 'Loan amount could not be extracted from HUD. Manual verification required.',
            evidence: { hudFields: 'loanAmount missing' }
        };
    }

    const tolerance = 100; // $100 tolerance
    const mismatch = expectedDeposit ? Math.abs(parseFloat(loanAmount) - parseFloat(expectedDeposit)) : 0;

    if (expectedDeposit && mismatch > tolerance) {
        return {
            tileName: 'AMOUNT_MATCH',
            outcome: 'FAIL',
            reason: `Loan amount $${loanAmount} differs from expected deposit $${expectedDeposit} by $${mismatch.toFixed(2)}. Exceeds tolerance of $${tolerance}.`,
            evidence: { 
                extractedLoanAmount: loanAmount,
                expectedDeposit,
                mismatch: mismatch.toFixed(2),
                source: hudFields.loanAmount?.source
            }
        };
    }

    return {
        tileName: 'AMOUNT_MATCH',
        outcome: 'PASS',
        reason: `Loan amount $${loanAmount} matches expected deposit within tolerance.`,
        evidence: { 
            extractedLoanAmount: loanAmount,
            source: hudFields.loanAmount?.source
        }
    };
}

function runLicensePostureTile(hudFields, account) {
    const lenderName = hudFields.lenderName?.value;
    const state = hudFields.state?.value;

    // Conservative rule-based check
    const reviewTriggers = [
        'individual',
        'sole proprietor',
        'private party'
    ];

    const triggersReview = lenderName && reviewTriggers.some(trigger => 
        lenderName.toLowerCase().includes(trigger)
    );

    if (triggersReview) {
        return {
            tileName: 'LICENSE_POSTURE',
            outcome: 'NEEDS_REVIEW',
            reason: `Lender entity "${lenderName}" may require license verification. Ops to verify licensing for ${state || 'CA'}.`,
            evidence: { 
                lenderName,
                state,
                source: hudFields.lenderName?.source
            }
        };
    }

    return {
        tileName: 'LICENSE_POSTURE',
        outcome: 'PASS',
        reason: 'Lender entity structure does not trigger additional license review.',
        evidence: { lenderName }
    };
}

function runJvRiskTile(jvFields, account) {
    if (!account.earnEnabled) {
        return {
            tileName: 'JV_RISK',
            outcome: 'PASS',
            reason: 'Account is not earn-enabled. JV agreement not required.',
            evidence: { earnEnabled: false }
        };
    }

    if (!jvFields || Object.keys(jvFields).length === 0) {
        return {
            tileName: 'JV_RISK',
            outcome: 'FAIL',
            reason: 'Earn-enabled account requires JV agreement. No JV document uploaded or extracted.',
            evidence: { jvFieldsPresent: false }
        };
    }

    const keyTermsSnippet = jvFields.keyTermsSnippet?.value;
    const templateVersion = jvFields.templateVersion?.value;

    if (!keyTermsSnippet) {
        return {
            tileName: 'JV_RISK',
            outcome: 'NEEDS_REVIEW',
            reason: 'JV agreement uploaded but key terms could not be extracted. Manual review required.',
            evidence: { keyTermsExtracted: false }
        };
    }

    return {
        tileName: 'JV_RISK',
        outcome: 'PASS',
        reason: `JV agreement present and parsed. Template: ${templateVersion || 'Standard'}. Key terms: "${keyTermsSnippet.substring(0, 100)}..."`,
        evidence: {
            keyTermsSnippet,
            templateVersion,
            source: jvFields.keyTermsSnippet?.source
        }
    };
}

function runInterestBearingReviewTile(account, hasPhocisDisclosure, hasPassportDisclosure) {
    if (!account.earnEnabled) {
        return {
            tileName: 'INTEREST_BEARING_REVIEW',
            outcome: 'PASS',
            reason: 'Account is not earn-enabled (TRADITIONAL lane). No interest-bearing disclosures required.',
            evidence: { earnEnabled: false, earnProgram: account.earnProgram }
        };
    }

    if (!hasPhocisDisclosure || !hasPassportDisclosure) {
        return {
            tileName: 'INTEREST_BEARING_REVIEW',
            outcome: 'FAIL',
            reason: 'Earn-enabled account requires signed PHOCIS and PASSPORT disclosures. Missing disclosures.',
            evidence: { hasPhocisDisclosure, hasPassportDisclosure }
        };
    }

    const clientRate = account.clientEarnRate || 0;
    const programDescription = account.earnProgram === 'STANDARD' 
        ? '1% Client Earn Rate (HUD + JV required)' 
        : account.earnProgram === 'SIDE_CAR'
        ? '3% Client Earn Rate (no HUD required)'
        : 'Unknown program';

    return {
        tileName: 'INTEREST_BEARING_REVIEW',
        outcome: 'PASS',
        reason: `Earn-enabled account (${account.earnProgram}). Client Earn Rate: ${clientRate}%. Both disclosures signed. ${programDescription}`,
        evidence: {
            earnProgram: account.earnProgram,
            clientEarnRate: clientRate,
            disclosuresSigned: true
        }
    };
}

function buildSourceAttribution(hudFields, jvFields) {
    const attribution = {};

    for (const [key, field] of Object.entries(hudFields)) {
        if (field?.source) {
            attribution[`hud_${key}`] = field.source;
        }
    }

    for (const [key, field] of Object.entries(jvFields)) {
        if (field?.source) {
            attribution[`jv_${key}`] = field.source;
        }
    }

    return attribution;
}