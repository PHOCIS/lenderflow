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
            externalId,
            fromAccountExternalId,
            toAccountExternalId,
            amount,
            description
        } = payload;

        const idempotencyKey = externalId || `book-${Date.now()}-${Math.random()}`;

        // Get both accounts
        const fromAccounts = await base44.asServiceRole.entities.PassportAccount.filter({
            externalId: fromAccountExternalId
        });
        const toAccounts = await base44.asServiceRole.entities.PassportAccount.filter({
            externalId: toAccountExternalId
        });

        if (!fromAccounts?.length || !toAccounts?.length) {
            return Response.json({ error: 'Source or destination account not found' }, { status: 404 });
        }

        const fromAccount = fromAccounts[0];
        const toAccount = toAccounts[0];

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = {
            externalId: idempotencyKey,
            method: 'BOOK',
            type: 'REGULAR',
            amount: amount.toString(),
            purpose: description || 'Internal Transfer',
            source: {
                account: {
                    id: fromAccount.passportId
                }
            },
            destination: {
                account: {
                    id: toAccount.passportId
                }
            },
            allowDuplicate: true,
            processInstantly: true
        };

        const passportResponse = await fetch(
            `${passportApiUrl}/v1/transaction`,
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
            const errorData = await passportResponse.json();
            return Response.json({ 
                error: 'Passport API error', 
                details: errorData 
            }, { status: passportResponse.status });
        }

        const passportData = await passportResponse.json();

        // Create transaction record
        const transaction = await base44.asServiceRole.entities.Transaction.create({
            externalId: idempotencyKey,
            passportTransactionId: passportData.id?.toString(),
            idempotencyKey,
            type: 'BOOK_TRANSFER',
            amount,
            fromAccountId: fromAccountExternalId,
            toAccountId: toAccountExternalId,
            status: passportData.status || 'COMPLETED',
            statusReason: passportData.statusReason,
            requestPayload: passportPayload,
            responsePayload: passportData,
            initiatedBy: user.email
        });

        // Create audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'PAYMENT_INITIATED',
            entityType: 'Transaction',
            entityId: transaction.id,
            userId: user.id,
            userEmail: user.email,
            action: 'BOOK_TRANSFER_INITIATED',
            afterState: { transaction, passportData },
            metadata: {
                fromAccount: fromAccountExternalId,
                toAccount: toAccountExternalId,
                amount
            }
        });

        return Response.json({
            success: true,
            transaction,
            passportData
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});