import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';
import DrawRequestForm from '../components/draws/DrawRequestForm';
import DrawRequestCard from '../components/draws/DrawRequestCard';

export default function DrawRequests() {
    const [showForm, setShowForm] = useState(false);
    const [selectedStatus, setSelectedStatus] = useState('all');
    const queryClient = useQueryClient();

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
            base44.entities.DrawRequest.update(id, {
                status,
                approvedBy,
                approvedDate: status === 'APPROVED' ? new Date().toISOString() : undefined,
                approvalReason,
                approvedAmount: approvedAmount || undefined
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

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-white mb-2">Draw Requests</h1>
                        <p className="text-slate-400">Manage project disbursements</p>
                    </div>
                    <Button 
                        onClick={() => setShowForm(!showForm)}
                        className="bg-emerald-600 hover:bg-emerald-700"
                    >
                        <Plus className="w-5 h-5 mr-2" />
                        New Draw Request
                    </Button>
                </div>

                {/* Status filters */}
                <div className="flex gap-3 mb-6 overflow-x-auto pb-2">
                    <Button
                        variant={selectedStatus === 'all' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('all')}
                        className={selectedStatus === 'all' ? 'bg-emerald-600' : 'border-slate-600 text-slate-300'}
                    >
                        All ({draws.length})
                    </Button>
                    <Button
                        variant={selectedStatus === 'SUBMITTED' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('SUBMITTED')}
                        className={selectedStatus === 'SUBMITTED' ? 'bg-yellow-600' : 'border-slate-600 text-slate-300'}
                    >
                        <Clock className="w-4 h-4 mr-2" />
                        Submitted ({statusCounts.SUBMITTED})
                    </Button>
                    <Button
                        variant={selectedStatus === 'UNDER_REVIEW' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('UNDER_REVIEW')}
                        className={selectedStatus === 'UNDER_REVIEW' ? 'bg-blue-600' : 'border-slate-600 text-slate-300'}
                    >
                        <AlertCircle className="w-4 h-4 mr-2" />
                        Under Review ({statusCounts.UNDER_REVIEW})
                    </Button>
                    <Button
                        variant={selectedStatus === 'APPROVED' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('APPROVED')}
                        className={selectedStatus === 'APPROVED' ? 'bg-green-600' : 'border-slate-600 text-slate-300'}
                    >
                        <CheckCircle className="w-4 h-4 mr-2" />
                        Approved ({statusCounts.APPROVED})
                    </Button>
                    <Button
                        variant={selectedStatus === 'PAID' ? 'default' : 'outline'}
                        onClick={() => setSelectedStatus('PAID')}
                        className={selectedStatus === 'PAID' ? 'bg-emerald-600' : 'border-slate-600 text-slate-300'}
                    >
                        Paid ({statusCounts.PAID})
                    </Button>
                </div>

                {showForm && (
                    <DrawRequestForm
                        projects={projects}
                        onSubmit={(data) => createDraw.mutate(data)}
                        onCancel={() => setShowForm(false)}
                    />
                )}

                <div className="grid grid-cols-1 gap-4">
                    {filteredDraws.map(draw => (
                        <DrawRequestCard
                            key={draw.id}
                            draw={draw}
                            projects={projects}
                            onUpdateStatus={updateDrawStatus.mutate}
                            onExecutePayment={executePayment.mutate}
                        />
                    ))}
                </div>

                {!isLoading && filteredDraws.length === 0 && (
                    <div className="text-center py-16">
                        <p className="text-slate-400 text-lg">No draw requests found</p>
                    </div>
                )}
            </div>
        </div>
    );
}