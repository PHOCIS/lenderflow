import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        // Fetch all necessary data
        const [accounts, transactions, exceptions, apyRuns, complianceOutcomes] = await Promise.all([
            base44.asServiceRole.entities.PassportAccount.list(),
            base44.asServiceRole.entities.Transaction.list(),
            base44.asServiceRole.entities.Exception.list(),
            base44.asServiceRole.entities.ApyRun.list(),
            base44.asServiceRole.entities.ComplianceOutcome.list()
        ]);

        // Calculate AUM (Assets Under Management)
        const totalAUM = accounts.reduce((sum, acc) => sum + (acc.balance || 0), 0);

        // Calculate total deposits (credits from transactions)
        const totalDeposits = transactions
            .filter(t => t.type === 'CREDIT' || t.type === 'ACH_CREDIT')
            .reduce((sum, t) => sum + (t.amount || 0), 0);

        // Calculate revenue (net yield from APY runs)
        const totalRevenue = apyRuns.reduce((sum, run) => sum + (run.totalNetEarnings || 0), 0);

        // Calculate fees (processing fees from transactions)
        const totalFees = transactions
            .filter(t => t.fees && t.fees > 0)
            .reduce((sum, t) => sum + (t.fees || 0), 0);

        // Exception metrics
        const openExceptions = exceptions.filter(e => e.status === 'OPEN').length;
        const criticalExceptions = exceptions.filter(e => e.severity === 'CRITICAL').length;

        // Compliance Economics
        const complianceMetrics = {
            totalDecisions: complianceOutcomes.length,
            autoApproved: complianceOutcomes.filter(o => o.decisionType === 'AUTO_APPROVE').length,
            autoRejected: complianceOutcomes.filter(o => o.decisionType === 'AUTO_REJECT').length,
            manualReview: complianceOutcomes.filter(o => o.decisionType === 'MANUAL_REVIEW').length,
            adminOverrides: complianceOutcomes.filter(o => o.decisionType === 'ADMIN_OVERRIDE').length,
            averageProcessingTime: complianceOutcomes.reduce((sum, o) => sum + (o.timeTakenMs || 0), 0) / (complianceOutcomes.length || 1),
            totalEstimatedCost: complianceOutcomes.reduce((sum, o) => sum + (o.estimatedCost || 0), 0),
            avgRiskScore: complianceOutcomes.reduce((sum, o) => sum + (o.riskScore || 0), 0) / (complianceOutcomes.length || 1)
        };

        // Suspicious transactions (large amounts, frequent failures)
        const suspiciousTransactions = transactions.filter(t => {
            const isLargeAmount = (t.amount || 0) > 100000;
            const isFailed = t.status === 'FAILED' || t.status === 'RETURNED';
            const hasException = exceptions.some(e => e.transactionId === t.id);
            
            return isLargeAmount || (isFailed && hasException);
        }).map(t => ({
            id: t.id,
            amount: t.amount,
            status: t.status,
            type: t.type,
            accountId: t.passportAccountId,
            created_date: t.created_date,
            flags: [
                (t.amount || 0) > 100000 ? 'LARGE_AMOUNT' : null,
                t.status === 'FAILED' ? 'FAILED' : null,
                t.status === 'RETURNED' ? 'RETURNED' : null,
                exceptions.some(e => e.transactionId === t.id) ? 'HAS_EXCEPTION' : null
            ].filter(Boolean)
        }));

        return Response.json({
            coreKPIs: {
                aum: totalAUM,
                deposits: totalDeposits,
                revenue: totalRevenue,
                fees: totalFees,
                exceptions: {
                    open: openExceptions,
                    critical: criticalExceptions,
                    total: exceptions.length
                }
            },
            complianceEconomics: complianceMetrics,
            suspiciousActivity: {
                count: suspiciousTransactions.length,
                transactions: suspiciousTransactions.slice(0, 20) // Top 20
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('CEO metrics error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});