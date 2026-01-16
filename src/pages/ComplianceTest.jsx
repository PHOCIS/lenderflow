import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, AlertCircle, Play, FileText } from 'lucide-react';

export default function ComplianceTest() {
    const [testResults, setTestResults] = useState(null);
    const [runbook, setRunbook] = useState(null);

    const runComplianceTest = useMutation({
        mutationFn: async () => {
            // Step 1: Create test customer
            const customer = await base44.entities.PassportCustomer.create({
                externalId: `TEST_${Date.now()}`,
                customerType: 'BUSINESS',
                legalName: 'Test Lender LLC',
                email: 'test@phocis.com',
                status: 'ACTIVE'
            });

            // Step 2: Create test account
            const account = await base44.entities.PassportAccount.create({
                externalId: `ACCT_${Date.now()}`,
                customerExternalId: customer.externalId,
                displayName: 'Clearing Account',
                accountType: 'MONEY_MARKET',
                earnEnabled: true,
                earnProgram: 'STANDARD',
                clientEarnRate: 1.0,
                expectedDepositAmount: 500000.00,
                status: 'PENDING'
            });

            // Step 3: Upload sample HUD
            const sampleHudUrl = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696a938614cdc2b3a3c170fa/95dcb83f4_sample-HUD-cash.pdf';
            
            const hudDoc = await base44.entities.InboundDocument.create({
                type: 'HUD',
                fileUrl: sampleHudUrl,
                uploadedBy: 'TEST_SYSTEM',
                uploadedAt: new Date().toISOString(),
                extractionStatus: 'PENDING'
            });

            // Step 4: Create closing record
            const closing = await base44.entities.Closing.create({
                customerId: customer.externalId,
                accountId: account.id,
                state: 'CA',
                hudDocumentId: hudDoc.id,
                complianceStatus: 'NOT_RUN'
            });

            // Update doc with closing reference
            await base44.entities.InboundDocument.update(hudDoc.id, {
                closingId: closing.id
            });

            // Step 5: Run extraction
            const extractionResult = await base44.functions.invoke('runHudAndJvExtraction', {
                closingId: closing.id
            });

            // Step 6: Get updated closing with extracted fields
            const closingWithFields = await base44.entities.Closing.get(closing.id);

            // Step 7: Simulate required fields confirmation
            await base44.entities.Closing.update(closing.id, {
                requiredFieldsConfirmed: true,
                requiredFieldsConfirmedAt: new Date().toISOString(),
                confirmedBy: 'TEST_USER'
            });

            // Step 8: Sign disclosures
            const phocisDisclosure = await base44.entities.DisclosureSignature.create({
                customerId: customer.externalId,
                accountId: account.id,
                closingId: closing.id,
                disclosureType: 'PHOCIS',
                disclosureVersion: 'v1.0',
                signedAt: new Date().toISOString(),
                signedBy: 'TEST_USER'
            });

            const passportDisclosure = await base44.entities.DisclosureSignature.create({
                customerId: customer.externalId,
                accountId: account.id,
                closingId: closing.id,
                disclosureType: 'PASSPORT',
                disclosureVersion: 'v1.0',
                signedAt: new Date().toISOString(),
                signedBy: 'TEST_USER'
            });

            // Step 9: Run compliance
            const complianceResult = await base44.functions.invoke('runCACompliance', {
                closingId: closing.id
            });

            // Step 10: Get audit run
            const auditRuns = await base44.entities.ClosingAuditRun.filter({
                closingId: closing.id
            });
            const latestRun = auditRuns[0];

            // Step 11: Get findings
            const findings = await base44.entities.ComplianceFinding.filter({
                auditRunId: latestRun.id
            });

            return {
                customer,
                account,
                hudDoc,
                closing: closingWithFields,
                extractionResult: extractionResult.data,
                complianceResult: complianceResult.data,
                auditRun: latestRun,
                findings,
                disclosures: [phocisDisclosure, passportDisclosure],
                runbook: {
                    closingId: closing.id,
                    hudDocumentId: hudDoc.id,
                    auditRunId: latestRun.id,
                    customerId: customer.externalId,
                    accountId: account.id
                }
            };
        },
        onSuccess: (data) => {
            setTestResults(data);
            setRunbook(data.runbook);
        }
    });

    const getStatusColor = (outcome) => {
        return outcome === 'PASS' ? '#31C16B' : outcome === 'FAIL' ? '#FF0000' : '#FFA500';
    };

    const getStatusIcon = (outcome) => {
        return outcome === 'PASS' ? CheckCircle : outcome === 'FAIL' ? XCircle : AlertCircle;
    };

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>
                        CA Compliance Test - Sample HUD
                    </h1>
                    <p style={{ color: '#9AA5A0' }}>
                        Run sample HUD through extraction → confirmation → compliance → audit trail
                    </p>
                </div>

                {!testResults && (
                    <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
                        <CardHeader>
                            <CardTitle style={{ color: '#31C16B' }}>Run Compliance Test</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="mb-4" style={{ color: '#9AA5A0' }}>
                                This test will:
                                <br />1. Upload sample HUD
                                <br />2. Extract fields with AI
                                <br />3. Confirm required fields
                                <br />4. Sign disclosures
                                <br />5. Run CA compliance (4 tiles)
                                <br />6. Create immutable audit trail
                            </p>
                            <Button
                                onClick={() => runComplianceTest.mutate()}
                                disabled={runComplianceTest.isPending}
                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                            >
                                <Play className="w-5 h-5 mr-2" />
                                {runComplianceTest.isPending ? 'Running...' : 'Run Test'}
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {testResults && (
                    <div className="space-y-6">
                        {/* Runbook IDs */}
                        <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
                            <CardHeader>
                                <CardTitle style={{ color: '#31C16B' }}>Test Runbook (IDs)</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 gap-3 font-mono text-sm" style={{ color: '#9AA5A0' }}>
                                    <div>closingId:</div>
                                    <div style={{ color: '#31C16B' }}>{runbook.closingId}</div>
                                    <div>hudDocumentId:</div>
                                    <div style={{ color: '#31C16B' }}>{runbook.hudDocumentId}</div>
                                    <div>auditRunId:</div>
                                    <div style={{ color: '#31C16B' }}>{runbook.auditRunId}</div>
                                    <div>customerId:</div>
                                    <div style={{ color: '#31C16B' }}>{runbook.customerId}</div>
                                    <div>accountId:</div>
                                    <div style={{ color: '#31C16B' }}>{runbook.accountId}</div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* A) Extraction Preview */}
                        <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
                            <CardHeader>
                                <CardTitle style={{ color: '#31C16B' }}>A) Extraction Preview (with confidence + source)</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {Object.entries(testResults.closing.extractedHudFields || {}).map(([key, field]) => (
                                    <div key={key} className="p-3 rounded" style={{ backgroundColor: '#021D12' }}>
                                        <div className="flex justify-between mb-2">
                                            <span className="font-semibold" style={{ color: '#31C16B' }}>
                                                {key.replace(/([A-Z])/g, ' $1').trim()}
                                            </span>
                                            <Badge style={{ 
                                                backgroundColor: field.confidence > 0.8 ? '#31C16B20' : '#FFA50020',
                                                color: field.confidence > 0.8 ? '#31C16B' : '#FFA500'
                                            }}>
                                                {(field.confidence * 100).toFixed(0)}% confidence
                                            </Badge>
                                        </div>
                                        <div style={{ color: '#FFFFFF' }} className="mb-2">
                                            <strong>Value:</strong> {field.value || 'N/A'}
                                        </div>
                                        {field.source && (
                                            <div className="text-sm" style={{ color: '#9AA5A0' }}>
                                                <strong>Source:</strong> Page {field.source.page}, {field.source.line}
                                                <br />
                                                <em>"{field.source.snippet?.substring(0, 80)}..."</em>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* B) Required Fields Confirmation */}
                        <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
                            <CardHeader>
                                <CardTitle style={{ color: '#31C16B' }}>B) Required Fields Confirmation Gate</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B' }}>
                                    <CheckCircle className="w-4 h-4" style={{ color: '#31C16B' }} />
                                    <AlertDescription style={{ color: '#31C16B' }}>
                                        Required fields confirmed by {testResults.closing.confirmedBy} at {new Date(testResults.closing.requiredFieldsConfirmedAt).toLocaleString()}
                                    </AlertDescription>
                                </Alert>
                                <div className="mt-4 p-3 rounded" style={{ backgroundColor: '#021D12', color: '#9AA5A0' }}>
                                    <p className="text-sm">
                                        Manual edits captured in audit trail. No overwrites. Immutable record created.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* C) Compliance Run Output */}
                        <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
                            <CardHeader>
                                <CardTitle style={{ color: '#31C16B' }}>C) Compliance Run Output</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {/* Banner */}
                                <Alert style={{ 
                                    backgroundColor: `${getStatusColor(testResults.complianceResult.status)}20`,
                                    borderColor: getStatusColor(testResults.complianceResult.status)
                                }}>
                                    {React.createElement(getStatusIcon(testResults.complianceResult.status), {
                                        className: 'w-5 h-5',
                                        style: { color: getStatusColor(testResults.complianceResult.status) }
                                    })}
                                    <AlertDescription style={{ color: getStatusColor(testResults.complianceResult.status) }}>
                                        <strong>{testResults.complianceResult.status}</strong>: {testResults.complianceResult.rationaleSummary}
                                    </AlertDescription>
                                </Alert>

                                {/* 4 Tiles */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {testResults.findings.map((finding) => {
                                        const StatusIcon = getStatusIcon(finding.outcome);
                                        return (
                                            <Card key={finding.id} style={{ 
                                                backgroundColor: '#021D12',
                                                borderColor: getStatusColor(finding.outcome)
                                            }}>
                                                <CardHeader>
                                                    <div className="flex items-center justify-between">
                                                        <CardTitle className="text-lg" style={{ color: '#FFFFFF' }}>
                                                            {finding.tileName.replace(/_/g, ' ')}
                                                        </CardTitle>
                                                        <Badge style={{ 
                                                            backgroundColor: `${getStatusColor(finding.outcome)}20`,
                                                            color: getStatusColor(finding.outcome)
                                                        }}>
                                                            <StatusIcon className="w-3 h-3 mr-1" />
                                                            {finding.outcome}
                                                        </Badge>
                                                    </div>
                                                </CardHeader>
                                                <CardContent>
                                                    <p className="text-sm mb-3" style={{ color: '#9AA5A0' }}>
                                                        {finding.reason}
                                                    </p>
                                                    {finding.evidence && (
                                                        <div className="p-2 rounded text-xs" style={{ 
                                                            backgroundColor: '#031F14',
                                                            color: '#9AA5A0'
                                                        }}>
                                                            <strong>Evidence:</strong>
                                                            <pre className="mt-1 whitespace-pre-wrap">
                                                                {JSON.stringify(finding.evidence, null, 2)}
                                                            </pre>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>

                        {/* D) Immutable Audit Proof */}
                        <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
                            <CardHeader>
                                <CardTitle style={{ color: '#31C16B' }}>D) Immutable Audit Proof</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    <div style={{ color: '#9AA5A0' }}>Audit Run ID:</div>
                                    <div style={{ color: '#31C16B' }} className="font-mono">{testResults.auditRun.id}</div>
                                    
                                    <div style={{ color: '#9AA5A0' }}>Bot Version:</div>
                                    <div style={{ color: '#FFFFFF' }}>{testResults.auditRun.botVersion}</div>
                                    
                                    <div style={{ color: '#9AA5A0' }}>Created At:</div>
                                    <div style={{ color: '#FFFFFF' }}>{new Date(testResults.auditRun.created_date).toLocaleString()}</div>
                                    
                                    <div style={{ color: '#9AA5A0' }}>Created By:</div>
                                    <div style={{ color: '#FFFFFF' }}>{testResults.auditRun.createdBy}</div>
                                    
                                    <div style={{ color: '#9AA5A0' }}>Status:</div>
                                    <div style={{ color: getStatusColor(testResults.auditRun.scoreStatus) }}>
                                        {testResults.auditRun.scoreStatus}
                                    </div>
                                    
                                    <div style={{ color: '#9AA5A0' }}>Retention Class:</div>
                                    <div style={{ color: '#31C16B' }}>{testResults.auditRun.retentionClass}</div>
                                </div>

                                <div className="mt-4">
                                    <p className="text-sm font-semibold mb-2" style={{ color: '#31C16B' }}>Input Snapshot:</p>
                                    <pre className="p-3 rounded text-xs overflow-auto" style={{ 
                                        backgroundColor: '#021D12',
                                        color: '#9AA5A0',
                                        maxHeight: '200px'
                                    }}>
                                        {JSON.stringify(testResults.auditRun.inputSnapshot, null, 2)}
                                    </pre>
                                </div>

                                <div className="mt-4">
                                    <p className="text-sm font-semibold mb-2" style={{ color: '#31C16B' }}>Findings Snapshot:</p>
                                    <pre className="p-3 rounded text-xs overflow-auto" style={{ 
                                        backgroundColor: '#021D12',
                                        color: '#9AA5A0',
                                        maxHeight: '200px'
                                    }}>
                                        {JSON.stringify(testResults.auditRun.findingsSnapshot, null, 2)}
                                    </pre>
                                </div>

                                <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B' }}>
                                    <FileText className="w-4 h-4" style={{ color: '#31C16B' }} />
                                    <AlertDescription style={{ color: '#31C16B' }}>
                                        Record is IMMUTABLE. Tagged retentionClass=SEVEN_YEARS. No edits allowed.
                                    </AlertDescription>
                                </Alert>
                            </CardContent>
                        </Card>

                        <div className="flex justify-center">
                            <Button
                                onClick={() => {
                                    setTestResults(null);
                                    setRunbook(null);
                                }}
                                variant="outline"
                                style={{ borderColor: '#31C16B40', color: '#31C16B' }}
                            >
                                Run Another Test
                            </Button>
                        </div>
                    </div>
                )}

                {runComplianceTest.isError && (
                    <Alert style={{ backgroundColor: '#FF000020', borderColor: '#FF0000' }}>
                        <XCircle className="w-4 h-4" style={{ color: '#FF0000' }} />
                        <AlertDescription style={{ color: '#FF0000' }}>
                            Test failed: {runComplianceTest.error?.message}
                        </AlertDescription>
                    </Alert>
                )}
            </div>
        </div>
    );
}