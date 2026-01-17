import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, AlertCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';

export default function AdminComplianceOverride({ closingId, accountId, onSuccess }) {
    const [overrideReason, setOverrideReason] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [open, setOpen] = useState(false);

    const handleOverride = async () => {
        if (!overrideReason.trim()) {
            alert('Reason is required');
            return;
        }

        setSubmitting(true);
        try {
            await base44.functions.invoke('adminOverrideCompliance', {
                closingId,
                reason: overrideReason
            });

            setOpen(false);
            if (onSuccess) onSuccess();
        } catch (error) {
            alert('Error: ' + error.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    style={{ borderColor: '#FFA50040', color: '#FFA500' }}
                    className="gap-2"
                >
                    <Shield className="w-4 h-4" />
                    Admin Override Compliance
                </Button>
            </DialogTrigger>
            <DialogContent style={{ backgroundColor: '#021D12', borderColor: '#31C16B40' }}>
                <DialogHeader>
                    <DialogTitle style={{ color: '#31C16B' }}>
                        Override Compliance Gate
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                    <Alert style={{ backgroundColor: '#FFA50020', borderColor: '#FFA500' }}>
                        <AlertCircle className="w-4 h-4" style={{ color: '#FFA500' }} />
                        <AlertDescription style={{ color: '#FFA500' }}>
                            <strong>Admin Action:</strong> This will activate the account despite compliance failure. An immutable audit log will be created.
                        </AlertDescription>
                    </Alert>

                    <div>
                        <label className="text-sm mb-2 block" style={{ color: '#9AA5A0' }}>
                            Override Reason (required):
                        </label>
                        <Textarea
                            value={overrideReason}
                            onChange={(e) => setOverrideReason(e.target.value)}
                            placeholder="Explain why compliance is being overridden..."
                            rows={4}
                            style={{ backgroundColor: '#031F14', borderColor: '#31C16B40', color: '#ADE6C4' }}
                        />
                    </div>

                    <div className="flex justify-end gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setOpen(false)}
                            style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleOverride}
                            disabled={!overrideReason.trim() || submitting}
                            style={{ backgroundColor: '#FFA500', color: '#021D12' }}
                        >
                            {submitting ? 'Overriding...' : 'Confirm Override'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}