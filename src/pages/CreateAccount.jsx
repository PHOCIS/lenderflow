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
    const [selectedPath, setSelectedPath] = useState(null);
    const [needsDisclosures, setNeedsDisclosures] = useState(false);

    const [accountData, setAccountData] = useState({
        externalId: `acct-${Date.now()}`,
        accountCategory: '',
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
            // Set category based on path
            let category = accountData.accountCategory;
            if (selectedPath === 'traditional') {
                category = 'TRADITIONAL_ESCROW';
            }

            const result = await base44.functions.invoke('createPassportAccount', {
                externalId: accountData.externalId,
                customerExternalId: customers[0].externalId,
                accountType: 'MONEY_MARKET'
            });

            // Set APY based on category
            let clientApyRate = 0;
            
            if (category === 'INTEREST_EARNING_1PCT') {
                clientApyRate = 1.00;
            } else if (category === 'SIDECAR_3PCT') {
                clientApyRate = 3.00;
            }

            const grossApyRate = 3.0;
            const netApyRate = grossApyRate - clientApyRate;

            // Check if this is the first account (will be master)
            const existingAccounts = await base44.entities.PassportAccount.filter({
                customerExternalId: customers[0].externalId
            });
            const isMasterAccount = existingAccounts.length === 0;

            // Update with all details
            await base44.entities.PassportAccount.update(result.data.account.id, {
                loanNumber: accountData.loanNumber,
                nickname: accountData.nickname,
                accountCategory: category,
                isMasterAccount,
                grossApyRate,
                clientApyRate,
                netApyRate,
                finalClosingStatementUrl: accountData.finalClosingStatement,
                finalHudUrl: accountData.finalHud,
                jvAgreementUrl: accountData.jvAgreement
            });

            setAccount({ 
                ...result.data.account, 
                loanNumber: accountData.loanNumber, 
                nickname: accountData.nickname,
                accountCategory: category,
                isMasterAccount,
                clientApyRate,
                netApyRate
            });
            setNeedsDisclosures(true);
        } catch (error) {
            alert('Error creating account: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    if (account && needsDisclosures) {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-2xl mx-auto">
                    <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }}>
                                Sign Required Disclosures
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="p-4 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                    Before your account becomes active, you must review and sign:
                                </p>
                                <ul className="list-disc ml-6 mt-2 text-sm space-y-1" style={{ color: '#ADE6C4' }}>
                                    <li>PHOCIS Account Disclosures</li>
                                    <li>Passport Banking Disclosures</li>
                                </ul>
                            </div>

                            <div className="p-4 rounded" style={{ backgroundColor: '#021D12' }}>
                                <div className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                                    <p><strong style={{ color: '#31C16B' }}>Account Created:</strong></p>
                                    <p>Nickname: {account.nickname || 'None'}</p>
                                    <p>Loan Number: {account.loanNumber || 'None'}</p>
                                    <p>Account Type: {account.isMasterAccount ? 'Master Clearing Account' : 'Sub-Account'}</p>
                                    <p>Your APY Rate: {account.clientApyRate}%</p>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <Button
                                    className="w-full"
                                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                    onClick={() => {
                                        alert('Disclosure signing flow would open here');
                                        setNeedsDisclosures(false);
                                    }}
                                >
                                    Review & Sign Disclosures
                                </Button>
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                                    onClick={() => window.location.href = '/Accounts'}
                                >
                                    Sign Later
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    if (!selectedPath) {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>
                        Create Sub-Account
                    </h1>
                    <p className="mb-8" style={{ color: '#9AA5A0' }}>
                        Choose your account type
                    </p>

                    <div className="grid md:grid-cols-2 gap-6">
                        <Card 
                            className="cursor-pointer hover:border-[#31C16B] transition-all"
                            style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}
                            onClick={() => setSelectedPath('traditional')}
                        >
                            <CardHeader>
                                <CardTitle style={{ color: '#31C16B' }}>Traditional Accounts</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="p-3 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                    <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>0% APY</p>
                                    <p className="text-sm mt-1" style={{ color: '#ADE6C4' }}>You Earn 0%</p>
                                </div>
                                <ul className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                                    <li>✓ Standard clearing account</li>
                                    <li>✓ FDIC insured</li>
                                    <li>✓ Requires Final HUD</li>
                                    <li>✓ No revenue share</li>
                                </ul>
                                <Button className="w-full" style={{ backgroundColor: '#31C16B', color: '#021D12' }}>
                                    Select Traditional
                                </Button>
                            </CardContent>
                        </Card>

                        <Card 
                            className="cursor-pointer hover:border-[#31C16B] transition-all"
                            style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}
                            onClick={() => setSelectedPath('interest')}
                        >
                            <CardHeader>
                                <CardTitle style={{ color: '#31C16B' }}>Interest Earning</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="space-y-2">
                                    <div className="p-3 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                        <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>3% APY</p>
                                        <p className="text-sm mt-1" style={{ color: '#ADE6C4' }}>You Earn 3%</p>
                                    </div>
                                    <div className="p-3 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                        <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>1% APY</p>
                                        <p className="text-sm mt-1" style={{ color: '#ADE6C4' }}>You Earn 1%</p>
                                    </div>
                                </div>
                                <ul className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                                    <li>✓ Revenue share from PHOCIS earnings</li>
                                    <li>✓ FDIC insured clearing account</li>
                                    <li>✓ Additional documentation required</li>
                                </ul>
                                <Button className="w-full" style={{ backgroundColor: '#31C16B', color: '#021D12' }}>
                                    Select Interest Earning
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        );
    }

    const requiresHudAndJv = accountData.accountCategory === 'INTEREST_EARNING_1PCT';

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-2xl mx-auto">
                <div className="mb-8">
                    <Button
                        variant="ghost"
                        onClick={() => setSelectedPath(null)}
                        style={{ color: '#9AA5A0', marginBottom: '1rem' }}
                    >
                        ← Back to Account Types
                    </Button>
                    <h1 className="text-3xl font-bold" style={{ color: '#31C16B' }}>
                        {selectedPath === 'traditional' ? 'Traditional Account' : 'Interest Earning Account'}
                    </h1>
                </div>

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

                            {selectedPath === 'interest' && (
                                <div>
                                    <Label style={{ color: '#ADE6C4' }}>Revenue Share Option *</Label>
                                    <Select
                                        value={accountData.accountCategory}
                                        onValueChange={(value) => setAccountData({...accountData, accountCategory: value})}
                                    >
                                        <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                            <SelectValue placeholder="Select your APY rate" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="SIDECAR_3PCT">3% APY (Side-Car)</SelectItem>
                                            <SelectItem value="INTEREST_EARNING_1PCT">1% APY (Standard)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}



                            {selectedPath === 'traditional' && (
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
                            )}

                            {selectedPath === 'interest' && accountData.accountCategory === 'SIDECAR_3PCT' && (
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
                            )}

                            {requiresHudAndJv && (
                                <>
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
                                    All accounts are FDIC-insured Clearing Accounts. Funds are never commingled between accounts.
                                </p>
                            </div>

                            <Button
                                type="submit"
                                disabled={
                                    loading || 
                                    uploadingDocs || 
                                    !accountData.accountCategory ||
                                    (selectedPath === 'traditional' && !accountData.finalHud) ||
                                    (selectedPath === 'interest' && accountData.accountCategory === 'SIDECAR_3PCT' && !accountData.finalClosingStatement) ||
                                    (requiresHudAndJv && (!accountData.finalClosingStatement || !accountData.finalHud || !accountData.jvAgreement))
                                }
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