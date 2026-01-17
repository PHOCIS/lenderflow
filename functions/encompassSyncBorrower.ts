import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { loanGuid } = await req.json();

        if (!loanGuid) {
            return Response.json({ error: 'loanGuid required' }, { status: 400 });
        }

        // Pull loan data
        const loanResult = await base44.functions.invoke('encompassPullLoan', { loanGuid });
        const { loanData } = loanResult.data;

        // Check if customer exists
        const existingCustomers = await base44.asServiceRole.entities.PassportCustomer.filter({
            email: loanData.borrowerEmail
        });

        let customer;
        if (existingCustomers.length > 0) {
            // Update existing customer
            customer = existingCustomers[0];
            await base44.asServiceRole.entities.PassportCustomer.update(customer.id, {
                loanNumber: loanData.loanNumber,
                propertyAddress: loanData.propertyAddress,
                loanAmount: loanData.loanAmount,
                encompassLoanGuid: loanGuid,
                encompassStatus: loanData.status,
                metadata: {
                    ...customer.metadata,
                    encompassSync: {
                        lastSyncDate: new Date().toISOString(),
                        loanData: loanData
                    }
                }
            });
        } else {
            // Create new customer
            const [firstName, ...lastNameParts] = loanData.borrowerName.split(' ');
            const lastName = lastNameParts.join(' ');

            customer = await base44.asServiceRole.entities.PassportCustomer.create({
                email: loanData.borrowerEmail,
                firstName: firstName || '',
                lastName: lastName || '',
                phone: loanData.borrowerPhone,
                loanNumber: loanData.loanNumber,
                propertyAddress: loanData.propertyAddress,
                loanAmount: loanData.loanAmount,
                encompassLoanGuid: loanGuid,
                encompassStatus: loanData.status,
                externalId: `ENP_${loanGuid}`,
                metadata: {
                    encompassSync: {
                        lastSyncDate: new Date().toISOString(),
                        loanData: loanData
                    }
                }
            });
        }

        return Response.json({
            success: true,
            customer,
            message: existingCustomers.length > 0 ? 'Customer updated' : 'Customer created'
        });

    } catch (error) {
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});