import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { customerId } = await req.json();

        // Get customer's QuickBooks integration
        const integrations = await base44.entities.Integration.filter({
            customerId,
            integrationType: 'QUICKBOOKS',
            status: 'CONNECTED'
        });

        if (!integrations.length) {
            return Response.json({ 
                error: 'QuickBooks not connected' 
            }, { status: 400 });
        }

        // Get QuickBooks credentials
        const clientId = Deno.env.get('QUICKBOOKS_CLIENT_ID');
        const clientSecret = Deno.env.get('QUICKBOOKS_CLIENT_SECRET');
        const refreshToken = Deno.env.get('QUICKBOOKS_REFRESH_TOKEN');
        const realmId = Deno.env.get('QUICKBOOKS_REALM_ID');

        // Refresh token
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

        const { access_token } = await tokenResponse.json();

        // Get PHOCIS customer
        const customer = await base44.entities.PassportCustomer.get(customerId);
        if (!customer) {
            return Response.json({ error: 'Customer not found' }, { status: 404 });
        }

        // Create customer in QuickBooks
        const qbCustomerData = {
            DisplayName: customer.businessName || customer.firstName + ' ' + customer.lastName,
            PrimaryEmailAddr: { Address: customer.email },
            PrimaryPhone: customer.phone ? { FreeFormNumber: customer.phone } : undefined
        };

        const qbResponse = await fetch(
            `https://quickbooks.api.intuit.com/v3/company/${realmId}/customer`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${access_token}`,
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(qbCustomerData)
            }
        );

        if (!qbResponse.ok) {
            const error = await qbResponse.text();
            throw new Error(`QuickBooks API error: ${error}`);
        }

        const qbCustomer = await qbResponse.json();

        return Response.json({
            success: true,
            quickbooksCustomerId: qbCustomer.Customer.Id,
            message: 'Customer synced to QuickBooks'
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});