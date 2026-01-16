import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function ExceptionsPage() {
    const [selectedEx, setSelectedEx] = React.useState(null);
    const [resolution, setResolution] = React.useState('');
    const queryClient = useQueryClient();

    const { data: exceptions, isLoading } = useQuery({
        queryKey: ['exceptions'],
        queryFn: () => base44.entities.Exception.list('-created_date', 100),
        initialData: []
    });

    const resolveExceptionMutation = useMutation({
        mutationFn: async ({ id, resolution }) => {
            const user = await base44.auth.me();
            return base44.entities.Exception.update(id, {
                status: 'RESOLVED',
                resolvedBy: user.email,
                resolvedDate: new Date().toISOString(),
                resolution
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['exceptions'] });
            setSelectedEx(null);
            setResolution('');
        }
    });

    const severityColors = {
        LOW: 'bg-blue-100 text-blue-800',
        MEDIUM: 'bg-yellow-100 text-yellow-800',
        HIGH: 'bg-orange-100 text-orange-800',
        CRITICAL: 'bg-red-100 text-red-800'
    };

    const statusIcons = {
        OPEN: <AlertCircle className="w-5 h-5 text-orange-500" />,
        IN_REVIEW: <Clock className="w-5 h-5 text-blue-500" />,
        RESOLVED: <CheckCircle2 className="w-5 h-5 text-green-500" />,
        CLOSED: <XCircle className="w-5 h-5 text-gray-500" />
    };

    const openExceptions = exceptions.filter(e => e.status === 'OPEN' || e.status === 'IN_REVIEW');

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>
                        Operations Exceptions
                    </h1>
                    <p style={{ color: '#9AA5A0' }}>
                        {openExceptions.length} open exception{openExceptions.length !== 1 ? 's' : ''} requiring attention
                    </p>
                </div>

                <div className="grid gap-4">
                    {exceptions.map((exception) => (
                        <Card key={exception.id} style={{ backgroundColor: '#021D1220', borderColor: '#31C16B40' }}>
                            <CardHeader>
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        {statusIcons[exception.status]}
                                        <div>
                                            <CardTitle style={{ color: '#31C16B' }}>{exception.title}</CardTitle>
                                            <div className="flex gap-2 mt-2">
                                                <Badge className={severityColors[exception.severity]}>
                                                    {exception.severity}
                                                </Badge>
                                                <Badge style={{ backgroundColor: '#9AA5A020', color: '#9AA5A0' }}>
                                                    {exception.exceptionType}
                                                </Badge>
                                                <Badge style={{ backgroundColor: '#ADE6C420', color: '#31C16B' }}>
                                                    {exception.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                    {exception.amount && (
                                        <div className="text-right">
                                            <p className="text-sm" style={{ color: '#9AA5A0' }}>Amount</p>
                                            <p className="text-lg font-bold" style={{ color: '#31C16B' }}>
                                                ${exception.amount.toFixed(2)}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="mb-4" style={{ color: '#ADE6C4' }}>{exception.description}</p>
                                
                                <div className="flex gap-4 text-sm mb-4" style={{ color: '#9AA5A0' }}>
                                    {exception.drawRequestId && (
                                        <Link 
                                            to={createPageUrl('DrawRequests')} 
                                            className="hover:underline"
                                            style={{ color: '#31C16B' }}
                                        >
                                            View Draw Request
                                        </Link>
                                    )}
                                    {exception.transactionId && (
                                        <Link 
                                            to={createPageUrl('Transactions')} 
                                            className="hover:underline"
                                            style={{ color: '#31C16B' }}
                                        >
                                            View Transaction
                                        </Link>
                                    )}
                                    <span>Created {new Date(exception.created_date).toLocaleDateString()}</span>
                                </div>

                                {exception.returnReason && (
                                    <div className="p-3 rounded-lg mb-4" style={{ backgroundColor: '#31C16B20' }}>
                                        <p className="text-sm font-medium" style={{ color: '#31C16B' }}>Return Reason:</p>
                                        <p style={{ color: '#ADE6C4' }}>{exception.returnReason}</p>
                                    </div>
                                )}

                                {exception.status === 'OPEN' && (
                                    <div className="flex gap-2">
                                        {selectedEx?.id === exception.id ? (
                                            <>
                                                <Textarea
                                                    placeholder="Enter resolution notes..."
                                                    value={resolution}
                                                    onChange={(e) => setResolution(e.target.value)}
                                                    className="flex-1"
                                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                                />
                                                <Button
                                                    onClick={() => resolveExceptionMutation.mutate({ id: exception.id, resolution })}
                                                    disabled={!resolution}
                                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                                >
                                                    Resolve
                                                </Button>
                                                <Button
                                                    onClick={() => {
                                                        setSelectedEx(null);
                                                        setResolution('');
                                                    }}
                                                    variant="outline"
                                                    style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                                                >
                                                    Cancel
                                                </Button>
                                            </>
                                        ) : (
                                            <Button
                                                onClick={() => setSelectedEx(exception)}
                                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                            >
                                                Resolve Exception
                                            </Button>
                                        )}
                                    </div>
                                )}

                                {exception.status === 'RESOLVED' && exception.resolution && (
                                    <div className="p-3 rounded-lg" style={{ backgroundColor: '#31C16B20' }}>
                                        <p className="text-sm font-medium mb-1" style={{ color: '#31C16B' }}>
                                            Resolution by {exception.resolvedBy}:
                                        </p>
                                        <p style={{ color: '#ADE6C4' }}>{exception.resolution}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}

                    {exceptions.length === 0 && (
                        <div className="text-center py-12">
                            <CheckCircle2 className="w-16 h-16 mx-auto mb-4" style={{ color: '#31C16B' }} />
                            <p className="text-xl font-semibold" style={{ color: '#31C16B' }}>No Exceptions</p>
                            <p style={{ color: '#9AA5A0' }}>All transactions are reconciled</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}