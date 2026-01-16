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
            method,
            filters = [],
            sortBy = 'lastUpdatedOn',
            sortOrder = 'DESC',
            pageNumber = 1,
            pageSize = 100
        } = payload;

        // Validation: method is mandatory for return list
        if (!method) {
            return Response.json({ 
                error: 'Validation failed', 
                details: 'method is mandatory for return list' 
            }, { status: 400 });
        }

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const criteriaFilters = [
            {
                operator: 'eq',
                key: 'method',
                values: [method]
            },
            ...filters
        ];

        const passportPayload = {
            pageNumber,
            pageSize,
            sortOptions: {
                sortBy,
                sortOrder: sortOrder.toUpperCase()
            },
            criteria: {
                filters: criteriaFilters
            }
        };

        const passportResponse = await fetch(
            `${passportApiUrl}/v1/return/list`,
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

        const returnData = await passportResponse.json();

        return Response.json({
            success: true,
            returns: returnData.resources || [],
            totalCount: returnData.totalCount,
            returnedCount: returnData.returnedCount,
            hasMore: returnData.hasMore
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});