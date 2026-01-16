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
            passportAccountExternalId,
            status,
            method,
            startDate,
            endDate,
            pageNumber = 1,
            pageSize = 100
        } = payload;

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const filters = [];

        // Add filters based on parameters
        if (passportAccountExternalId) {
            // Get account to find passportId
            const accounts = await base44.asServiceRole.entities.PassportAccount.filter({
                externalId: passportAccountExternalId
            });
            if (accounts?.length) {
                filters.push({
                    operator: 'eq',
                    key: 'source.account.id',
                    values: [accounts[0].passportId]
                });
            }
        }

        if (status) {
            filters.push({
                operator: 'eq',
                key: 'status',
                values: Array.isArray(status) ? status : [status]
            });
        }

        if (method) {
            filters.push({
                operator: 'eq',
                key: 'method',
                values: Array.isArray(method) ? method : [method]
            });
        }

        if (startDate) {
            filters.push({
                operator: 'gte',
                key: 'createdOn',
                values: [startDate]
            });
        }

        if (endDate) {
            filters.push({
                operator: 'lte',
                key: 'createdOn',
                values: [endDate]
            });
        }

        const passportPayload = {
            pageNumber,
            pageSize,
            sortOptions: {
                sortBy: 'lastUpdatedOn',
                sortOrder: 'DESC'
            },
            criteria: {
                filters: filters.length > 0 ? filters : [{
                    operator: 'gte',
                    key: 'createdOn',
                    values: [new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()]
                }]
            }
        };

        const passportResponse = await fetch(
            `${passportApiUrl}/v1/transaction/list`,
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

        const transactionData = await passportResponse.json();

        return Response.json({
            success: true,
            transactions: transactionData.resources || [],
            totalCount: transactionData.totalCount,
            returnedCount: transactionData.returnedCount,
            hasMore: transactionData.hasMore
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});