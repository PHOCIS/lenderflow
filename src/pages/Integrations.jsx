import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, AlertCircle, RefreshCw, Settings, Link2, Shield } from 'lucide-react';

export default function IntegrationsPage() {
    const [user, setUser] = useState(null);
    const queryClient = useQueryClient();

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => {});
    }, []);

    const { data: customer } = useQuery({
        queryKey: ['customer', user?.email],
        queryFn: async () => {
            const customers = await base44.entities.PassportCustomer.filter({ email: user.email });
            return customers[0];
        },
        enabled: !!user
    });

    const { data: integrations = [], isLoading } = useQuery({
        queryKey: ['integrations', customer?.externalId],
        queryFn: () => base44.entities.Integration.filter({ customerId: customer.externalId }),
        enabled: !!customer
    });

    const syncTransactionsMutation = useMutation({
        mutationFn: async (integrationType) => {
            const response = await base44.functions.invoke('quickbooksSyncTransactions', {
                customerId: customer.externalId
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['integrations'] });
        }
    });

    const syncCustomersMutation = useMutation({
        mutationFn: async () => {
            const response = await base44.functions.invoke('quickbooksSyncCustomers', {
                customerId: customer.externalId
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['integrations'] });
        }
    });

    const quickbooksIntegration = integrations.find(i => i.integrationType === 'QUICKBOOKS');

    const getStatusBadge = (status) => {
        const config = {
            CONNECTED: { color: 'bg-green-100 text-green-800', icon: CheckCircle2, label: 'Connected' },
            DISCONNECTED: { color: 'bg-gray-100 text-gray-800', icon: XCircle, label: 'Disconnected' },
            ERROR: { color: 'bg-red-100 text-red-800', icon: AlertCircle, label: 'Error' },
            PENDING: { color: 'bg-yellow-100 text-yellow-800', icon: AlertCircle, label: 'Pending' }
        };
        const { color, icon: Icon, label } = config[status] || config.PENDING;
        return (
            <Badge className={`${color} flex items-center gap-1`}>
                <Icon className="w-3 h-3" />
                {label}
            </Badge>
        );
    };

    if (!user) {
        return (
            <div className="flex items-center justify-center h-full" style={{ backgroundColor: '#021D12' }}>
                <div className="text-center" style={{ color: '#9AA5A0' }}>Loading...</div>
            </div>
        );
    }

    return (
        <div className="p-8" style={{ backgroundColor: '#021D12', minHeight: '100vh' }}>
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>
                        Integrations
                    </h1>
                    <p style={{ color: '#9AA5A0' }}>
                        Connect your PHOCIS account with external platforms to streamline your workflow
                    </p>
                </div>

                {/* Platform Authentication Info */}
                <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B20' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }} className="flex items-center gap-2">
                            <Shield className="w-5 h-5" />
                            Platform Authentication
                        </CardTitle>
                        <CardDescription style={{ color: '#9AA5A0' }}>
                            Enhanced login and security options
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Alert style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B30' }}>
                            <AlertDescription style={{ color: '#9AA5A0' }}>
                                <strong style={{ color: '#31C16B' }}>Google & LinkedIn Login:</strong> Social authentication is managed at the platform level. Contact PHOCIS support to enable these login options for your organization.
                            </AlertDescription>
                        </Alert>
                        <Alert style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B30' }}>
                            <AlertDescription style={{ color: '#9AA5A0' }}>
                                <strong style={{ color: '#31C16B' }}>Two-Factor Authentication (2FA):</strong> Enhanced security with Google Authenticator and Microsoft Authenticator is available. Contact support to enable 2FA for your account.
                            </AlertDescription>
                        </Alert>
                    </CardContent>
                </Card>

                {/* QuickBooks Integration */}
                <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B20' }}>
                    <CardHeader>
                        <div className="flex items-start justify-between">
                            <div>
                                <CardTitle style={{ color: '#31C16B' }} className="flex items-center gap-2">
                                    <img 
                                        src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%232ca01c' d='M13 10h8v28h-8z'/%3E%3Cpath fill='%232ca01c' d='M27 18h8v20h-8z'/%3E%3C/svg%3E" 
                                        alt="QuickBooks" 
                                        className="w-6 h-6"
                                    />
                                    QuickBooks
                                </CardTitle>
                                <CardDescription style={{ color: '#9AA5A0' }}>
                                    Sync transactions, customers, and financial data
                                </CardDescription>
                            </div>
                            {quickbooksIntegration && getStatusBadge(quickbooksIntegration.status)}
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {!quickbooksIntegration ? (
                            <Alert style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B30' }}>
                                <AlertDescription style={{ color: '#9AA5A0' }}>
                                    QuickBooks integration is not yet set up. Contact your administrator to configure QuickBooks API credentials.
                                </AlertDescription>
                            </Alert>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 rounded-lg" style={{ backgroundColor: '#021D12', borderColor: '#31C16B20', border: '1px solid' }}>
                                        <div style={{ color: '#9AA5A0' }} className="text-sm mb-1">Last Sync</div>
                                        <div style={{ color: '#31C16B' }} className="font-medium">
                                            {quickbooksIntegration.lastSyncAt 
                                                ? new Date(quickbooksIntegration.lastSyncAt).toLocaleString()
                                                : 'Never'}
                                        </div>
                                    </div>
                                    <div className="p-4 rounded-lg" style={{ backgroundColor: '#021D12', borderColor: '#31C16B20', border: '1px solid' }}>
                                        <div style={{ color: '#9AA5A0' }} className="text-sm mb-1">Sync Frequency</div>
                                        <div style={{ color: '#31C16B' }} className="font-medium">
                                            {quickbooksIntegration.syncFrequency || 'Manual'}
                                        </div>
                                    </div>
                                </div>

                                {quickbooksIntegration.errorMessage && (
                                    <Alert style={{ backgroundColor: '#FF000010', borderColor: '#FF000030' }}>
                                        <AlertCircle className="w-4 h-4" style={{ color: '#FF6B6B' }} />
                                        <AlertDescription style={{ color: '#FF6B6B' }}>
                                            {quickbooksIntegration.errorMessage}
                                        </AlertDescription>
                                    </Alert>
                                )}

                                <div className="flex gap-3">
                                    <Button
                                        onClick={() => syncTransactionsMutation.mutate()}
                                        disabled={syncTransactionsMutation.isPending}
                                        style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                        className="hover:opacity-90"
                                    >
                                        <RefreshCw className={`w-4 h-4 mr-2 ${syncTransactionsMutation.isPending ? 'animate-spin' : ''}`} />
                                        Sync Transactions
                                    </Button>
                                    <Button
                                        onClick={() => syncCustomersMutation.mutate()}
                                        disabled={syncCustomersMutation.isPending}
                                        variant="outline"
                                        style={{ borderColor: '#31C16B', color: '#31C16B' }}
                                    >
                                        <RefreshCw className={`w-4 h-4 mr-2 ${syncCustomersMutation.isPending ? 'animate-spin' : ''}`} />
                                        Sync Customers
                                    </Button>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Coming Soon Integrations */}
                <div className="grid md:grid-cols-2 gap-6">
                    {['Xero', 'Salesforce', 'HubSpot', 'Stripe'].map(name => (
                        <Card key={name} style={{ backgroundColor: '#031F14', borderColor: '#31C16B20', opacity: 0.6 }}>
                            <CardHeader>
                                <CardTitle style={{ color: '#9AA5A0' }} className="flex items-center gap-2">
                                    <Link2 className="w-5 h-5" />
                                    {name}
                                </CardTitle>
                                <CardDescription style={{ color: '#9AA5A0' }}>
                                    Coming soon
                                </CardDescription>
                            </CardHeader>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}