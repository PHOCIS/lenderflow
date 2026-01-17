import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { loanGuid, transactionData } = await req.json();

        if (!loanGuid || !transactionData) {
            return Response.json({ 
                error: 'loanGuid and transactionData required' 
            }, { status: 400 });
        }

        // Get auth token
        const authResult = await base44.functions.invoke('encompassAuth', {});
        const { accessToken, instanceId, apiHost } = authResult.data;

        // Update loan with transaction info
        const updateResponse = await fetch(
            `${apiHost}/encompass/v3/loans/${loanGuid}`,
            {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    customFields: {
                        PHOCIS_TRANSACTION_ID: transactionData.transactionId,
                        PHOCIS_TRANSACTION_DATE: transactionData.transactionDate,
                        PHOCIS_AMOUNT: transactionData.amount,
                        PHOCIS_STATUS: transactionData.status,
                        PHOCIS_ACCOUNT_NUMBER: transactionData.accountNumber
                    }
                })
            }
        );

        if (!updateResponse.ok) {
            const error = await updateResponse.text();
            return Response.json({ 
                error: 'Failed to update loan',
                details: error
            }, { status: 500 });
        }

        return Response.json({
            success: true,
            message: 'Transaction data pushed to Encompass'
        });

    } catch (error) {
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});