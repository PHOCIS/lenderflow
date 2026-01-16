import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const accountExternalId = searchParams.get('accountExternalId');

        if (!accountExternalId) {
            return Response.json({ error: 'accountExternalId required' }, { status: 400 });
        }

        // Get account from DB
        const accounts = await base44.asServiceRole.entities.PassportAccount.filter({
            externalId: accountExternalId
        });

        if (!accounts || accounts.length === 0) {
            return Response.json({ error: 'Account not found' }, { status: 404 });
        }

        const account = accounts[0];

        // Fetch latest balance from Passport API
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportResponse = await fetch(
            `${passportApiUrl}/v1/customer/externalId/${account.customerExternalId}/account/externalId/${accountExternalId}`,
            {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${passportApiKey}`
                }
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

        // Update our database with latest balance
        await base44.asServiceRole.entities.PassportAccount.update(account.id, {
            balance: passportData.balance,
            availableBalance: passportData.availableBalance,
            status: passportData.status,
            lastBalanceSync: new Date().toISOString()
        });

        return Response.json({
            success: true,
            account: {
                ...account,
                balance: passportData.balance,
                availableBalance: passportData.availableBalance,
                status: passportData.status
            },
            passportData
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});