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
            type,
            individual,
            business,
            owners,
            isPaperless,
            linkedDocument
        } = payload;

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = {
            externalId,
            type,
            individual,
            business,
            owners,
            isPaperless,
            linkedDocument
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

        // Extract data based on customer type
        let customerData = {
            externalId: externalId || passportData.externalId,
            passportId: passportData.id?.toString(),
            customerType: type,
            status: passportData.status || 'PENDING',
            metadata: { passportResponse: passportData }
        };

        // Add type-specific fields
        if (type === 'BUSINESS' && business) {
            customerData.legalName = business.legalName;
            customerData.ein = business.ein;
            customerData.doingBusinessAs = business.doingBusinessAs;
            customerData.email = business.email;
            customerData.phone = business.phone;
            customerData.businessCategory = business.businessCategory;
            customerData.mailingAddress = business.mailingAddress?.[0];
        } else if (type === 'INDIVIDUAL' && individual) {
            customerData.legalName = `${individual.firstName} ${individual.lastName}`;
            customerData.email = individual.email;
            customerData.phone = individual.mobilePhone || individual.homePhone;
            customerData.mailingAddress = individual.mailingAddress?.[0];
        }

        // Add verification status
        const verification = type === 'BUSINESS' 
            ? passportData.business?.verification 
            : (type === 'INDIVIDUAL' ? passportData.individual?.verification : passportData.verification);
        
        customerData.cipStatus = verification?.cipStatus || 'PENDING_VERIFICATION';
        customerData.ofacStatus = verification?.ofacStatus || 'PENDING_VERIFICATION';
        customerData.cipStatusDate = verification?.cipStatusDate;
        customerData.ofacStatusDate = verification?.ofacStatusDate;

        // Store in our database
        const customer = await base44.asServiceRole.entities.PassportCustomer.create(customerData);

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