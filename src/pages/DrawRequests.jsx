import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';
import DrawRequestForm from '../components/draws/DrawRequestForm';
import DrawRequestCard from '../components/draws/DrawRequestCard';

export default function DrawRequests() {
    const [user, setUser] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState('all');
    const queryClient = useQueryClient();

    useEffect(() => {
        base44.auth.me().then(setUser);
    }, []);

    const hasDrawApproverAccess = user?.role === 'admin' || user?.customRoles?.includes('Draw Approver');

    const { data: draws, isLoading } = useQuery({
        queryKey: ['drawRequests'],
        queryFn: () => base44.entities.DrawRequest.list('-created_date'),
        initialData: []
    });

    const { data: accounts } = useQuery({
        queryKey: ['accounts'],
        queryFn: () => base44.entities.PassportAccount.list(),
        initialData: []
    });

    const createDraw = useMutation({
        mutationFn: (data) => base44.entities.DrawRequest.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drawRequests'] });
            setShowForm(false);
        }
    });

    const updateDrawStatus = useMutation({
        mutationFn: ({ id, status, approvedBy, approvalReason, approvedAmount }) => 
            base44.functions.invoke('updateDrawRequestStatus', {
                drawRequestId: id,
                status,
                approvalReason,
                approvedAmount
            }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drawRequests'] });
        }
    });

    const executePayment = useMutation({
        mutationFn: async ({ drawRequestId, paymentMethod }) => {
            const response = await base44.functions.invoke('executeDrawPayment', {
                drawRequestId,
                paymentMethod
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drawRequests'] });
        }
    });

    const filteredDraws = selectedStatus === 'all' 
        ? draws 
        : draws.filter(d => d.status === selectedStatus);

    const statusCounts = {
        SUBMITTED: draws.filter(d => d.status === 'SUBMITTED').length,
        UNDER_REVIEW: draws.filter(d => d.status === 'UNDER_REVIEW').length,
        APPROVED: draws.filter(d => d.status === 'APPROVED').length,
        PAID: draws.filter(d => d.status === 'PAID').length
    };

    if (!user) {
        return (
            <div className="min-h-screen p-6 flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <div style={{ color: '#9AA5A0' }}>Loading...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>Draw Requests</h1>
                        <p style={{ color: '#9AA5A0' }}>Manage disbursements from accounts</p>
                    </div>
                    <Button 
                        onClick={() => setShowForm(!showForm)}
                        style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                    >
                        <Plus className="w-5 h-5 mr-2" />
                        New Draw Request
                    </Button>
                </div>

                {!hasDrawApproverAccess && (
                    <Alert className="mb-6" style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                        <AlertCircle className="w-4 h-4" style={{ color: '#31C16B' }} />
                        <AlertDescription style={{ color: '#ADE6C4' }}>
                            You can view and submit draw requests. Approval actions require Draw Approver role.
                        </AlertDescription>
                    </Alert>
                )}

                <div className="flex gap-3 mb-6 overflow-x-auto pb-2">
                    <Button
                        variant={selectedStatus === 'all' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('all')}
                        style={selectedStatus === 'all' ? { backgroundColor: '#31C16B', color: '#021D12' } : { borderColor: '#31C16B40', color: '#9AA5A0' }}
                    >
                        All ({draws.length})
                    </Button>
                    <Button
                        variant={selectedStatus === 'SUBMITTED' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('SUBMITTED')}
                        style={selectedStatus === 'SUBMITTED' ? { backgroundColor: '#31C16B', color: '#021D12' } : { borderColor: '#31C16B40', color: '#9AA5A0' }}
                    >
                        <Clock className="w-4 h-4 mr-2" />
                        Submitted ({statusCounts.SUBMITTED})
                    </Button>
                    <Button
                        variant={selectedStatus === 'APPROVED' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('APPROVED')}
                        style={selectedStatus === 'APPROVED' ? { backgroundColor: '#31C16B', color: '#021D12' } : { borderColor: '#31C16B40', color: '#9AA5A0' }}
                    >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approved ({statusCounts.APPROVED})
                    </Button>
                    <Button
                        variant={selectedStatus === 'PAID' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('PAID')}
                        style={selectedStatus === 'PAID' ? { backgroundColor: '#31C16B', color: '#021D12' } : { borderColor: '#31C16B40', color: '#9AA5A0' }}
                    >
                        Paid ({statusCounts.PAID})
                    </Button>
                </div>

                {showForm && accounts.length > 0 && (
                    <DrawRequestForm
                        account={accounts[0]}
                        onSubmit={(data) => createDraw.mutate(data)}
                        onCancel={() => setShowForm(false)}
                    />
                )}
                
                {showForm && accounts.length === 0 && (
                    <div className="p-4 rounded mb-6" style={{ backgroundColor: '#31C16B20', color: '#31C16B' }}>
                        No accounts available. Create an account first.
                    </div>
                )}

                <div className="grid grid-cols-1 gap-4">
                    {filteredDraws.map(draw => (
                        <DrawRequestCard
                            key={draw.id}
                            draw={draw}
                            projects={[]}
                            onUpdateStatus={updateDrawStatus.mutate}
                            onExecutePayment={executePayment.mutate}
                            hasDrawApproverAccess={hasDrawApproverAccess}
                        />
                    ))}
                </div>

                {!isLoading && filteredDraws.length === 0 && (
                    <div className="text-center py-16">
                        <p className="text-lg" style={{ color: '#9AA5A0' }}>No draw requests found</p>
                    </div>
                )}
            </div>
        </div>
    );
}