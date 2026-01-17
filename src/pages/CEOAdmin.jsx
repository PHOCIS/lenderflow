import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
    TrendingUp, 
    DollarSign, 
    AlertTriangle, 
    Activity,
    RefreshCw,
    CheckCircle,
    XCircle,
    Clock,
    Shield
} from 'lucide-react';

export default function CEOAdminPage() {
    const [user, setUser] = useState(null);

    React.useEffect(() => {
        base44.auth.me().then(setUser).catch(() => {});
    }, []);

    const { data: metrics, isLoading, refetch } = useQuery({
        queryKey: ['ceo-metrics'],
        queryFn: async () => {
            const response = await base44.functions.invoke('getCEOMetrics');
            return response.data;
        },
        refetchInterval: 60000, // Refresh every minute
        enabled: !!user && user.role === 'admin'
    });

    if (!user || user.role !== 'admin') {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                        Access Denied: CEO/Admin privileges required
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <div className="text-center">
                    <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" style={{ color: '#31C16B' }} />
                    <p style={{ color: '#9AA5A0' }}>Loading metrics...</p>
                </div>
            </div>
        );
    }

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount || 0);
    };

    const formatPercent = (value) => {
        return `${(value || 0).toFixed(1)}%`;
    };

    const kpis = metrics?.coreKPIs || {};
    const compliance = metrics?.complianceEconomics || {};
    const suspicious = metrics?.suspiciousActivity || {};

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold" style={{ color: '#AAF767' }}>
                            CEO Master Admin Console
                        </h1>
                        <p className="text-sm mt-1" style={{ color: '#9AA5A0' }}>
                            Real-time platform analytics and operational oversight
                        </p>
                    </div>
                    <Button 
                        onClick={() => refetch()}
                        variant="outline"
                        style={{ borderColor: '#31C16B', color: '#31C16B' }}
                    >
                        <RefreshCw className="h-4 w-4 mr-2" />
                        Refresh
                    </Button>
                </div>

                {/* Core KPIs */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium" style={{ color: '#9AA5A0' }}>
                                <DollarSign className="h-4 w-4 inline mr-2" />
                                AUM
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: '#AAF767' }}>
                                {formatCurrency(kpis.aum)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium" style={{ color: '#9AA5A0' }}>
                                <TrendingUp className="h-4 w-4 inline mr-2" />
                                Total Deposits
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: '#AAF767' }}>
                                {formatCurrency(kpis.deposits)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium" style={{ color: '#9AA5A0' }}>
                                <Activity className="h-4 w-4 inline mr-2" />
                                Revenue
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: '#AAF767' }}>
                                {formatCurrency(kpis.revenue)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium" style={{ color: '#9AA5A0' }}>
                                <DollarSign className="h-4 w-4 inline mr-2" />
                                Fees Collected
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: '#AAF767' }}>
                                {formatCurrency(kpis.fees)}
                            </div>
                        </CardContent>
                    </Card>

                    <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium" style={{ color: '#9AA5A0' }}>
                                <AlertTriangle className="h-4 w-4 inline mr-2" />
                                Exceptions
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: kpis.exceptions?.critical > 0 ? '#FF6B6B' : '#AAF767' }}>
                                {kpis.exceptions?.open || 0}
                            </div>
                            <p className="text-xs" style={{ color: '#9AA5A0' }}>
                                {kpis.exceptions?.critical || 0} critical
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Compliance Economics */}
                <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#AAF767' }}>
                            <Shield className="h-5 w-5 inline mr-2" />
                            Compliance Economics
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <div>
                                <p className="text-sm mb-2" style={{ color: '#9AA5A0' }}>Decision Breakdown</p>
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm" style={{ color: '#9AA5A0' }}>
                                            <CheckCircle className="h-3 w-3 inline mr-1" style={{ color: '#31C16B' }} />
                                            Auto Approved
                                        </span>
                                        <Badge style={{ backgroundColor: '#31C16B20', color: '#31C16B' }}>
                                            {compliance.autoApproved || 0}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm" style={{ color: '#9AA5A0' }}>
                                            <XCircle className="h-3 w-3 inline mr-1" style={{ color: '#FF6B6B' }} />
                                            Auto Rejected
                                        </span>
                                        <Badge style={{ backgroundColor: '#FF6B6B20', color: '#FF6B6B' }}>
                                            {compliance.autoRejected || 0}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm" style={{ color: '#9AA5A0' }}>
                                            <Clock className="h-3 w-3 inline mr-1" style={{ color: '#FFA500' }} />
                                            Manual Review
                                        </span>
                                        <Badge style={{ backgroundColor: '#FFA50020', color: '#FFA500' }}>
                                            {compliance.manualReview || 0}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-sm" style={{ color: '#9AA5A0' }}>
                                            <Shield className="h-3 w-3 inline mr-1" style={{ color: '#AAF767' }} />
                                            Admin Overrides
                                        </span>
                                        <Badge style={{ backgroundColor: '#AAF76720', color: '#AAF767' }}>
                                            {compliance.adminOverrides || 0}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <p className="text-sm mb-2" style={{ color: '#9AA5A0' }}>Performance Metrics</p>
                                <div className="space-y-3">
                                    <div>
                                        <p className="text-xs" style={{ color: '#6B7370' }}>Avg Processing Time</p>
                                        <p className="text-lg font-semibold" style={{ color: '#AAF767' }}>
                                            {(compliance.averageProcessingTime || 0).toFixed(0)}ms
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs" style={{ color: '#6B7370' }}>Total Decisions</p>
                                        <p className="text-lg font-semibold" style={{ color: '#AAF767' }}>
                                            {compliance.totalDecisions || 0}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <p className="text-sm mb-2" style={{ color: '#9AA5A0' }}>Economic Impact</p>
                                <div className="space-y-3">
                                    <div>
                                        <p className="text-xs" style={{ color: '#6B7370' }}>Estimated Cost</p>
                                        <p className="text-lg font-semibold" style={{ color: '#AAF767' }}>
                                            {formatCurrency(compliance.totalEstimatedCost)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs" style={{ color: '#6B7370' }}>Avg Risk Score</p>
                                        <p className="text-lg font-semibold" style={{ color: '#AAF767' }}>
                                            {(compliance.avgRiskScore || 0).toFixed(1)}/100
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <p className="text-sm mb-2" style={{ color: '#9AA5A0' }}>Automation Rate</p>
                                <div className="space-y-3">
                                    <div>
                                        <p className="text-xs" style={{ color: '#6B7370' }}>Auto Decisions</p>
                                        <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>
                                            {formatPercent(
                                                ((compliance.autoApproved || 0) + (compliance.autoRejected || 0)) / 
                                                (compliance.totalDecisions || 1) * 100
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Suspicious Activity */}
                <Card style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#AAF767' }}>
                            <AlertTriangle className="h-5 w-5 inline mr-2" />
                            Suspicious Transaction Monitoring
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {suspicious.count === 0 ? (
                            <p style={{ color: '#9AA5A0' }}>No suspicious transactions detected</p>
                        ) : (
                            <>
                                <p className="mb-4" style={{ color: '#9AA5A0' }}>
                                    {suspicious.count} suspicious transaction{suspicious.count !== 1 ? 's' : ''} flagged
                                </p>
                                <div className="space-y-2 max-h-96 overflow-y-auto">
                                    {suspicious.transactions?.map((tx) => (
                                        <div 
                                            key={tx.id}
                                            className="p-3 rounded-lg flex justify-between items-center"
                                            style={{ backgroundColor: '#021D1220', borderLeft: '3px solid #FF6B6B' }}
                                        >
                                            <div>
                                                <p className="font-medium" style={{ color: '#AAF767' }}>
                                                    {formatCurrency(tx.amount)} - {tx.type}
                                                </p>
                                                <p className="text-xs" style={{ color: '#9AA5A0' }}>
                                                    Account: {tx.accountId?.slice(0, 8)}... | {new Date(tx.created_date).toLocaleDateString()}
                                                </p>
                                                <div className="flex gap-2 mt-1">
                                                    {tx.flags?.map((flag, idx) => (
                                                        <Badge 
                                                            key={idx}
                                                            variant="outline"
                                                            style={{ borderColor: '#FF6B6B', color: '#FF6B6B', fontSize: '10px' }}
                                                        >
                                                            {flag}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>
                                            <Badge 
                                                style={{ 
                                                    backgroundColor: tx.status === 'FAILED' ? '#FF6B6B20' : '#FFA50020',
                                                    color: tx.status === 'FAILED' ? '#FF6B6B' : '#FFA500'
                                                }}
                                            >
                                                {tx.status}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}