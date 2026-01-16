import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await req.json();
        const {
            transactionId,
            reason,
            comment
        } = payload;

        // Validation: reason is mandatory
        if (!reason) {
            return Response.json({ 
                error: 'Validation failed', 
                details: 'reason is mandatory' 
            }, { status: 400 });
        }

        // Validation: supported reasons
        const validReasons = ['INCORRECTLY_CREATED', 'ON_CUSTOMER_REQUEST', 'INSUFFICIENT_FUNDS', 'OTHERS'];
        if (!validReasons.includes(reason)) {
            return Response.json({ 
                error: 'Validation failed', 
                details: `reason must be one of: ${validReasons.join(', ')}` 
            }, { status: 400 });
        }

        // Validation: comment required if reason = OTHERS
        if (reason === 'OTHERS' && !comment) {
            return Response.json({ 
                error: 'Validation failed', 
                details: 'comment is required when reason is OTHERS' 
            }, { status: 400 });
        }

        // Get transaction
        const transactions = await base44.asServiceRole.entities.Transaction.filter({
            id: transactionId
        });

        if (!transactions?.length) {
            return Response.json({ error: 'Transaction not found' }, { status: 404 });
        }

        const transaction = transactions[0];

        // Validation: only allow cancel from cancelable statuses
        const cancelableStatuses = ['SCHEDULED', 'PENDING'];
        if (!cancelableStatuses.includes(transaction.status)) {
            return Response.json({ 
                error: 'Cannot cancel transaction', 
                details: `Transaction status ${transaction.status} is not cancelable. Only SCHEDULED or PENDING transactions can be cancelled.` 
            }, { status: 400 });
        }

        // Update transaction to CANCEL_REQUESTED immediately
        await base44.asServiceRole.entities.Transaction.update(transactionId, {
            status: 'INITIATED',
            statusReason: `Cancel requested: ${reason}`,
            metadata: {
                ...transaction.metadata,
                cancelRequest: {
                    reason,
                    comment,
                    requestedBy: user.email,
                    requestedAt: new Date().toISOString()
                }
            }
        });

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = { reason };
        if (comment) {
            passportPayload.comment = comment;
        }

        const passportResponse = await fetch(
            `${passportApiUrl}/v1/transaction/id/${transaction.passportTransactionId}/cancel`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${passportApiKey}`
                },
                body: JSON.stringify(passportPayload)
            }
        );

        if (!passportResponse.ok) {
            const errorData = await passportResponse.text();
            
            // Revert transaction status
            await base44.asServiceRole.entities.Transaction.update(transactionId, {
                status: transaction.status,
                statusReason: transaction.statusReason,
                metadata: {
                    ...transaction.metadata,
                    cancelRequest: {
                        ...transaction.metadata?.cancelRequest,
                        failed: true,
                        error: errorData
                    }
                }
            });
            
            return Response.json({ 
                error: 'Passport API error', 
                details: errorData 
            }, { status: passportResponse.status });
        }

        // Success: 204 No Content from Passport
        // Final status update will come from webhook

        // Create audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'TRANSACTION_RECONCILED',
            entityType: 'Transaction',
            entityId: transactionId,
            userId: user.id,
            userEmail: user.email,
            action: 'TRANSACTION_CANCELLED',
            beforeState: { status: transaction.status },
            afterState: { status: 'FAILED', reason },
            metadata: { reason, comment }
        });

        return Response.json({
            success: true,
            message: 'Transaction cancelled successfully'
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});