import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, FileText, Loader2, CheckCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function HudUploadStep({ closingId, onComplete }) {
    const [uploading, setUploading] = useState(false);
    const [extracting, setExtracting] = useState(false);
    const [hudDoc, setHudDoc] = useState(null);
    const [error, setError] = useState(null);

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setUploading(true);
            setError(null);

            // Upload file
            const { file_url } = await base44.integrations.Core.UploadFile({ file });

            // Create document record
            const doc = await base44.entities.InboundDocument.create({
                type: 'HUD',
                fileUrl: file_url,
                uploadedBy: (await base44.auth.me()).email,
                uploadedAt: new Date().toISOString(),
                extractionStatus: 'PENDING',
                closingId
            });

            // Update closing with HUD doc
            await base44.entities.Closing.update(closingId, {
                hudDocumentId: doc.id
            });

            setHudDoc(doc);
            setUploading(false);

            // Auto-trigger extraction
            await handleExtraction(doc.id);
        } catch (err) {
            setError(err.message);
            setUploading(false);
        }
    };

    const handleExtraction = async (docId) => {
        try {
            setExtracting(true);
            setError(null);

            const result = await base44.functions.invoke('runHudAndJvExtraction', {
                closingId
            });

            setExtracting(false);
            onComplete(result.data);
        } catch (err) {
            setError(err.message);
            setExtracting(false);
        }
    };

    return (
        <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
            <CardHeader>
                <CardTitle style={{ color: '#31C16B' }}>Upload Final HUD / Settlement Statement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                    <FileText className="w-4 h-4" style={{ color: '#31C16B' }} />
                    <AlertDescription style={{ color: '#ADE6C4' }}>
                        <strong>Required:</strong> Upload HUD-1 or Settlement Statement for this account.
                        AI will extract required fields for compliance review.
                    </AlertDescription>
                </Alert>

                {!hudDoc && !uploading && !extracting && (
                    <div>
                        <Input
                            type="file"
                            accept=".pdf"
                            onChange={handleFileUpload}
                            className="cursor-pointer"
                            style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                        />
                    </div>
                )}

                {uploading && (
                    <div className="flex items-center gap-3 p-4 rounded" style={{ backgroundColor: '#021D12' }}>
                        <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#31C16B' }} />
                        <span style={{ color: '#9AA5A0' }}>Uploading HUD document...</span>
                    </div>
                )}

                {extracting && (
                    <div className="flex items-center gap-3 p-4 rounded" style={{ backgroundColor: '#021D12' }}>
                        <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#31C16B' }} />
                        <span style={{ color: '#9AA5A0' }}>Extracting fields with AI... This may take 10-15 seconds.</span>
                    </div>
                )}

                {hudDoc && !extracting && (
                    <div className="flex items-center gap-3 p-4 rounded" style={{ backgroundColor: '#021D12' }}>
                        <CheckCircle className="w-5 h-5" style={{ color: '#31C16B' }} />
                        <span style={{ color: '#31C16B' }}>HUD uploaded and extracted successfully</span>
                    </div>
                )}

                {error && (
                    <Alert style={{ backgroundColor: '#FF000020', borderColor: '#FF0000' }}>
                        <AlertDescription style={{ color: '#FF0000' }}>{error}</AlertDescription>
                    </Alert>
                )}
            </CardContent>
        </Card>
    );
}