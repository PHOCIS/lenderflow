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
        earnProgram: '',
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
            // Set earn program based on path
            let earnProgram = accountData.earnProgram;
            if (selectedPath === 'traditional') {
                earnProgram = 'TRADITIONAL';
            }

            const result = await base44.functions.invoke('createPassportAccount', {
                externalId: accountData.externalId,
                customerExternalId: customers[0].externalId,
                accountType: 'MONEY_MARKET'
            });

            // Set earn rates based on program
            let clientEarnRate = 0;
            let earnEnabled = false;
            
            if (earnProgram === 'STANDARD') {
                clientEarnRate = 1.00;
                earnEnabled = true;
            } else if (earnProgram === 'SIDE_CAR') {
                clientEarnRate = 3.00;
                earnEnabled = true;
            }

            const phocisGrossYieldRate = 3.0;
            const netYieldRate = phocisGrossYieldRate - clientEarnRate;
            const rateEffectiveFrom = new Date().toISOString().split('T')[0];
            const rateVersion = 'v1.0';

            // Check if master account exists
            const existingAccounts = await base44.entities.PassportAccount.filter({
                customerExternalId: customers[0].externalId
            });
            
            const masterAccount = existingAccounts.find(acc => acc.isMasterAccount);
            const isMasterAccount = !masterAccount; // First account becomes master
            const parentMasterAccountId = masterAccount ? masterAccount.id : null;

            // Update with all details
            await base44.entities.PassportAccount.update(result.data.account.id, {
                displayName: 'Clearing Account',
                loanNumber: accountData.loanNumber,
                nickname: accountData.nickname,
                earnProgram,
                earnEnabled,
                clientEarnRate,
                phocisGrossYieldRate,
                netYieldRate,
                rateEffectiveFrom,
                rateVersion,
                isMasterAccount,
                parentMasterAccountId,
                finalClosingStatementUrl: accountData.finalClosingStatement,
                finalHudUrl: accountData.finalHud,
                jvAgreementUrl: accountData.jvAgreement,
                complianceGatingPassed: false
            });

            setAccount({ 
                ...result.data.account, 
                loanNumber: accountData.loanNumber, 
                nickname: accountData.nickname,
                earnProgram,
                earnEnabled,
                isMasterAccount,
                clientEarnRate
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
                                    <p>Account Type: {account.isMasterAccount ? 'Master Clearing Account' : 'Clearing Account'}</p>
                                    <p>Earn Enabled: {account.earnEnabled ? 'Yes' : 'No'}</p>
                                    {account.earnEnabled && <p>Your Earn Rate: {account.clientEarnRate}%</p>}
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
                                    <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>Earn Disabled</p>
                                    <p className="text-sm mt-1" style={{ color: '#ADE6C4' }}>Traditional Clearing Account</p>
                                </div>
                                <ul className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                                    <li>✓ Standard clearing account</li>
                                    <li>✓ FDIC insured</li>
                                    <li>✓ Requires Final HUD</li>
                                    <li>✓ No interest credit</li>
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
                                        <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>3% Earn Rate</p>
                                        <p className="text-sm mt-1" style={{ color: '#ADE6C4' }}>Side-Car Program</p>
                                    </div>
                                    <div className="p-3 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                        <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>1% Earn Rate</p>
                                        <p className="text-sm mt-1" style={{ color: '#ADE6C4' }}>Standard Program (HUD + JV)</p>
                                    </div>
                                </div>
                                <ul className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                                    <li>✓ Interest credit from PHOCIS yield share</li>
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

    const requiresHudAndJv = accountData.earnProgram === 'STANDARD';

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
                                    <Label style={{ color: '#ADE6C4' }}>Interest Earning Program *</Label>
                                    <Select
                                        value={accountData.earnProgram}
                                        onValueChange={(value) => setAccountData({...accountData, earnProgram: value})}
                                    >
                                        <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                            <SelectValue placeholder="Select earn program" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="SIDE_CAR">Side-Car (3% Earn Rate)</SelectItem>
                                            <SelectItem value="STANDARD">Standard (1% Earn Rate - HUD + JV Required)</SelectItem>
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

                            {selectedPath === 'interest' && accountData.earnProgram === 'SIDE_CAR' && (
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
                                   (selectedPath === 'interest' && !accountData.earnProgram) ||
                                   (selectedPath === 'traditional' && !accountData.finalHud) ||
                                   (selectedPath === 'interest' && accountData.earnProgram === 'SIDE_CAR' && !accountData.finalClosingStatement) ||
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