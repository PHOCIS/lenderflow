import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileText, CheckCircle2, Loader2 } from 'lucide-react';

export default function ComplianceStep({ onComplete, customer }) {
    const [uploads, setUploads] = useState({
        finalHud: null,
        finalClosingStatement: null,
        jvAgreement: null
    });
    const [disclosuresAccepted, setDisclosuresAccepted] = useState({
        phocis: false,
        passport: false
    });
    const [uploading, setUploading] = useState(false);

    const { data: masterAccount } = useQuery({
        queryKey: ['master-account', customer.externalId],
        queryFn: async () => {
            const accounts = await base44.entities.PassportAccount.filter({ 
                customerExternalId: customer.externalId,
                isMasterAccount: true
            });
            return accounts[0];
        }
    });

    const handleFileUpload = async (field, file) => {
        setUploading(true);
        try {
            const { file_url } = await base44.integrations.Core.UploadFile({ file });
            setUploads(prev => ({ ...prev, [field]: file_url }));
        } finally {
            setUploading(false);
        }
    };

    const handleComplete = async () => {
        const updates = {
            phocisDisclosuresSigned: disclosuresAccepted.phocis,
            passportDisclosuresSigned: disclosuresAccepted.passport,
            phocisDisclosureVersion: 'v1.0',
            passportDisclosureVersion: 'v1.0',
            disclosuresSignedDate: new Date().toISOString(),
            complianceGatingPassed: true
        };

        if (masterAccount.earnProgram === 'STANDARD') {
            updates.finalHudUrl = uploads.finalHud;
            updates.jvAgreementUrl = uploads.jvAgreement;
        }
        if (uploads.finalClosingStatement) {
            updates.finalClosingStatementUrl = uploads.finalClosingStatement;
        }

        await base44.entities.PassportAccount.update(masterAccount.id, updates);
        onComplete({ complianceDocsUploaded: true });
    };

    const requiresHud = masterAccount?.earnProgram === 'STANDARD';
    const canComplete = 
        disclosuresAccepted.phocis && 
        disclosuresAccepted.passport &&
        (!requiresHud || (uploads.finalHud && uploads.jvAgreement));

    return (
        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
            <CardHeader>
                <CardTitle style={{ color: '#31C16B' }}>Compliance & Documentation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                    <FileText className="w-4 h-4" style={{ color: '#31C16B' }} />
                    <AlertDescription style={{ color: '#ADE6C4' }}>
                        Complete your compliance requirements based on your selected earning program. 
                        All documents are retained for 7 years per regulatory requirements.
                    </AlertDescription>
                </Alert>

                {/* Document Uploads */}
                {requiresHud && (
                    <div className="space-y-4">
                        <h4 className="font-semibold" style={{ color: '#31C16B' }}>
                            Required Documents (Standard Program)
                        </h4>
                        
                        <div>
                            <Label style={{ color: '#ADE6C4' }}>Final HUD *</Label>
                            <div className="mt-2">
                                <Input
                                    type="file"
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    onChange={(e) => handleFileUpload('finalHud', e.target.files[0])}
                                    disabled={uploading}
                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                />
                                {uploads.finalHud && (
                                    <div className="flex items-center gap-2 mt-2" style={{ color: '#31C16B' }}>
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span className="text-sm">Uploaded</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div>
                            <Label style={{ color: '#ADE6C4' }}>JV Agreement *</Label>
                            <div className="mt-2">
                                <Input
                                    type="file"
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    onChange={(e) => handleFileUpload('jvAgreement', e.target.files[0])}
                                    disabled={uploading}
                                    style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                />
                                {uploads.jvAgreement && (
                                    <div className="flex items-center gap-2 mt-2" style={{ color: '#31C16B' }}>
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span className="text-sm">Uploaded</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <div>
                    <Label style={{ color: '#ADE6C4' }}>Final Closing Statement (Optional)</Label>
                    <div className="mt-2">
                        <Input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg"
                            onChange={(e) => handleFileUpload('finalClosingStatement', e.target.files[0])}
                            disabled={uploading}
                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                        />
                        {uploads.finalClosingStatement && (
                            <div className="flex items-center gap-2 mt-2" style={{ color: '#31C16B' }}>
                                <CheckCircle2 className="w-4 h-4" />
                                <span className="text-sm">Uploaded</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Disclosures */}
                <div className="space-y-4 pt-4 border-t" style={{ borderColor: '#31C16B40' }}>
                    <h4 className="font-semibold" style={{ color: '#31C16B' }}>
                        Required Disclosures
                    </h4>

                    <div className="flex items-start gap-3">
                        <Checkbox
                            id="phocis-disclosure"
                            checked={disclosuresAccepted.phocis}
                            onCheckedChange={(checked) => 
                                setDisclosuresAccepted(prev => ({ ...prev, phocis: checked }))
                            }
                        />
                        <Label 
                            htmlFor="phocis-disclosure" 
                            className="text-sm cursor-pointer"
                            style={{ color: '#ADE6C4' }}
                        >
                            I have read and accept the{' '}
                            <a 
                                href="https://phocistech.com/disclosures" 
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline"
                                style={{ color: '#31C16B' }}
                            >
                                PHOCIS Tech© Platform Disclosures
                            </a>
                            , including the Yield + Ownership Model terms
                        </Label>
                    </div>

                    <div className="flex items-start gap-3">
                        <Checkbox
                            id="passport-disclosure"
                            checked={disclosuresAccepted.passport}
                            onCheckedChange={(checked) => 
                                setDisclosuresAccepted(prev => ({ ...prev, passport: checked }))
                            }
                        />
                        <Label 
                            htmlFor="passport-disclosure" 
                            className="text-sm cursor-pointer"
                            style={{ color: '#ADE6C4' }}
                        >
                            I have read and accept the{' '}
                            <a 
                                href="https://passport.com/disclosures" 
                                target="_blank"
                                rel="noopener noreferrer"
                                className="underline"
                                style={{ color: '#31C16B' }}
                            >
                                Passport Banking Disclosures
                            </a>
                            {' '}and FDIC insurance terms
                        </Label>
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <Button 
                        onClick={handleComplete}
                        disabled={!canComplete || uploading}
                        style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                        size="lg"
                    >
                        {uploading ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Uploading...</>
                        ) : (
                            'Complete Compliance'
                        )}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}