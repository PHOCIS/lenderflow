import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2 } from 'lucide-react';

export default function CreateAccountPage() {
    const [loading, setLoading] = useState(false);
    const [account, setAccount] = useState(null);

    const [accountData, setAccountData] = useState({
        externalId: `acct-${Date.now()}`,
        accountType: 'CHECKING',
        loanNumber: '',
        nickname: ''
    });

    const handleCreateAccount = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const user = await base44.auth.me();
            
            // Get customer for current user
            const customers = await base44.entities.PassportCustomer.filter({
                created_by: user.email
            }, '-created_date', 1);

            if (!customers?.length) {
                alert('No customer found. Complete KYC onboarding first.');
                return;
            }

            const result = await base44.functions.invoke('createPassportAccount', {
                externalId: accountData.externalId,
                customerExternalId: customers[0].externalId,
                accountType: accountData.accountType
            });

            // Update with loan number and nickname
            await base44.entities.PassportAccount.update(result.data.account.id, {
                loanNumber: accountData.loanNumber,
                nickname: accountData.nickname
            });

            setAccount({ ...result.data.account, loanNumber: accountData.loanNumber, nickname: accountData.nickname });
        } catch (error) {
            alert('Error creating account: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (account) {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-2xl mx-auto">
                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }}>
                                <CheckCircle2 className="inline w-6 h-6 mr-2" />
                                Sub-Account Created!
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="p-4 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                    <div className="space-y-2 text-sm" style={{ color: '#ADE6C4' }}>
                                        <p><strong>Nickname:</strong> {account.nickname || 'None'}</p>
                                        <p><strong>Loan Number:</strong> {account.loanNumber || 'None'}</p>
                                        <p><strong>Account Type:</strong> {account.accountType}</p>
                                        <p><strong>Account Number:</strong> {account.accountNumber}</p>
                                        <p><strong>Routing Number:</strong> {account.routingNumber}</p>
                                        <p><strong>Status:</strong> {account.status}</p>
                                    </div>
                                </div>

                                <Button
                                    onClick={() => window.location.href = '/Accounts'}
                                    className="w-full"
                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                >
                                    Go to Accounts
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-2xl mx-auto">
                <h1 className="text-3xl font-bold mb-8" style={{ color: '#31C16B' }}>
                    Create Sub-Account
                </h1>

                <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>New Account Details</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleCreateAccount} className="space-y-4">
                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Nickname / Property Address</Label>
                                <Input
                                    value={accountData.nickname}
                                    onChange={(e) => setAccountData({...accountData, nickname: e.target.value})}
                                    placeholder="123 Main St or Project Alpha"
                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                />
                            </div>

                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Loan Number</Label>
                                <Input
                                    value={accountData.loanNumber}
                                    onChange={(e) => setAccountData({...accountData, loanNumber: e.target.value})}
                                    placeholder="LN-2024-001"
                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                />
                            </div>

                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Account Type *</Label>
                                <Select
                                    value={accountData.accountType}
                                    onValueChange={(value) => setAccountData({...accountData, accountType: value})}
                                >
                                    <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="CHECKING">Checking</SelectItem>
                                        <SelectItem value="SAVINGS">Savings</SelectItem>
                                        <SelectItem value="MONEY_MARKET">Money Market</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="p-3 rounded" style={{ backgroundColor: '#9AA5A020' }}>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                    This creates a sub-account under your existing customer profile. Funds are never comingled between accounts.
                                </p>
                            </div>

                            <Button
                                type="submit"
                                disabled={loading}
                                className="w-full"
                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            >
                                {loading ? 'Creating Account...' : 'Create Account'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}