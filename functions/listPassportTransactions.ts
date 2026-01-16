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
            filters = [],
            sortBy = 'lastUpdatedOn',
            sortOrder = 'DESC',
            pageNumber = 1,
            pageSize = 100
        } = payload;

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        // Validation: supported sort fields
        const validSortFields = ['id', 'createdOn', 'lastUpdatedOn'];
        if (!validSortFields.includes(sortBy)) {
            return Response.json({ 
                error: 'Invalid sortBy field', 
                details: `sortBy must be one of: ${validSortFields.join(', ')}` 
            }, { status: 400 });
        }

        // Validation: supported filter keys
        const validFilterKeys = [
            'id', 'externalId', 'source.externalAccount.id', 'source.account.id', 
            'source.card.id', 'destination.account.id', 'destination.externalAccount.id',
            'destination.address.id', 'processingDetail.location.id', 'scheduleDate',
            'statusDate', 'status', 'type', 'method', 'amount', 'createdOn',
            'createdBy', 'lastUpdatedOn', 'lastUpdatedBy'
        ];

        for (const filter of filters) {
            if (!validFilterKeys.includes(filter.key)) {
                return Response.json({ 
                    error: 'Invalid filter key', 
                    details: `Filter key '${filter.key}' is not supported` 
                }, { status: 400 });
            }
        }

        const passportPayload = {
            pageNumber,
            pageSize,
            sortOptions: {
                sortBy,
                sortOrder: sortOrder.toUpperCase()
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