import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Webhook validation (if Passport provides signature validation)
        const webhookSecret = Deno.env.get("PASSPORT_WEBHOOK_SECRET");
        const signature = req.headers.get("x-passport-signature");
        
        // TODO: Implement signature validation when Passport provides method
        
        const webhookPayload = await req.json();
        const {
            eventType,
            data,
            id: webhookId
        } = webhookPayload;

        // Process different event types
        if (eventType === 'transaction.completed' || eventType === 'transaction.settled' || eventType === 'transaction.processing') {
            const passportTransactionId = data.id?.toString();
            
            // Find transaction
            const transactions = await base44.asServiceRole.entities.Transaction.filter({
                passportTransactionId
            });

            if (transactions && transactions.length > 0) {
                const transaction = transactions[0];
                
                // Update transaction status
                await base44.asServiceRole.entities.Transaction.update(transaction.id, {
                    status: 'SETTLED',
                    statusReason: data.statusReason || 'Settled via webhook',
                    settledDate: new Date().toISOString(),
                    responsePayload: data
                });

                // If linked to draw request, update it to PAID
                if (transaction.drawRequestId) {
                    const drawRequests = await base44.asServiceRole.entities.DrawRequest.filter({
                        id: transaction.drawRequestId
                    });
                    
                    if (drawRequests && drawRequests.length > 0) {
                        await base44.asServiceRole.entities.DrawRequest.update(transaction.drawRequestId, {
                            status: 'PAID',
                            paidDate: new Date().toISOString(),
                            reconciliationStatus: 'MATCHED',
                            reconciledDate: new Date().toISOString()
                        });

                        // Audit log
                        await base44.asServiceRole.entities.AuditLog.create({
                            eventType: 'PAYMENT_CONFIRMED',
                            entityType: 'DrawRequest',
                            entityId: transaction.drawRequestId,
                            action: 'Draw payment confirmed via Passport webhook',
                            afterState: { status: 'PAID' },
                            metadata: {
                                webhookId,
                                webhookEvent: eventType,
                                passportTransactionId,
                                webhookData: data
                            }
                        });
                    }
                }

                // Create ledger entries
                await base44.asServiceRole.entities.LedgerEntry.create({
                    transactionId: transaction.id,
                    passportAccountId: transaction.toAccountId,
                    entryType: transaction.type === 'ACH_COLLECT' ? 'CREDIT' : 'DEBIT',
                    amount: transaction.amount,
                    description: data.description || transaction.type,
                    entryDate: new Date().toISOString(),
                    source: 'PASSPORT_WEBHOOK',
                    metadata: { webhookId, webhookData: data }
                });
            }
        }

        // Handle failed/returned transactions
        if (eventType === 'transaction.failed' || eventType === 'transaction.returned') {
            const passportTransactionId = data.id?.toString();
            
            const transactions = await base44.asServiceRole.entities.Transaction.filter({
                passportTransactionId
            });

            if (transactions && transactions.length > 0) {
                const transaction = transactions[0];
                
                await base44.asServiceRole.entities.Transaction.update(transaction.id, {
                    status: eventType === 'transaction.failed' ? 'FAILED' : 'RETURNED',
                    statusReason: data.statusReason || data.returnReason,
                    returnReason: data.returnReason,
                    responsePayload: data
                });

                // Update linked draw request
                if (transaction.drawRequestId) {
                    await base44.asServiceRole.entities.DrawRequest.update(transaction.drawRequestId, {
                        status: eventType === 'transaction.failed' ? 'FAILED' : 'RETURNED',
                        reconciliationStatus: 'MATCHED'
                    });
                }

                // Audit log for returns
                await base44.asServiceRole.entities.AuditLog.create({
                    eventType: 'TRANSACTION_RECONCILED',
                    entityType: 'Transaction',
                    entityId: transaction.id,
                    action: eventType === 'transaction.failed' ? 'TRANSACTION_FAILED' : 'TRANSACTION_RETURNED',
                    afterState: data,
                    metadata: {
                        webhookId,
                        returnReason: data.returnReason,
                        statusReason: data.statusReason
                    }
                });
            }
        }

        // Handle return events
        if (eventType === 'return.created') {
            const returnData = data;
            const passportTransactionId = returnData.returnAgainst?.id?.toString();
            
            if (passportTransactionId) {
                const transactions = await base44.asServiceRole.entities.Transaction.filter({
                    passportTransactionId
                });

                if (transactions?.length) {
                    await base44.asServiceRole.entities.Transaction.update(transactions[0].id, {
                        status: 'RETURNED',
                        statusReason: `Return: ${returnData.returnDetail?.reason}`,
                        returnReason: returnData.returnDetail?.reason,
                        metadata: {
                            ...transactions[0].metadata,
                            return: {
                                code: returnData.returnDetail?.code,
                                reason: returnData.returnDetail?.reason,
                                amount: returnData.amount
                            }
                        }
                    });
                }
            }
        }

        // Handle chargeback events
        if (eventType === 'chargeback.created') {
            const chargebackData = data;
            const passportTransactionId = chargebackData.chargebackAgainst?.id?.toString();
            
            if (passportTransactionId) {
                const transactions = await base44.asServiceRole.entities.Transaction.filter({
                    passportTransactionId
                });

                if (transactions?.length) {
                    await base44.asServiceRole.entities.Transaction.update(transactions[0].id, {
                        statusReason: `Chargeback: ${chargebackData.reason}`,
                        metadata: {
                            ...transactions[0].metadata,
                            chargeback: {
                                type: chargebackData.type,
                                amount: chargebackData.amount,
                                reason: chargebackData.reason,
                                referenceNumber: chargebackData.referenceNumber
                            }
                        }
                    });

                    // Audit log
                    await base44.asServiceRole.entities.AuditLog.create({
                        eventType: 'TRANSACTION_RECONCILED',
                        entityType: 'Transaction',
                        entityId: transactions[0].id,
                        action: 'CHARGEBACK_RECEIVED',
                        afterState: chargebackData,
                        metadata: {
                            chargebackAmount: chargebackData.amount,
                            chargebackReason: chargebackData.reason
                        }
                    });
                }
            }
        }

        // Handle ledger events
        if (eventType === 'ledger.created') {
            const ledgerData = data;
            const passportAccountId = ledgerData.account?.id?.toString();
            const passportTransactionId = ledgerData.schedule?.id?.toString();
            
            if (passportAccountId) {
                const accounts = await base44.asServiceRole.entities.PassportAccount.filter({
                    passportId: passportAccountId
                });

                if (accounts?.length) {
                    // Update account balance
                    await base44.asServiceRole.entities.PassportAccount.update(accounts[0].id, {
                        balance: parseFloat(ledgerData.currentBalance || 0),
                        availableBalance: parseFloat(ledgerData.currentBalance || 0),
                        lastBalanceSync: new Date().toISOString()
                    });

                    // Create ledger entry
                    let transactionId = null;
                    if (passportTransactionId) {
                        const transactions = await base44.asServiceRole.entities.Transaction.filter({
                            passportTransactionId
                        });
                        if (transactions?.length) {
                            transactionId = transactions[0].id;
                        }
                    }

                    await base44.asServiceRole.entities.LedgerEntry.create({
                        transactionId,
                        passportAccountId: accounts[0].externalId,
                        entryType: ledgerData.type,
                        amount: parseFloat(ledgerData.amount),
                        balanceAfter: parseFloat(ledgerData.currentBalance || 0),
                        description: ledgerData.narration || ledgerData.memo,
                        entryDate: ledgerData.ledgerDate,
                        source: 'PASSPORT_WEBHOOK',
                        metadata: {
                            passportLedgerId: ledgerData.id,
                            method: ledgerData.method,
                            groupId: ledgerData.groupId
                        }
                    });
                }
            }
        }

        // Handle account balance updates
        if (eventType === 'account.balance_updated') {
            const passportAccountId = data.id?.toString();
            
            const accounts = await base44.asServiceRole.entities.PassportAccount.filter({
                passportId: passportAccountId
            });

            if (accounts && accounts.length > 0) {
                await base44.asServiceRole.entities.PassportAccount.update(accounts[0].id, {
                    balance: data.balance,
                    availableBalance: data.availableBalance,
                    lastBalanceSync: new Date().toISOString()
                });
            }
        }

        return Response.json({ 
            success: true, 
            processed: eventType 
        });

    } catch (error) {
        console.error('Webhook processing error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});