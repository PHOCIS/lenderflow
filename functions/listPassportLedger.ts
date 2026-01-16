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
            startDate,
            endDate,
            pageNumber = 1,
            pageSize = 100
        } = payload;

        // Get account
        const accounts = await base44.asServiceRole.entities.PassportAccount.filter({
            externalId: passportAccountExternalId
        });

        if (!accounts?.length) {
            return Response.json({ error: 'Account not found' }, { status: 404 });
        }

        const account = accounts[0];

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        const passportPayload = {
            pageNumber,
            pageSize,
            sortOptions: {
                sortBy: 'lastUpdatedOn',
                sortOrder: 'DESC'
            },
            criteria: {
                filters: [
                    {
                        operator: 'eq',
                        key: 'account.id',
                        values: [account.passportId]
                    },
                    {
                        operator: 'eq',
                        key: 'isRealTime',
                        values: ['true']
                    }
                ]
            }
        };

        // Add date filters if provided
        if (startDate) {
            passportPayload.criteria.filters.push({
                operator: 'gte',
                key: 'lastUpdatedOn',
                values: [startDate]
            });
        }

        if (endDate) {
            passportPayload.criteria.filters.push({
                operator: 'lte',
                key: 'lastUpdatedOn',
                values: [endDate]
            });
        }

        const passportResponse = await fetch(
            `${passportApiUrl}/v1/ledger/list`,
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

        const ledgerData = await passportResponse.json();

        return Response.json({
            success: true,
            ledgerEntries: ledgerData.resources || [],
            totalCount: ledgerData.totalCount,
            returnedCount: ledgerData.returnedCount,
            hasMore: ledgerData.hasMore
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});