import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Info, Loader2 } from 'lucide-react';

export default function MasterAccountStep({ onComplete, customer }) {
    const [formData, setFormData] = useState({
        nickname: '',
        loanNumber: ''
    });

    const createAccountMutation = useMutation({
        mutationFn: async (data) => {
            const result = await base44.functions.invoke('createPassportAccount', {
                customerExternalId: customer.externalId,
                accountType: 'MONEY_MARKET'
            });

            await base44.entities.PassportAccount.update(result.data.account.id, {
                displayName: 'Clearing Account',
                nickname: data.nickname,
                loanNumber: data.loanNumber,
                isMasterAccount: true,
                earnEnabled: false,
                earnProgram: 'TRADITIONAL',
                clientEarnRate: 0,
                phocisGrossYieldRate: 3.0,
                netYieldRate: 3.0,
                rateEffectiveFrom: new Date().toISOString().split('T')[0],
                rateVersion: 'v1.0'
            });

            return result.data.account;
        }
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        await createAccountMutation.mutateAsync(formData);
        onComplete({ masterAccountCreated: true });
    };

    return (
        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
            <CardHeader>
                <CardTitle style={{ color: '#31C16B' }}>Create Your Master Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                    <Info className="w-4 h-4" style={{ color: '#31C16B' }} />
                    <AlertDescription style={{ color: '#ADE6C4' }}>
                        <strong>Master Account Rule:</strong> Your first account will be your Master Account. 
                        All monthly earnings credits will be deposited here. Every additional account you create 
                        will be a sub-account linked to this master.
                    </AlertDescription>
                </Alert>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <Label style={{ color: '#ADE6C4' }}>Account Nickname</Label>
                        <Input
                            required
                            value={formData.nickname}
                            onChange={(e) => setFormData({...formData, nickname: e.target.value})}
                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                            placeholder="e.g., Primary Clearing, Main Account"
                        />
                        <p className="text-xs mt-1" style={{ color: '#9AA5A0' }}>
                            Give your master account a recognizable name
                        </p>
                    </div>

                    <div>
                        <Label style={{ color: '#ADE6C4' }}>Loan Number (Optional)</Label>
                        <Input
                            value={formData.loanNumber}
                            onChange={(e) => setFormData({...formData, loanNumber: e.target.value})}
                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                            placeholder="e.g., LOAN-2026-001"
                        />
                        <p className="text-xs mt-1" style={{ color: '#9AA5A0' }}>
                            Optional: Associate a loan number for tracking
                        </p>
                    </div>

                    <div 
                        className="p-4 rounded-lg"
                        style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B40', borderWidth: 1 }}
                    >
                        <h4 className="font-semibold mb-2" style={{ color: '#31C16B' }}>
                            What happens next:
                        </h4>
                        <ul className="text-sm space-y-1" style={{ color: '#9AA5A0' }}>
                            <li>• Master account will be created with FDIC passthrough insurance</li>
                            <li>• Account number and routing details will be provided</li>
                            <li>• You'll choose your earning program in the next step</li>
                            <li>• All future accounts will link to this master automatically</li>
                        </ul>
                    </div>

                    <div className="flex justify-end pt-4">
                        <Button 
                            type="submit" 
                            disabled={createAccountMutation.isPending}
                            style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            size="lg"
                        >
                            {createAccountMutation.isPending ? (
                                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating Account...</>
                            ) : (
                                'Create Master Account'
                            )}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}