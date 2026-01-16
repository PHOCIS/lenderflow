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

export default function Accounts() {
    const { data: accounts, isLoading } = useQuery({
        queryKey: ['accounts'],
        queryFn: () => base44.entities.PassportAccount.list('-created_date'),
        initialData: []
    });

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>
                        Sub-Accounts
                    </h1>
                    <p style={{ color: '#9AA5A0' }}>
                        All accounts under your customer profile. Funds never comingle.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {isLoading ? (
                        Array(4).fill(0).map((_, i) => (
                            <Skeleton key={i} className="h-48 bg-slate-700" />
                        ))
                    ) : (
                        accounts.map((account) => (
                            <Card 
                                key={account.id}
                                style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}
                                className="hover:border-[#31C16B] transition-colors"
                            >
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <CardTitle style={{ color: '#31C16B' }}>
                                                {account.nickname || account.loanNumber || 'Clearing Account'}
                                            </CardTitle>
                                            {account.loanNumber && (
                                                <p className="text-sm mt-1" style={{ color: '#9AA5A0' }}>
                                                    Loan: {account.loanNumber}
                                                </p>
                                            )}
                                            <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                                {account.accountNumber}
                                                {account.earnEnabled && ` • ${account.clientEarnRate || 0}% Earn Rate`}
                                                {account.isMasterAccount && ' • Master'}
                                            </p>
                                        </div>
                                        <Badge style={{ backgroundColor: '#31C16B20', color: '#31C16B' }}>
                                            {account.status}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 gap-4 mb-4">
                                        <div>
                                            <p className="text-sm" style={{ color: '#9AA5A0' }}>Balance</p>
                                            <p className="text-lg font-bold" style={{ color: '#ADE6C4' }}>
                                                ${(account.balance || 0).toLocaleString()}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-sm" style={{ color: '#9AA5A0' }}>Available</p>
                                            <p className="text-lg font-bold" style={{ color: '#ADE6C4' }}>
                                                ${(account.availableBalance || 0).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                    <Link to={`${createPageUrl('AccountDetail')}?id=${account.id}`}>
                                        <Button 
                                            className="w-full" 
                                            style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                        >
                                            View Account & Draw Requests
                                            <ArrowRight className="w-4 h-4 ml-2" />
                                        </Button>
                                    </Link>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>

                {!isLoading && accounts.length === 0 && (
                    <div className="text-center py-16">
                        <p className="text-lg" style={{ color: '#9AA5A0' }}>No sub-accounts yet</p>
                        <Link to={createPageUrl('CreateAccount')}>
                            <Button className="mt-4" style={{ backgroundColor: '#31C16B', color: '#021D12' }}>
                                Create First Account
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
}