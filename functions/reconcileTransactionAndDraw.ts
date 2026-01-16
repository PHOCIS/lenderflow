import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        const payload = await req.json();
        const { drawRequestId } = payload;

        // Get draw request
        const drawRequests = await base44.asServiceRole.entities.DrawRequest.filter({
            id: drawRequestId
        });

        if (!drawRequests?.length) {
            return Response.json({ error: 'Draw request not found' }, { status: 404 });
        }

        const drawRequest = drawRequests[0];

        if (!drawRequest.transactionId) {
            return Response.json({ error: 'No transaction linked to draw request' }, { status: 400 });
        }

        // Get transaction
        const transactions = await base44.asServiceRole.entities.Transaction.filter({
            id: drawRequest.transactionId
        });

        if (!transactions?.length) {
            return Response.json({ error: 'Transaction not found' }, { status: 404 });
        }

        const transaction = transactions[0];

        // Get ledger entries for this transaction
        const ledgerEntries = await base44.asServiceRole.entities.LedgerEntry.filter({
            transactionId: transaction.id
        });

        // Reconciliation checks
        const reconciliationResult = {
            matched: true,
            checks: [],
            mismatches: []
        };

        // Check 1: Amount match
        if (Math.abs(transaction.amount - drawRequest.approvedAmount) > 0.01) {
            reconciliationResult.matched = false;
            reconciliationResult.mismatches.push({
                field: 'amount',
                expected: drawRequest.approvedAmount,
                actual: transaction.amount,
                reason: 'Transaction amount does not match approved draw amount'
            });
        } else {
            reconciliationResult.checks.push('Amount matched');
        }

        // Check 2: Status is final
        if (!['COMPLETED', 'SETTLED'].includes(transaction.status)) {
            reconciliationResult.matched = false;
            reconciliationResult.mismatches.push({
                field: 'status',
                expected: 'COMPLETED or SETTLED',
                actual: transaction.status,
                reason: 'Transaction not in final settled state'
            });
        } else {
            reconciliationResult.checks.push('Transaction settled');
        }

        // Check 3: Ledger confirmation
        if (!ledgerEntries?.length) {
            reconciliationResult.matched = false;
            reconciliationResult.mismatches.push({
                field: 'ledger',
                reason: 'No ledger entries found for transaction'
            });
        } else {
            reconciliationResult.checks.push('Ledger entries exist');
        }

        // Check 4: ExternalId consistency
        if (!transaction.externalId) {
            reconciliationResult.matched = false;
            reconciliationResult.mismatches.push({
                field: 'externalId',
                reason: 'Transaction missing externalId'
            });
        } else {
            reconciliationResult.checks.push('ExternalId present');
        }

        // Update reconciliation status
        if (reconciliationResult.matched) {
            await base44.asServiceRole.entities.DrawRequest.update(drawRequestId, {
                reconciliationStatus: 'MATCHED',
                reconciledDate: new Date().toISOString()
            });

            // Audit log
            await base44.asServiceRole.entities.AuditLog.create({
                eventType: 'TRANSACTION_RECONCILED',
                entityType: 'DrawRequest',
                entityId: drawRequestId,
                userId: user.id,
                userEmail: user.email,
                action: 'RECONCILIATION_MATCHED',
                afterState: reconciliationResult,
                metadata: {
                    transactionId: transaction.id,
                    ledgerEntryCount: ledgerEntries.length
                }
            });

            return Response.json({
                success: true,
                reconciled: true,
                result: reconciliationResult
            });
        } else {
            // Create exception
            await base44.asServiceRole.entities.Exception.create({
                exceptionType: 'RECONCILIATION_MISMATCH',
                severity: 'HIGH',
                status: 'OPEN',
                entityType: 'DrawRequest',
                entityId: drawRequestId,
                transactionId: transaction.id,
                drawRequestId,
                title: `Reconciliation mismatch: Draw #${drawRequest.drawNumber}`,
                description: `Mismatches found: ${reconciliationResult.mismatches.map(m => m.reason).join(', ')}`,
                amount: drawRequest.approvedAmount,
                metadata: reconciliationResult
            });

            await base44.asServiceRole.entities.DrawRequest.update(drawRequestId, {
                reconciliationStatus: 'MISMATCH'
            });

            // Audit log
            await base44.asServiceRole.entities.AuditLog.create({
                eventType: 'TRANSACTION_RECONCILED',
                entityType: 'DrawRequest',
                entityId: drawRequestId,
                userId: user.id,
                userEmail: user.email,
                action: 'RECONCILIATION_MISMATCH',
                afterState: reconciliationResult,
                reason: 'Reconciliation failed'
            });

            return Response.json({
                success: true,
                reconciled: false,
                result: reconciliationResult
            }, { status: 200 });
        }

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});