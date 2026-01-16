import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DollarSign, TrendingUp, Percent, AlertCircle } from 'lucide-react';

export default function AdminRevenue() {
    const [user, setUser] = useState(null);

    useEffect(() => {
        base44.auth.me().then(setUser);
    }, []);

    const hasAccess = user?.role === 'admin' || user?.customRoles?.includes('Revenue Viewer');

    const { data: accounts, isLoading } = useQuery({
        queryKey: ['accounts-admin'],
        queryFn: () => base44.entities.PassportAccount.list('-created_date'),
        initialData: [],
        enabled: hasAccess
    });

    const { data: earnings, isLoading: earningsLoading } = useQuery({
        queryKey: ['apy-earnings'],
        queryFn: () => base44.entities.ApyEarning.list('-created_date', 100),
        initialData: [],
        enabled: hasAccess
    });

    if (!user) {
        return (
            <div className="min-h-screen p-6 flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <div style={{ color: '#9AA5A0' }}>Loading...</div>
            </div>
        );
    }

    if (!hasAccess) {
        return (
            <div className="min-h-screen p-6 flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <Alert style={{ backgroundColor: '#FF000020', borderColor: '#FF0000', maxWidth: '500px' }}>
                    <AlertCircle className="w-4 h-4" style={{ color: '#FF0000' }} />
                    <AlertDescription style={{ color: '#FF0000' }}>
                        Access Denied: Revenue Viewer role or Admin privileges required
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    const totalNetRevenue = accounts.reduce((sum, acc) => {
        const avgBalance = acc.balance || 0;
        const netYieldRate = acc.netYieldRate || 0;
        const monthlyRevenue = (avgBalance * (netYieldRate / 100)) / 12;
        return sum + monthlyRevenue;
    }, 0);

    const totalGrossRevenue = accounts.reduce((sum, acc) => {
        const avgBalance = acc.balance || 0;
        const grossYieldRate = acc.phocisGrossYieldRate || 3.0;
        const monthlyRevenue = (avgBalance * (grossYieldRate / 100)) / 12;
        return sum + monthlyRevenue;
    }, 0);

    const totalClientRevenue = totalGrossRevenue - totalNetRevenue;

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-8" style={{ color: '#31C16B' }}>
                    Revenue Dashboard (Admin)
                </h1>

                <div className="grid md:grid-cols-3 gap-6 mb-8">
                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm" style={{ color: '#9AA5A0' }}>
                                Est. Monthly Gross Revenue
                            </CardTitle>
                            <DollarSign className="w-4 h-4" style={{ color: '#31C16B' }} />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: '#31C16B' }}>
                                ${totalGrossRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <p className="text-xs mt-1" style={{ color: '#9AA5A0' }}>
                                Program-level yield from bank
                            </p>
                        </CardContent>
                    </Card>

                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm" style={{ color: '#9AA5A0' }}>
                                Client Revenue Share
                            </CardTitle>
                            <TrendingUp className="w-4 h-4" style={{ color: '#31C16B' }} />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: '#ADE6C4' }}>
                                ${totalClientRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <p className="text-xs mt-1" style={{ color: '#9AA5A0' }}>
                                Paid to clients
                            </p>
                        </CardContent>
                    </Card>

                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm" style={{ color: '#9AA5A0' }}>
                                Est. Monthly Net Revenue
                            </CardTitle>
                            <Percent className="w-4 h-4" style={{ color: '#31C16B' }} />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold" style={{ color: '#31C16B' }}>
                                ${totalNetRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                            <p className="text-xs mt-1" style={{ color: '#9AA5A0' }}>
                                PHOCIS retention
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>Account Revenue Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {accounts.map(account => {
                                const balance = account.balance || 0;
                                const grossMonthly = (balance * ((account.phocisGrossYieldRate || 3.0) / 100)) / 12;
                                const clientMonthly = (balance * ((account.clientEarnRate || 0) / 100)) / 12;
                                const netMonthly = grossMonthly - clientMonthly;

                                return (
                                    <div key={account.id} className="p-4 rounded border" style={{ borderColor: '#31C16B40', backgroundColor: '#021D12' }}>
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <p className="font-medium" style={{ color: '#31C16B' }}>
                                                    {account.nickname || account.loanNumber || account.accountNumber}
                                                </p>
                                                <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                                    Balance: ${balance.toLocaleString()}
                                                    {account.isMasterAccount && ' • Master'}
                                                </p>
                                            </div>
                                            <Badge style={{ backgroundColor: '#31C16B20', color: '#31C16B' }}>
                                                {account.earnProgram || 'TRADITIONAL'}
                                            </Badge>
                                        </div>
                                        <div className="grid grid-cols-4 gap-4 text-sm">
                                            <div>
                                                <p style={{ color: '#9AA5A0' }}>Gross Yield</p>
                                                <p style={{ color: '#ADE6C4' }}>{account.phocisGrossYieldRate || 3.0}%</p>
                                            </div>
                                            <div>
                                                <p style={{ color: '#9AA5A0' }}>Client Earn</p>
                                                <p style={{ color: '#ADE6C4' }}>{account.clientEarnRate || 0}%</p>
                                            </div>
                                            <div>
                                                <p style={{ color: '#9AA5A0' }}>Net Yield</p>
                                                <p style={{ color: '#31C16B' }}>{account.netYieldRate || 0}%</p>
                                            </div>
                                            <div>
                                                <p style={{ color: '#9AA5A0' }}>Est. Monthly Net</p>
                                                <p style={{ color: '#31C16B' }} className="font-bold">
                                                    ${netMonthly.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}