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
            customerExternalId,
            accountNickname,
            accountType = 'CHECKING',
            accountNumber,
            routingNumber,
            bankName,
            accountHolderName
        } = payload;

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = {
            externalId,
            holderName: accountHolderName,
            accountNumber,
            routingNumber,
            type: accountType,
            holderType: 'CONSUMER',
            validateAccount: [{ ews: true }],
            prenote: 'NEVER',
            microDeposit: 'NEVER'
        };

        // Link external account via Passport API
        const passportResponse = await fetch(
            `${passportApiUrl}/v1/customer/externalId/${customerExternalId}/externalAccount`,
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

        // Store in our database
        const externalBank = await base44.asServiceRole.entities.ExternalBankAccount.create({
            externalId,
            passportExternalAccountId: passportData.id?.toString(),
            customerExternalId,
            accountNickname,
            accountType,
            accountNumber: accountNumber.slice(-4), // Store last 4 only
            routingNumber,
            bankName,
            accountHolderName,
            status: passportData.status || 'PENDING_VERIFICATION',
            metadata: {
                passportResponse: passportData
            }
        });

        return Response.json({
            success: true,
            externalBank,
            passportData
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});