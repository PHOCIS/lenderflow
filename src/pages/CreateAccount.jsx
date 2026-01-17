import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, Upload, Loader2 } from 'lucide-react';
import HudUploadStep from '../components/compliance/HudUploadStep';
import RequiredFieldsConfirmation from '../components/compliance/RequiredFieldsConfirmation';
import ComplianceResults from '../components/compliance/ComplianceResults';

export default function CreateAccountPage() {
    const [loading, setLoading] = useState(false);
    const [account, setAccount] = useState(null);
    const [closing, setClosing] = useState(null);
    const [customer, setCustomer] = useState(null);
    const [step, setStep] = useState('type-selection'); // type-selection, account-details, hud-upload, fields-confirmation, disclosures, compliance, complete
    const [uploadingDocs, setUploadingDocs] = useState(false);
    const [selectedPath, setSelectedPath] = useState(null);
    const [complianceResult, setComplianceResult] = useState(null);
    const [findings, setFindings] = useState([]);
    const [signingDisclosures, setSigningDisclosures] = useState(false);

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

            setCustomer(customers[0]);

            let earnProgram = accountData.earnProgram;
            if (selectedPath === 'traditional') {
                earnProgram = 'TRADITIONAL';
            }

            const result = await base44.functions.invoke('createPassportAccount', {
                externalId: accountData.externalId,
                customerExternalId: customers[0].externalId,
                accountType: 'MONEY_MARKET'
            });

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

            const existingAccounts = await base44.entities.PassportAccount.filter({
                customerExternalId: customers[0].externalId
            });
            
            const masterAccount = existingAccounts.find(acc => acc.isMasterAccount);
            const isMasterAccount = !masterAccount;
            const parentMasterAccountId = masterAccount ? masterAccount.id : null;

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
                complianceGatingPassed: false,
                status: 'PENDING'
            });

            const accountWithDetails = { 
                ...result.data.account, 
                id: result.data.account.id,
                loanNumber: accountData.loanNumber, 
                nickname: accountData.nickname,
                earnProgram,
                earnEnabled,
                isMasterAccount,
                clientEarnRate
            };

            setAccount(accountWithDetails);

            // Create Closing record
            const newClosing = await base44.entities.Closing.create({
                customerId: customers[0].externalId,
                accountId: accountWithDetails.id,
                state: 'CA',
                complianceStatus: 'NOT_RUN'
            });

            setClosing(newClosing);
            setStep('hud-upload');
        } catch (error) {
            alert('Error creating account: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleHudExtractionComplete = async (extractionData) => {
        const updatedClosing = await base44.entities.Closing.get(closing.id);
        setClosing(updatedClosing);
        setStep('fields-confirmation');
    };

    const handleFieldsConfirmed = async () => {
        setStep('disclosures');
    };

    const handleSignDisclosures = async () => {
        setSigningDisclosures(true);
        try {
            const user = await base44.auth.me();

            await base44.entities.DisclosureSignature.create({
                customerId: customer.externalId,
                accountId: account.id,
                closingId: closing.id,
                disclosureType: 'PHOCIS',
                disclosureVersion: 'v1.0',
                signedAt: new Date().toISOString(),
                signedBy: user.email
            });

            await base44.entities.DisclosureSignature.create({
                customerId: customer.externalId,
                accountId: account.id,
                closingId: closing.id,
                disclosureType: 'PASSPORT',
                disclosureVersion: 'v1.0',
                signedAt: new Date().toISOString(),
                signedBy: user.email
            });

            await base44.entities.PassportAccount.update(account.id, {
                phocisDisclosuresSigned: true,
                phocisDisclosureVersion: 'v1.0',
                passportDisclosuresSigned: true,
                passportDisclosureVersion: 'v1.0',
                disclosuresSignedDate: new Date().toISOString()
            });

            setStep('compliance');
            
            // Auto-run compliance
            await runCompliance();
        } catch (error) {
            alert('Error signing disclosures: ' + error.message);
        } finally {
            setSigningDisclosures(false);
        }
    };

    const runCompliance = async () => {
        try {
            const result = await base44.functions.invoke('runCACompliance', {
                closingId: closing.id
            });

            setComplianceResult(result.data);

            const auditRuns = await base44.entities.ClosingAuditRun.filter({
                closingId: closing.id
            });

            if (auditRuns.length > 0) {
                const latestRun = auditRuns[0];
                const complianceFindings = await base44.entities.ComplianceFinding.filter({
                    auditRunId: latestRun.id
                });
                setFindings(complianceFindings);

                // Update closing and account based on compliance result
                await base44.entities.Closing.update(closing.id, {
                    complianceStatus: result.data.status,
                    latestAuditRunId: latestRun.id
                });

                if (result.data.status === 'PASS') {
                    await base44.entities.PassportAccount.update(account.id, {
                        complianceGatingPassed: true,
                        status: 'ACTIVE'
                    });
                    setStep('complete');
                } else {
                    // Stays PENDING, requires admin override
                    setStep('compliance');
                }
            }
        } catch (error) {
            alert('Error running compliance: ' + error.message);
        }
    };

    if (step === 'complete') {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-2xl mx-auto">
                    <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }} className="flex items-center gap-2">
                                <CheckCircle2 className="w-6 h-6" />
                                Account Active
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B' }}>
                                <AlertDescription style={{ color: '#31C16B' }}>
                                    Your account has passed compliance and is now ACTIVE. You can now fund and request draws.
                                </AlertDescription>
                            </Alert>
                            <div className="p-4 rounded" style={{ backgroundColor: '#021D12' }}>
                                <p className="text-sm" style={{ color: '#9AA5A0' }}>Account Details:</p>
                                <p style={{ color: '#FFFFFF' }}>{account.nickname || account.loanNumber}</p>
                                <p style={{ color: '#9AA5A0' }}>Account Number: {account.accountNumber}</p>
                            </div>
                            <Button
                                onClick={() => window.location.href = '/Accounts'}
                                className="w-full"
                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            >
                                View Account
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    if (step === 'compliance' && complianceResult) {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-4xl mx-auto space-y-6">
                    <h1 className="text-3xl font-bold" style={{ color: '#31C16B' }}>
                        Compliance Review Results
                    </h1>
                    <ComplianceResults complianceResult={complianceResult} findings={findings} />
                    
                    {complianceResult.status !== 'PASS' && (
                        <Alert style={{ backgroundColor: '#FFA50020', borderColor: '#FFA500' }}>
                            <AlertDescription style={{ color: '#FFA500' }}>
                                Account activation blocked. Admin override required. Contact support for review.
                            </AlertDescription>
                        </Alert>
                    )}
                </div>
            </div>
        );
    }

    if (step === 'disclosures') {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-2xl mx-auto">
                    <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }}>
                                Sign Required Disclosures
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                                <AlertDescription style={{ color: '#ADE6C4' }}>
                                    Before running compliance, you must review and sign required disclosures.
                                </AlertDescription>
                            </Alert>

                            <div className="p-4 rounded space-y-3" style={{ backgroundColor: '#021D12' }}>
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-5 h-5" style={{ color: '#31C16B' }} />
                                    <span style={{ color: '#FFFFFF' }}>PHOCIS Account Disclosures v1.0</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <CheckCircle2 className="w-5 h-5" style={{ color: '#31C16B' }} />
                                    <span style={{ color: '#FFFFFF' }}>Passport Banking Disclosures v1.0</span>
                                </div>
                            </div>

                            <Button
                                onClick={handleSignDisclosures}
                                disabled={signingDisclosures}
                                className="w-full"
                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            >
                                {signingDisclosures ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Signing & Running Compliance...
                                    </>
                                ) : (
                                    'I Agree - Sign Disclosures & Run Compliance'
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    if (step === 'fields-confirmation' && closing) {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-2xl mx-auto">
                    <h1 className="text-3xl font-bold mb-6" style={{ color: '#31C16B' }}>
                        Confirm Extracted Fields
                    </h1>
                    <RequiredFieldsConfirmation
                        closing={closing}
                        onComplete={handleFieldsConfirmed}
                    />
                </div>
            </div>
        );
    }

    if (step === 'hud-upload' && closing) {
        return (
            <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
                <div className="max-w-2xl mx-auto">
                    <h1 className="text-3xl font-bold mb-6" style={{ color: '#31C16B' }}>
                        Upload HUD Document
                    </h1>
                    <HudUploadStep
                        closingId={closing.id}
                        onComplete={handleHudExtractionComplete}
                    />
                </div>
            </div>
        );
    }

    if (step === 'type-selection') {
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
                            onClick={() => { setSelectedPath('traditional'); setStep('account-details'); }}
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
                            onClick={() => { setSelectedPath('interest'); setStep('account-details'); }}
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
                        onClick={() => setStep('type-selection')}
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

                            <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                                <AlertDescription style={{ color: '#ADE6C4' }}>
                                    After creating the account, you'll upload compliance documents and run automated compliance checks before activation.
                                </AlertDescription>
                            </Alert>

                            <Button
                                type="submit"
                                disabled={loading || (selectedPath === 'interest' && !accountData.earnProgram)}
                                className="w-full"
                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            >
                                {loading ? 'Creating Account...' : 'Create Account & Begin Compliance'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}