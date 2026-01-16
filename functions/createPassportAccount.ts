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
            accountType = 'CHECKING'
        } = payload;

        // Get customer
        const customers = await base44.asServiceRole.entities.PassportCustomer.filter({
            externalId: customerExternalId
        });

        if (!customers || customers.length === 0) {
            return Response.json({ error: 'Customer not found' }, { status: 404 });
        }

        const customer = customers[0];

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = {
            externalId,
            purpose: accountType === 'CHECKING' ? 'checking' : (accountType === 'SAVINGS' ? 'savings' : 'checking'),
            isCustomerOwned: true
        };

        // Create account via Passport API
        const passportResponse = await fetch(
            `${passportApiUrl}/v1/customer/externalId/${customerExternalId}/account`,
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
        const account = await base44.asServiceRole.entities.PassportAccount.create({
            externalId,
            passportId: passportData.id?.toString(),
            customerPassportId: customer.passportId,
            customerExternalId,
            accountNumber: passportData.accountNumber,
            routingNumber: passportData.routingNumber,
            accountType,
            status: passportData.status || 'PENDING',
            balance: passportData.balance || 0,
            availableBalance: passportData.availableBalance || 0,
            fdicInsured: true,
            apyEligible: false,
            metadata: {
                passportResponse: passportData
            }
        });

        // Audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'ACCOUNT_CREATED',
            entityType: 'PassportAccount',
            entityId: account.id,
            userId: user.id,
            userEmail: user.email,
            action: 'Account opened via Passport',
            afterState: account,
            metadata: {
                passportId: passportData.id,
                request: passportPayload,
                response: passportData
            }
        });

        return Response.json({
            success: true,
            account,
            passportData
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});