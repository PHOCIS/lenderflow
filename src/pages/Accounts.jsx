import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowRight } from 'lucide-react';
import { Wallet, TrendingUp, Shield, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Accounts() {
    const { data: accounts, isLoading, refetch } = useQuery({
        queryKey: ['accounts'],
        queryFn: () => base44.entities.PassportAccount.list(),
        initialData: []
    });

    const statusColors = {
        PENDING: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
        ACTIVE: 'bg-green-500/20 text-green-400 border-green-500/50',
        FROZEN: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
        CLOSED: 'bg-gray-500/20 text-gray-400 border-gray-500/50'
    };

    const syncBalances = async () => {
        // TODO: Call getAccountBalances for each account
        await refetch();
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">Accounts</h1>
                        <p className="text-slate-400">FDIC-insured Passport accounts</p>
                    </div>
                    <Button 
                        onClick={syncBalances}
                        variant="outline"
                        className="border-slate-600 text-slate-300"
                    >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Sync Balances
                    </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {isLoading ? (
                        Array(4).fill(0).map((_, i) => (
                            <Card key={i} className="bg-slate-800/50 border-slate-700">
                                <CardHeader>
                                    <Skeleton className="h-6 w-32 bg-slate-700" />
                                </CardHeader>
                                <CardContent>
                                    <Skeleton className="h-20 bg-slate-700" />
                                </CardContent>
                            </Card>
                        ))
                    ) : (
                        accounts.map(account => (
                            <Card key={account.id} className="bg-slate-800/50 border-slate-700 hover:border-emerald-500/30 transition-all">
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-3">
                                            <Wallet className="h-8 w-8 text-emerald-500" />
                                            <div>
                                                <CardTitle className="text-white">
                                                    {account.accountType} Account
                                                </CardTitle>
                                                <p className="text-xs text-slate-400 mt-1">
                                                    {account.accountNumber ? `****${account.accountNumber.slice(-4)}` : 'Account'}
                                                </p>
                                            </div>
                                        </div>
                                        <Badge variant="outline" className={statusColors[account.status]}>
                                            {account.status}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <p className="text-xs text-slate-400">Balance</p>
                                            <p className="text-2xl font-bold text-white">
                                                ${account.balance?.toLocaleString() || '0.00'}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs text-slate-400">Available</p>
                                            <p className="text-2xl font-bold text-emerald-400">
                                                ${account.availableBalance?.toLocaleString() || '0.00'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-2 flex-wrap pt-3 border-t border-slate-700">
                                        {account.fdicInsured && (
                                            <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/30">
                                                <Shield className="w-3 h-3 mr-1" />
                                                FDIC Insured
                                            </Badge>
                                        )}
                                        {account.apyEligible && (
                                            <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/30">
                                                <TrendingUp className="w-3 h-3 mr-1" />
                                                APY Eligible {account.apyRate ? `(${account.apyRate}%)` : ''}
                                            </Badge>
                                        )}
                                    </div>

                                    {account.routingNumber && (
                                        <div className="text-xs text-slate-400 pt-2">
                                            Routing: {account.routingNumber}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>

                {!isLoading && accounts.length === 0 && (
                    <div className="text-center py-16">
                        <Wallet className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                        <p className="text-slate-400 text-lg">No accounts yet</p>
                        <p className="text-slate-500 text-sm mt-2">Accounts are created when you onboard customers</p>
                    </div>
                )}
            </div>
        </div>
    );
}