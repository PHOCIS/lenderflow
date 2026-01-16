import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CheckCircle2, Upload } from 'lucide-react';

export default function CreateAccountPage() {
    const [loading, setLoading] = useState(false);
    const [account, setAccount] = useState(null);
    const [uploadingDocs, setUploadingDocs] = useState(false);

    const [accountData, setAccountData] = useState({
        externalId: `acct-${Date.now()}`,
        accountType: 'CHECKING',
        accountCategory: 'TRADITIONAL_ESCROW',
        loanNumber: '',
        nickname: '',
        finalClosingStatement: null,
        finalHud: null,
        jvAgreement: null
    });

    const handleFileUpload = async (file, fieldName) => {
        setUploadingDocs(true);
        try {
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            setAccountData(prev => ({ ...prev, [fieldName]: file_url }));
        } catch (error) {
            alert('Error uploading file: ' + error.message);
        } finally {
            setUploadingDocs(false);
        }
    };

    const handleCreateAccount = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const user = await base44.auth.me();
            
            const customers = await base44.entities.PassportCustomer.filter({
                created_by: user.email
            }, '-created_date', 1);

            if (!customers?.length) {
                alert('No customer found. Complete KYC onboarding first.');
                return;
            }

            // Create account via Passport
            const result = await base44.functions.invoke('createPassportAccount', {
                externalId: accountData.externalId,
                customerExternalId: customers[0].externalId,
                accountType: accountData.accountType
            });

            // Set APY based on category
            let apyRate = 0;
            let apyEligible = false;
            
            if (accountData.accountCategory === 'INTEREST_EARNING_1PCT') {
                apyRate = 1.00;
                apyEligible = true;
            } else if (accountData.accountCategory === 'SIDECAR_3PCT') {
                apyRate = 3.00;
                apyEligible = true;
            }

            // Update with all details
            await base44.entities.PassportAccount.update(result.data.account.id, {
                loanNumber: accountData.loanNumber,
                nickname: accountData.nickname,
                accountCategory: accountData.accountCategory,
                apyRate,
                apyEligible,
                finalClosingStatementUrl: accountData.finalClosingStatement,
                finalHudUrl: accountData.finalHud,
                jvAgreementUrl: accountData.jvAgreement
            });

            setAccount({ 
                ...result.data.account, 
                loanNumber: accountData.loanNumber, 
                nickname: accountData.nickname,
                accountCategory: accountData.accountCategory,
                apyRate
            });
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
                                        <p><strong>Category:</strong> {account.accountCategory}</p>
                                        <p><strong>APY Rate:</strong> {account.apyRate}%</p>
                                        <p><strong>Account Type:</strong> {account.accountType}</p>
                                        <p><strong>Account Number:</strong> {account.accountNumber}</p>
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

    const requiresHudAndJv = accountData.accountCategory === 'INTEREST_EARNING_1PCT';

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
                                <Label style={{ color: '#ADE6C4' }}>Account Category *</Label>
                                <Select
                                    value={accountData.accountCategory}
                                    onValueChange={(value) => setAccountData({...accountData, accountCategory: value})}
                                >
                                    <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="TRADITIONAL_ESCROW">Traditional Escrow (0% APY)</SelectItem>
                                        <SelectItem value="SIDECAR_3PCT">Side-Car Account (3% APY)</SelectItem>
                                        <SelectItem value="INTEREST_EARNING_1PCT">Interest-Earning (1% APY - Requires HUD/JV)</SelectItem>
                                    </SelectContent>
                                </Select>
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

                            <div>
                                <Label style={{ color: '#ADE6C4' }}>Final Closing Statement *</Label>
                                <div className="mt-2">
                                    <label className="cursor-pointer">
                                        <div className="border-2 border-dashed rounded-lg p-4 text-center" 
                                             style={{ borderColor: '#31C16B40' }}>
                                            <Upload className="w-8 h-8 mx-auto mb-2" style={{ color: '#31C16B' }} />
                                            <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                                {accountData.finalClosingStatement ? 'File uploaded ✓' : 'Click to upload'}
                                            </p>
                                        </div>
                                        <input
                                            type="file"
                                            className="hidden"
                                            onChange={(e) => handleFileUpload(e.target.files[0], 'finalClosingStatement')}
                                            accept=".pdf,.jpg,.jpeg,.png"
                                        />
                                    </label>
                                </div>
                            </div>

                            {requiresHudAndJv && (
                                <>
                                    <div>
                                        <Label style={{ color: '#ADE6C4' }}>Final HUD *</Label>
                                        <div className="mt-2">
                                            <label className="cursor-pointer">
                                                <div className="border-2 border-dashed rounded-lg p-4 text-center" 
                                                     style={{ borderColor: '#31C16B40' }}>
                                                    <Upload className="w-8 h-8 mx-auto mb-2" style={{ color: '#31C16B' }} />
                                                    <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                                        {accountData.finalHud ? 'File uploaded ✓' : 'Click to upload'}
                                                    </p>
                                                </div>
                                                <input
                                                    type="file"
                                                    className="hidden"
                                                    onChange={(e) => handleFileUpload(e.target.files[0], 'finalHud')}
                                                    accept=".pdf,.jpg,.jpeg,.png"
                                                />
                                            </label>
                                        </div>
                                    </div>

                                    <div>
                                        <Label style={{ color: '#ADE6C4' }}>JV Agreement *</Label>
                                        <div className="mt-2">
                                            <label className="cursor-pointer">
                                                <div className="border-2 border-dashed rounded-lg p-4 text-center" 
                                                     style={{ borderColor: '#31C16B40' }}>
                                                    <Upload className="w-8 h-8 mx-auto mb-2" style={{ color: '#31C16B' }} />
                                                    <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                                        {accountData.jvAgreement ? 'File uploaded ✓' : 'Click to upload'}
                                                    </p>
                                                </div>
                                                <input
                                                    type="file"
                                                    className="hidden"
                                                    onChange={(e) => handleFileUpload(e.target.files[0], 'jvAgreement')}
                                                    accept=".pdf,.jpg,.jpeg,.png"
                                                />
                                            </label>
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="p-3 rounded" style={{ backgroundColor: '#9AA5A020' }}>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                    This creates a sub-account under your existing customer profile. Funds are never commingled between accounts.
                                </p>
                            </div>

                            <Button
                                type="submit"
                                disabled={loading || uploadingDocs || !accountData.finalClosingStatement || (requiresHudAndJv && (!accountData.finalHud || !accountData.jvAgreement))}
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