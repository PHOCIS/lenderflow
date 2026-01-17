import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Plus, DollarSign } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import DrawRequestForm from '../components/draws/DrawRequestForm';
import DrawRequestCard from '../components/draws/DrawRequestCard';
import EarningsTab from '../components/account/EarningsTab';
import StatementsTab from '../components/account/StatementsTab';

export default function AccountDetailPage() {
    const [showDrawForm, setShowDrawForm] = useState(false);
    const queryClient = useQueryClient();
    
    const accountId = new URLSearchParams(window.location.search).get('id');

    const { data: account, isLoading: accountLoading } = useQuery({
        queryKey: ['account', accountId],
        queryFn: async () => {
            const accounts = await base44.entities.PassportAccount.filter({ id: accountId });
            return accounts?.[0];
        },
        enabled: !!accountId
    });

    const { data: drawRequests, isLoading: drawsLoading } = useQuery({
        queryKey: ['drawRequests', account?.id],
        queryFn: () => base44.entities.DrawRequest.filter({ passportAccountId: account.id }, '-created_date'),
        initialData: [],
        enabled: !!account
    });

    const createDrawMutation = useMutation({
        mutationFn: async (drawData) => {
            const draw = await base44.entities.DrawRequest.create(drawData);
            
            // Lock account during draw processing
            await base44.entities.PassportAccount.update(account.id, {
                locked: true,
                lockedReason: `Draw ${drawData.drawNumber} pending approval`
            });
            
            return draw;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drawRequests'] });
            queryClient.invalidateQueries({ queryKey: ['account'] });
            setShowDrawForm(false);
        }
    });

    const updateDrawStatusMutation = useMutation({
        mutationFn: async ({ id, status, approvedAmount, reason }) => {
            await base44.entities.DrawRequest.update(id, {
                status,
                approvedAmount,
                approvalReason: reason,
                reviewedDate: new Date().toISOString(),
                approvedDate: status === 'APPROVED' ? new Date().toISOString() : undefined
            });
            
            // Unlock account if rejected
            if (status === 'REJECTED') {
                await base44.entities.PassportAccount.update(account.id, {
                    locked: false,
                    lockedReason: null
                });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drawRequests'] });
            queryClient.invalidateQueries({ queryKey: ['account'] });
        }
    });

    const executePaymentMutation = useMutation({
        mutationFn: async (drawRequestId) => {
            const result = await base44.functions.invoke('executeDrawPayment', { drawRequestId });
            
            // Unlock account after payment execution
            await base44.entities.PassportAccount.update(account.id, {
                locked: false,
                lockedReason: null
            });
            
            return result;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drawRequests'] });
            queryClient.invalidateQueries({ queryKey: ['account'] });
        }
    });

    if (accountLoading) {
        return <div className="p-6" style={{ color: '#ADE6C4' }}>Loading...</div>;
    }

    if (!account) {
        return <div className="p-6" style={{ color: '#ADE6C4' }}>Account not found</div>;
    }

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <Link to={createPageUrl('Accounts')} className="flex items-center gap-2 mb-6" style={{ color: '#31C16B' }}>
                    <ArrowLeft className="w-4 h-4" />
                    Back to Accounts
                </Link>

                <Card className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle style={{ color: '#31C16B' }}>
                                    {account.nickname || account.loanNumber || 'Clearing Account'}
                                </CardTitle>
                                {account.loanNumber && (
                                    <p className="text-sm mt-1" style={{ color: '#9AA5A0' }}>
                                        Loan: {account.loanNumber}
                                    </p>
                                )}
                                <p className="text-sm mt-1" style={{ color: '#9AA5A0' }}>
                                    {account.earnEnabled 
                                        ? `Earn Rate: ${account.clientEarnRate || 0}%` 
                                        : 'Earn Disabled'}
                                    {account.isMasterAccount && ' • Master Account'}
                                </p>
                            </div>
                            <Badge style={{ backgroundColor: '#31C16B20', color: '#31C16B' }}>
                                {account.status}
                            </Badge>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid md:grid-cols-3 gap-6">
                            <div>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>Balance</p>
                                <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>
                                    ${(account.balance || 0).toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>Available</p>
                                <p className="text-2xl font-bold" style={{ color: '#ADE6C4' }}>
                                    ${(account.availableBalance || 0).toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>Account Number</p>
                                <p className="text-lg font-mono" style={{ color: '#ADE6C4' }}>
                                    {account.accountNumber}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Tabs defaultValue="draws" className="w-full">
                    <TabsList className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <TabsTrigger value="draws" style={{ color: '#9AA5A0' }}>Draw Requests</TabsTrigger>
                        <TabsTrigger value="earnings" style={{ color: '#9AA5A0' }}>Earnings</TabsTrigger>
                        <TabsTrigger value="statements" style={{ color: '#9AA5A0' }}>Statements</TabsTrigger>
                    </TabsList>

                    <TabsContent value="draws">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold" style={{ color: '#31C16B' }}>Draw Requests</h2>
                            <Button
                                onClick={() => setShowDrawForm(!showDrawForm)}
                                disabled={account.locked}
                                style={{ 
                                    backgroundColor: account.locked ? '#666' : '#31C16B', 
                                    color: '#021D12',
                                    cursor: account.locked ? 'not-allowed' : 'pointer'
                                }}
                            >
                                <DollarSign className="w-4 h-4 mr-2" />
                                {account.locked ? 'Account Locked' : 'Request Draw'}
                            </Button>
                        </div>

                        {account.locked && (
                            <div className="mb-6 p-4 rounded" style={{ backgroundColor: '#FFA50020', borderColor: '#FFA500', border: '1px solid' }}>
                                <p style={{ color: '#FFA500' }} className="font-semibold">
                                    ⚠️ Account Locked: {account.lockedReason}
                                </p>
                                <p style={{ color: '#FFA500' }} className="text-sm mt-1">
                                    No new draws can be requested while an active draw is processing.
                                </p>
                            </div>
                        )}

                        {showDrawForm && account && !account.locked && (
                            <div className="mb-6">
                                <DrawRequestForm
                                    account={account}
                                    onSubmit={createDrawMutation.mutate}
                                    onCancel={() => setShowDrawForm(false)}
                                />
                            </div>
                        )}

                        <div className="space-y-4">
                            {drawRequests.map(draw => (
                                <DrawRequestCard
                                    key={draw.id}
                                    drawRequest={draw}
                                    onUpdateStatus={updateDrawStatusMutation.mutate}
                                    onExecutePayment={executePaymentMutation.mutate}
                                />
                            ))}
                            {drawRequests.length === 0 && (
                                <div className="text-center py-12" style={{ color: '#9AA5A0' }}>
                                    No draw requests for this account
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="earnings">
                        <EarningsTab accountId={account.id} />
                    </TabsContent>

                    <TabsContent value="statements">
                        <StatementsTab accountId={account.id} />
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}