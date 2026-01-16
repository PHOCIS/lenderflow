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
            sortOrder = 'DESC',
            pageNumber = 1,
            pageSize = 100,
            isRealTime = true,
            customView = false
        } = payload;

        // Passport API request
        const passportApiUrl = Deno.env.get("PASSPORT_BASE_URL");
        const passportApiKey = Deno.env.get("PASSPORT_API_KEY");

        // Validation: supported filter keys for ledger
        const validLedgerFilterKeys = [
            'lastUpdatedOn', 'type', 'account.id', 'account.externalId', 
            'isRealTime', 'customView'
        ];

        for (const filter of filters) {
            if (!validLedgerFilterKeys.includes(filter.key)) {
                return Response.json({ 
                    error: 'Invalid ledger filter key', 
                    details: `Filter key '${filter.key}' is not supported for ledger list` 
                }, { status: 400 });
            }
        }

        // Build filter array
        const criteriaFilters = [...filters];

        // Add isRealTime filter (default to true for real-time pulls)
        criteriaFilters.push({
            operator: 'eq',
            key: 'isRealTime',
            values: [isRealTime.toString()]
        });

        // Add customView filter if specified
        if (customView) {
            criteriaFilters.push({
                operator: 'eq',
                key: 'customView',
                values: ['true']
            });
        }

        const passportPayload = {
            pageNumber,
            pageSize,
            sortOptions: {
                sortBy: 'lastUpdatedOn',
                sortOrder: sortOrder.toUpperCase()
            },
            criteria: {
                filters: criteriaFilters
            }
        };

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

        // Persist key ledger fields per spec
        const persistedEntries = (ledgerData.resources || []).map(entry => ({
            id: entry.id,
            scheduleId: entry.schedule?.id,
            scheduleUrl: entry.schedule?.url,
            type: entry.type,
            method: entry.method,
            amount: entry.amount,
            ledgerDate: entry.ledgerDate,
            narration: entry.narration,
            groupId: entry.groupId,
            scheduleClass: entry.scheduleClass,
            currentBalance: entry.currentBalance,
            holdBalance: entry.holdBalance,
            actualBalance: entry.actualBalance,
            createdOn: entry.createdOn,
            createdBy: entry.createdBy,
            lastUpdatedOn: entry.lastUpdatedOn,
            lastUpdatedBy: entry.lastUpdatedBy
        }));

        return Response.json({
            success: true,
            ledgerEntries: persistedEntries,
            totalCount: ledgerData.totalCount,
            returnedCount: ledgerData.returnedCount,
            pageNumber: ledgerData.pageNumber,
            offset: ledgerData.offset,
            hasMore: ledgerData.hasMore,
            metadata: {
                isRealTime,
                customView
            }
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});