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

        // Get auth token
        const authResult = await base44.functions.invoke('encompassAuth', {});
        const { accessToken, instanceId, apiHost } = authResult.data;

        // Pull loan data
        const loanResponse = await fetch(
            `${apiHost}/encompass/v3/loans/${loanGuid}?view=entity`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (!loanResponse.ok) {
            const error = await loanResponse.text();
            return Response.json({ 
                error: 'Failed to fetch loan',
                details: error
            }, { status: 500 });
        }

        const loanData = await loanResponse.json();

        // Extract key fields
        const borrowerName = loanData.applications?.[0]?.borrower?.name || '';
        const loanAmount = loanData.loanAmount || 0;
        const propertyAddress = loanData.subjectProperty?.streetAddress || '';
        const loanNumber = loanData.loanNumber || '';
        const status = loanData.loanProductData?.loanStatus || '';

        // Pull borrower info from 1003
        const borrowerSSN = loanData.applications?.[0]?.borrower?.ssn || '';
        const borrowerEmail = loanData.applications?.[0]?.borrower?.emailAddressText || '';
        const borrowerPhone = loanData.applications?.[0]?.borrower?.homePhoneNumber || '';

        // Pull recipient info from 1008
        const disbursements = loanData.closingCost?.disbursements || [];

        return Response.json({
            success: true,
            loanData: {
                loanGuid,
                loanNumber,
                borrowerName,
                borrowerSSN,
                borrowerEmail,
                borrowerPhone,
                loanAmount,
                propertyAddress,
                status,
                disbursements,
                rawData: loanData
            }
        });

    } catch (error) {
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});