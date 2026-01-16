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
            passportAccountExternalId,
            externalBankAccountId,
            amount,
            description
        } = payload;

        const idempotencyKey = externalId || `ach-collect-${Date.now()}-${Math.random()}`;

        // Check for duplicate idempotency key
        const existingTransactions = await base44.asServiceRole.entities.Transaction.filter({
            idempotencyKey
        });

        if (existingTransactions?.length > 0) {
            return Response.json({
                success: true,
                duplicate: true,
                transaction: existingTransactions[0],
                message: 'Transaction already exists with this idempotency key'
            });
        }

        // Get account and external bank
        const accounts = await base44.asServiceRole.entities.PassportAccount.filter({
            externalId: passportAccountExternalId
        });
        const externalBanks = await base44.asServiceRole.entities.ExternalBankAccount.filter({
            externalId: externalBankAccountId
        });

        if (!accounts?.length || !externalBanks?.length) {
            return Response.json({ error: 'Account or external bank not found' }, { status: 404 });
        }

        const account = accounts[0];
        const externalBank = externalBanks[0];

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = {
            externalId: idempotencyKey,
            method: 'ACH',
            type: 'REGULAR',
            amount: amount.toString(),
            purpose: description || 'ACH Collection',
            source: {
                externalAccount: {
                    id: externalBank.passportExternalAccountId
                }
            },
            destination: {
                account: {
                    id: account.passportId
                }
            },
            processingDetail: {
                processingMode: 'FORWARD',
                authType: 'WRITTEN'
            },
            allowDuplicate: true
        };

        const passportResponse = await fetch(
            `${passportApiUrl}/v1/customer/externalId/${account.customerExternalId}/account/externalId/${account.externalId}/transaction`,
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
            type: 'ACH_COLLECT',
            amount,
            fromAccountId: externalBankAccountId,
            toAccountId: passportAccountExternalId,
            status: passportData.status || 'PENDING',
            statusReason: passportData.statusReason,
            requestPayload: passportPayload,
            responsePayload: passportData,
            initiatedBy: user.email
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