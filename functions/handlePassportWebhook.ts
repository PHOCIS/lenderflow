import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        
        // Webhook validation (SNS subscription confirmation)
        const messageType = req.headers.get('x-amz-sns-message-type');
        
        if (messageType === 'SubscriptionConfirmation') {
            const body = await req.json();
            const subscribeURL = body.SubscribeURL;
            
            // Confirm subscription
            if (subscribeURL) {
                await fetch(subscribeURL);
            }
            
            return Response.json({ success: true, message: 'Subscription confirmed' });
        }
        
        const webhookPayload = await req.json();
        const eventData = webhookPayload.Message ? JSON.parse(webhookPayload.Message) : webhookPayload;
        const {
            id: eventId,
            eventType,
            payload
        } = eventData;

        const data = payload?.[0];
        const deliveryId = webhookPayload.MessageId || eventId;

        // Check for duplicate webhook delivery
        const existingEvents = await base44.asServiceRole.entities.WebhookEvent.filter({
            deliveryId
        });

        if (existingEvents?.length > 0) {
            return Response.json({ success: true, duplicate: true });
        }

        // Store immutable webhook event
        const webhookEvent = await base44.asServiceRole.entities.WebhookEvent.create({
            eventId,
            eventType,
            deliveryId,
            rawPayload: eventData,
            processed: false
        });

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
                    const transaction = transactions[0];
                    
                    // Update transaction to RETURNED
                    await base44.asServiceRole.entities.Transaction.update(transaction.id, {
                        status: 'RETURNED',
                        statusReason: `Return: ${returnData.returnDetail?.reason}`,
                        returnReason: returnData.returnDetail?.reason,
                        metadata: {
                            ...transaction.metadata,
                            return: {
                                code: returnData.returnDetail?.code,
                                reason: returnData.returnDetail?.reason,
                                amount: returnData.amount,
                                type: returnData.type
                            }
                        }
                    });

                    // Update linked DrawRequest to RETURNED
                    if (transaction.drawRequestId) {
                        await base44.asServiceRole.entities.DrawRequest.update(transaction.drawRequestId, {
                            status: 'RETURNED',
                            reconciliationStatus: 'MATCHED'
                        });

                        // Get the draw request and project
                        const drawRequests = await base44.asServiceRole.entities.DrawRequest.filter({
                            id: transaction.drawRequestId
                        });

                        if (drawRequests?.length) {
                            const drawRequest = drawRequests[0];
                            
                            // Freeze disbursements on the project
                            if (drawRequest.projectId) {
                                const projects = await base44.asServiceRole.entities.Project.filter({
                                    id: drawRequest.projectId
                                });

                                if (projects?.length) {
                                    await base44.asServiceRole.entities.Project.update(drawRequest.projectId, {
                                        status: 'SUSPENDED',
                                        metadata: {
                                            ...projects[0].metadata,
                                            suspendedDueToReturn: {
                                                drawRequestId: transaction.drawRequestId,
                                                transactionId: transaction.id,
                                                returnReason: returnData.returnDetail?.reason,
                                                returnCode: returnData.returnDetail?.code,
                                                suspendedAt: new Date().toISOString()
                                            }
                                        }
                                    });
                                }
                            }
                        }
                    }

                    // Create Exception
                    await base44.asServiceRole.entities.Exception.create({
                        exceptionType: 'TRANSACTION_RETURNED',
                        severity: 'HIGH',
                        status: 'OPEN',
                        entityType: 'Transaction',
                        entityId: transaction.id,
                        transactionId: transaction.id,
                        drawRequestId: transaction.drawRequestId,
                        title: `Transaction returned: ${returnData.returnDetail?.code}`,
                        description: `ACH/Wire return received: ${returnData.returnDetail?.reason}`,
                        amount: returnData.amount,
                        returnReason: returnData.returnDetail?.reason,
                        metadata: {
                            returnCode: returnData.returnDetail?.code,
                            returnType: returnData.type,
                            returnAmount: returnData.amount,
                            passportReturnId: returnData.id
                        }
                    });

                    // Audit log
                    await base44.asServiceRole.entities.AuditLog.create({
                        eventType: 'TRANSACTION_RECONCILED',
                        entityType: 'Transaction',
                        entityId: transaction.id,
                        action: 'TRANSACTION_RETURNED',
                        afterState: returnData,
                        metadata: {
                            webhookId: eventId,
                            returnCode: returnData.returnDetail?.code,
                            returnReason: returnData.returnDetail?.reason,
                            projectSuspended: !!transaction.drawRequestId
                        }
                    });
                }
            }
        }

        // Handle chargeback events (card-only, Phase 2)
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

                    // Create Exception for chargeback
                    await base44.asServiceRole.entities.Exception.create({
                        exceptionType: 'CHARGEBACK_RECEIVED',
                        severity: 'CRITICAL',
                        status: 'OPEN',
                        entityType: 'Transaction',
                        entityId: transactions[0].id,
                        transactionId: transactions[0].id,
                        title: `Chargeback received: ${chargebackData.type}`,
                        description: `Card chargeback: ${chargebackData.reason}`,
                        amount: chargebackData.amount,
                        metadata: {
                            chargebackType: chargebackData.type,
                            referenceNumber: chargebackData.referenceNumber,
                            passportChargebackId: chargebackData.id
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
                            webhookId: eventId,
                            chargebackAmount: chargebackData.amount,
                            chargebackReason: chargebackData.reason,
                            chargebackType: chargebackData.type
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

        // Mark webhook as processed
        await base44.asServiceRole.entities.WebhookEvent.update(webhookEvent.id, {
            processed: true,
            processedAt: new Date().toISOString(),
            relatedEntityType: data?.resourceName || 'unknown',
            relatedEntityId: data?.id?.toString()
        });

        return Response.json({ 
            success: true, 
            eventType,
            webhookEventId: webhookEvent.id
        });

    } catch (error) {
        console.error('Webhook processing error:', error);
        
        // Try to log processing error if we have webhook event
        try {
            const webhookPayload = await req.clone().json();
            const eventData = webhookPayload.Message ? JSON.parse(webhookPayload.Message) : webhookPayload;
            
            if (eventData.id) {
                const events = await base44.asServiceRole.entities.WebhookEvent.filter({
                    eventId: eventData.id
                });
                
                if (events?.length) {
                    await base44.asServiceRole.entities.WebhookEvent.update(events[0].id, {
                        processingError: error.message
                    });
                }
            }
        } catch (logError) {
            console.error('Failed to log webhook error:', logError);
        }
        
        return Response.json({ error: error.message }, { status: 500 });
    }
});