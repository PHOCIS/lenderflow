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
            customerType,
            legalName,
            ein,
            doingBusinessAs,
            email,
            phone,
            businessCategory,
            mailingAddress,
            beneficialOwners
        } = payload;

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = {
            externalId,
            customerType,
            legalName,
            ein,
            doingBusinessAs,
            email,
            phone,
            businessCategory,
            mailingAddress,
            beneficialOwners
        };

        // Call Passport API to create customer
        const passportResponse = await fetch(`${passportApiUrl}/v1/customer`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${passportApiKey}`
            },
            body: JSON.stringify(passportPayload)
        });

        if (!passportResponse.ok) {
            const errorData = await passportResponse.json();
            return Response.json({ 
                error: 'Passport API error', 
                details: errorData 
            }, { status: passportResponse.status });
        }

        const passportData = await passportResponse.json();

        // Store in our database
        const customer = await base44.asServiceRole.entities.PassportCustomer.create({
            externalId,
            passportId: passportData.id?.toString(),
            customerType,
            legalName,
            ein,
            doingBusinessAs,
            email,
            phone,
            businessCategory,
            mailingAddress,
            status: 'PENDING',
            cipStatus: passportData.verification?.cipStatus || 'PENDING_VERIFICATION',
            ofacStatus: passportData.verification?.ofacStatus || 'PENDING_VERIFICATION',
            metadata: {
                passportResponse: passportData
            }
        });

        // Audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'CUSTOMER_CREATED',
            entityType: 'PassportCustomer',
            entityId: customer.id,
            userId: user.id,
            userEmail: user.email,
            action: 'Customer onboarded via Passport',
            afterState: customer,
            metadata: {
                passportId: passportData.id,
                request: passportPayload,
                response: passportData
            }
        });

        return Response.json({
            success: true,
            customer,
            passportData
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});