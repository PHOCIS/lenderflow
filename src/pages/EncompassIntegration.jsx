import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, AlertCircle, ExternalLink, Download, FileText } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function EncompassIntegrationPage() {
    const [loanGuid, setLoanGuid] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);
    const [earnProgram, setEarnProgram] = useState('STANDARD');

    const handlePullLoan = async () => {
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await base44.functions.invoke('encompassPullLoan', { loanGuid });
            setResult({ type: 'loan', data: response.data });
        } catch (err) {
            setError(err.message || 'Failed to pull loan data');
        } finally {
            setLoading(false);
        }
    };

    const handlePullDocuments = async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await base44.functions.invoke('encompassPullDocuments', { 
                loanGuid,
                documentTypes: ['HUD-1', 'HUD', 'Settlement Statement', '1003', '1008']
            });
            setResult({ type: 'documents', data: response.data });
        } catch (err) {
            setError(err.message || 'Failed to pull documents');
        } finally {
            setLoading(false);
        }
    };

    const handleSyncBorrower = async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await base44.functions.invoke('encompassSyncBorrower', { loanGuid });
            setResult({ type: 'sync', data: response.data });
        } catch (err) {
            setError(err.message || 'Failed to sync borrower');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateAccount = async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await base44.functions.invoke('encompassCreateAccount', { 
                loanGuid,
                accountDetails: {
                    earnEnabled: earnProgram !== 'TRADITIONAL',
                    earnProgram: earnProgram
                }
            });
            setResult({ type: 'account', data: response.data });
        } catch (err) {
            setError(err.message || 'Failed to create account');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen p-8" style={{ backgroundColor: '#F8FAF9' }}>
            <div className="max-w-6xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-bold" style={{ color: '#021D12' }}>
                        Encompass Integration
                    </h1>
                    <p className="text-gray-600 mt-2">
                        Pull loan data, documents, and create accounts from Encompass
                    </p>
                </div>

                {/* Input Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Loan GUID</CardTitle>
                        <CardDescription>
                            Enter the Encompass loan GUID to pull data
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Encompass Loan GUID</Label>
                            <Input
                                placeholder="e.g., {12345678-1234-1234-1234-123456789012}"
                                value={loanGuid}
                                onChange={(e) => setLoanGuid(e.target.value)}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Earn Program</Label>
                            <Select value={earnProgram} onValueChange={setEarnProgram}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="TRADITIONAL">Traditional (0%)</SelectItem>
                                    <SelectItem value="STANDARD">Standard (1% + HUD/JV)</SelectItem>
                                    <SelectItem value="SIDE_CAR">Side Car (3%)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex gap-2 flex-wrap">
                            <Button 
                                onClick={handlePullLoan}
                                disabled={!loanGuid || loading}
                            >
                                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                Pull Loan Data
                            </Button>

                            <Button 
                                variant="outline"
                                onClick={handlePullDocuments}
                                disabled={!loanGuid || loading}
                            >
                                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                Pull Documents
                            </Button>

                            <Button 
                                variant="outline"
                                onClick={handleSyncBorrower}
                                disabled={!loanGuid || loading}
                            >
                                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                Sync Borrower
                            </Button>

                            <Button 
                                onClick={handleCreateAccount}
                                disabled={!loanGuid || loading}
                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            >
                                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                Create Account (Full Flow)
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Error Display */}
                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Results Display */}
                {result?.type === 'loan' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CheckCircle className="w-5 h-5 text-green-600" />
                                Loan Data Retrieved
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label className="text-gray-500">Loan Number</Label>
                                    <p className="font-medium">{result.data.loanData.loanNumber}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Borrower Name</Label>
                                    <p className="font-medium">{result.data.loanData.borrowerName}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Email</Label>
                                    <p className="font-medium">{result.data.loanData.borrowerEmail}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Phone</Label>
                                    <p className="font-medium">{result.data.loanData.borrowerPhone}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Loan Amount</Label>
                                    <p className="font-medium">${result.data.loanData.loanAmount?.toLocaleString()}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Status</Label>
                                    <Badge>{result.data.loanData.status}</Badge>
                                </div>
                                <div className="col-span-2">
                                    <Label className="text-gray-500">Property Address</Label>
                                    <p className="font-medium">{result.data.loanData.propertyAddress}</p>
                                </div>
                            </div>

                            {result.data.loanData.disbursements?.length > 0 && (
                                <div>
                                    <Label className="text-gray-500 mb-2 block">Disbursements (1008)</Label>
                                    <div className="space-y-2">
                                        {result.data.loanData.disbursements.map((disb, idx) => (
                                            <div key={idx} className="p-3 border rounded">
                                                <p className="font-medium">{disb.payee || 'Unknown Payee'}</p>
                                                <p className="text-sm text-gray-600">
                                                    ${disb.amount?.toLocaleString()} - {disb.description}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {result?.type === 'documents' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="w-5 h-5 text-green-600" />
                                Documents Retrieved ({result.data.documents.length})
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                {result.data.documents.map((doc, idx) => (
                                    <div key={idx} className="flex items-center justify-between p-3 border rounded">
                                        <div>
                                            <p className="font-medium">{doc.title}</p>
                                            <p className="text-sm text-gray-600">{doc.type}</p>
                                        </div>
                                        <Button 
                                            size="sm" 
                                            variant="outline"
                                            onClick={() => window.open(doc.fileUrl, '_blank')}
                                        >
                                            <Download className="w-4 h-4 mr-2" />
                                            View
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {result?.type === 'sync' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CheckCircle className="w-5 h-5 text-green-600" />
                                {result.data.message}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <p><strong>Customer ID:</strong> {result.data.customer.externalId}</p>
                                <p><strong>Email:</strong> {result.data.customer.email}</p>
                                <p><strong>Loan Number:</strong> {result.data.customer.loanNumber}</p>
                                <p><strong>Property:</strong> {result.data.customer.propertyAddress}</p>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {result?.type === 'account' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <CheckCircle className="w-5 h-5 text-green-600" />
                                Account Created Successfully
                            </CardTitle>
                            <CardDescription>{result.data.message}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <Alert>
                                <AlertDescription>
                                    Account is pending compliance approval. Navigate to the account detail page to complete field confirmation and compliance checks.
                                </AlertDescription>
                            </Alert>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label className="text-gray-500">Account ID</Label>
                                    <p className="font-medium">{result.data.account.id}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Account Number</Label>
                                    <p className="font-medium">{result.data.account.accountNumber || 'Pending'}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Customer</Label>
                                    <p className="font-medium">{result.data.customer.email}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Earn Program</Label>
                                    <Badge>{result.data.account.earnProgram}</Badge>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Status</Label>
                                    <Badge>{result.data.account.status}</Badge>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Compliance</Label>
                                    <Badge variant="outline">{result.data.closing.complianceStatus}</Badge>
                                </div>
                            </div>

                            <div>
                                <Label className="text-gray-500 mb-2 block">Documents Retrieved</Label>
                                <div className="space-y-2">
                                    {result.data.allDocuments.map((doc, idx) => (
                                        <div key={idx} className="flex items-center justify-between p-2 border rounded text-sm">
                                            <span>{doc.title}</span>
                                            <Badge variant="outline">{doc.type}</Badge>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {result.data.extraction && (
                                <div>
                                    <Label className="text-gray-500 mb-2 block">HUD Extraction Status</Label>
                                    <Badge>
                                        {result.data.extraction.success ? 'Extracted' : 'Pending Review'}
                                    </Badge>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}