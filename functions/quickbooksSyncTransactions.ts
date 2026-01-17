import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { customerId, startDate, endDate } = await req.json();

        // Get customer's QuickBooks integration
        const integrations = await base44.entities.Integration.filter({
            customerId,
            integrationType: 'QUICKBOOKS',
            status: 'CONNECTED'
        });

        if (!integrations.length) {
            return Response.json({ 
                error: 'QuickBooks not connected for this customer' 
            }, { status: 400 });
        }

        const integration = integrations[0];

        // Get QuickBooks credentials
        const clientId = Deno.env.get('QUICKBOOKS_CLIENT_ID');
        const clientSecret = Deno.env.get('QUICKBOOKS_CLIENT_SECRET');
        const refreshToken = Deno.env.get('QUICKBOOKS_REFRESH_TOKEN');
        const realmId = Deno.env.get('QUICKBOOKS_REALM_ID');

        if (!clientId || !clientSecret || !refreshToken || !realmId) {
            return Response.json({ 
                error: 'QuickBooks credentials not configured' 
            }, { status: 500 });
        }

        // Refresh access token
        const tokenResponse = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': 'Basic ' + btoa(`${clientId}:${clientSecret}`)
            },
            body: new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token: refreshToken
            })
        });

        if (!tokenResponse.ok) {
            throw new Error('Failed to refresh QuickBooks token');
        }

        const { access_token } = await tokenResponse.json();

        // Fetch transactions from PHOCIS
        const transactions = await base44.entities.Transaction.filter({
            customerExternalId: customerId
        });

        const syncedCount = { invoices: 0, payments: 0, errors: 0 };

        // Sync each transaction to QuickBooks
        for (const txn of transactions) {
            try {
                // Create invoice in QuickBooks
                const invoiceData = {
                    Line: [{
                        Amount: txn.amount,
                        DetailType: "SalesItemLineDetail",
                        SalesItemLineDetail: {
                            ItemRef: { value: "1" }
                        },
                        Description: txn.description || `Transaction ${txn.id}`
                    }],
                    CustomerRef: { value: "1" }
                };

                const qbResponse = await fetch(
                    `https://quickbooks.api.intuit.com/v3/company/${realmId}/invoice`,
                    {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${access_token}`,
                            'Accept': 'application/json',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(invoiceData)
                    }
                );

                if (qbResponse.ok) {
                    syncedCount.invoices++;
                } else {
                    syncedCount.errors++;
                }
            } catch (err) {
                syncedCount.errors++;
                console.error(`Error syncing transaction ${txn.id}:`, err.message);
            }
        }

        // Update integration last sync
        await base44.entities.Integration.update(integration.id, {
            lastSyncAt: new Date().toISOString(),
            status: syncedCount.errors > 0 ? 'ERROR' : 'CONNECTED',
            errorMessage: syncedCount.errors > 0 ? `${syncedCount.errors} transactions failed to sync` : null
        });

        return Response.json({
            success: true,
            syncedCount,
            message: `Synced ${syncedCount.invoices} transactions to QuickBooks`
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});