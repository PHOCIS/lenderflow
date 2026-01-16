import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign, TrendingUp } from 'lucide-react';

export default function EarningsTab({ accountId }) {
    const { data: earnings, isLoading } = useQuery({
        queryKey: ['earnings', accountId],
        queryFn: () => base44.entities.ApyEarning.filter({ 
            passportAccountId: accountId 
        }, '-periodEnd'),
        initialData: []
    });

    if (isLoading) {
        return <div style={{ color: '#9AA5A0' }}>Loading earnings...</div>;
    }

    if (earnings.length === 0) {
        return (
            <div className="text-center py-12" style={{ color: '#9AA5A0' }}>
                No earnings recorded yet for this account
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {earnings.map((earning) => (
                <Card key={earning.id} style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                            <div>
                                <h3 className="font-semibold" style={{ color: '#31C16B' }}>
                                    {earning.periodLabel}
                                </h3>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                    {earning.periodStart} to {earning.periodEnd}
                                </p>
                            </div>
                            <Badge style={{ 
                                backgroundColor: earning.status === 'CREDITED' ? '#31C16B20' : '#9AA5A020',
                                color: earning.status === 'CREDITED' ? '#31C16B' : '#9AA5A0'
                            }}>
                                {earning.status}
                            </Badge>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-3">
                            <div>
                                <p className="text-xs" style={{ color: '#9AA5A0' }}>Avg Balance</p>
                                <p className="text-sm font-semibold" style={{ color: '#ADE6C4' }}>
                                    ${(earning.averageDailyBalance || 0).toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs" style={{ color: '#9AA5A0' }}>Your Rate</p>
                                <p className="text-sm font-semibold" style={{ color: '#ADE6C4' }}>
                                    {earning.clientEarnRate}%
                                </p>
                            </div>
                            <div>
                                <p className="text-xs" style={{ color: '#9AA5A0' }}>Rate Version</p>
                                <p className="text-sm font-semibold" style={{ color: '#ADE6C4' }}>
                                    {earning.rateVersion}
                                </p>
                            </div>
                        </div>

                        <div className="pt-3 border-t" style={{ borderColor: '#31C16B40' }}>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <DollarSign className="w-5 h-5" style={{ color: '#31C16B' }} />
                                    <span className="text-sm" style={{ color: '#9AA5A0' }}>
                                        Your Earnings
                                    </span>
                                </div>
                                <span className="text-lg font-bold" style={{ color: '#31C16B' }}>
                                    ${(earning.clientEarnings || 0).toFixed(2)}
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}