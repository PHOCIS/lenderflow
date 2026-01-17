import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, AlertCircle, Edit2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function RequiredFieldsConfirmation({ closing, onComplete }) {
    const [confirmed, setConfirmed] = useState(false);
    const [editing, setEditing] = useState({});
    const [editedValues, setEditedValues] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const requiredFields = [
        { key: 'propertyAddress', label: 'Property Address' },
        { key: 'borrowerName', label: 'Borrower Name' },
        { key: 'lenderName', label: 'Lender Name' },
        { key: 'loanAmount', label: 'Loan Amount' },
        { key: 'settlementDate', label: 'Settlement Date' },
        { key: 'contractSalesPrice', label: 'Contract Sales Price' }
    ];

    const hudFields = closing.extractedHudFields || {};

    const handleConfirm = async () => {
        if (!confirmed) return;

        try {
            setSubmitting(true);

            // Get current user
            const user = await base44.auth.me();

            // If any manual edits, update the closing with edited values
            if (Object.keys(editedValues).length > 0) {
                const updatedFields = { ...hudFields };
                Object.keys(editedValues).forEach(key => {
                    updatedFields[key] = {
                        ...updatedFields[key],
                        value: editedValues[key],
                        confidence: 1.0, // Manual edit = 100% confidence
                        source: {
                            ...updatedFields[key]?.source,
                            manualOverride: true,
                            overrideBy: user.email,
                            overrideAt: new Date().toISOString()
                        }
                    };
                });

                await base44.entities.Closing.update(closing.id, {
                    extractedHudFields: updatedFields
                });
            }

            // Mark as confirmed
            await base44.entities.Closing.update(closing.id, {
                requiredFieldsConfirmed: true,
                requiredFieldsConfirmedAt: new Date().toISOString(),
                confirmedBy: user.email
            });

            // Create audit log
            await base44.entities.AuditLog.create({
                eventType: 'WEBHOOK_RECEIVED',
                entityType: 'Closing',
                entityId: closing.id,
                userId: user.id,
                userEmail: user.email,
                action: 'REQUIRED_FIELDS_CONFIRMED',
                metadata: {
                    manualEdits: editedValues,
                    timestamp: new Date().toISOString()
                }
            });

            onComplete();
        } catch (err) {
            alert('Error confirming fields: ' + err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Card style={{ backgroundColor: '#031F14', borderColor: '#31C16B40' }}>
            <CardHeader>
                <CardTitle style={{ color: '#31C16B' }}>Confirm Required Fields</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert style={{ backgroundColor: '#FFA50020', borderColor: '#FFA500' }}>
                    <AlertCircle className="w-4 h-4" style={{ color: '#FFA500' }} />
                    <AlertDescription style={{ color: '#FFA500' }}>
                        <strong>Gate:</strong> Review extracted values. Edit if needed. Confirm before proceeding.
                    </AlertDescription>
                </Alert>

                <div className="space-y-3">
                    {requiredFields.map(({ key, label }) => {
                        const field = hudFields[key];
                        const isEditing = editing[key];
                        const currentValue = editedValues[key] ?? field?.value ?? 'N/A';
                        const confidence = field?.confidence ?? 0;

                        return (
                            <div key={key} className="p-3 rounded" style={{ backgroundColor: '#021D12' }}>
                                <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <Label style={{ color: '#31C16B' }}>{label}</Label>
                                            <Badge style={{
                                                backgroundColor: confidence > 0.8 ? '#31C16B20' : '#FFA50020',
                                                color: confidence > 0.8 ? '#31C16B' : '#FFA500'
                                            }}>
                                                {(confidence * 100).toFixed(0)}%
                                            </Badge>
                                        </div>
                                        {!isEditing ? (
                                            <div style={{ color: '#FFFFFF' }}>{currentValue}</div>
                                        ) : (
                                            <Input
                                                value={editedValues[key] ?? field?.value ?? ''}
                                                onChange={(e) => setEditedValues({ ...editedValues, [key]: e.target.value })}
                                                style={{ backgroundColor: '#031F14', borderColor: '#31C16B', color: '#FFFFFF' }}
                                            />
                                        )}
                                        {field?.source && !isEditing && (
                                            <div className="text-xs mt-1" style={{ color: '#9AA5A0' }}>
                                                Source: Page {field.source.page}, {field.source.line}
                                            </div>
                                        )}
                                    </div>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setEditing({ ...editing, [key]: !isEditing })}
                                        style={{ color: '#31C16B' }}
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="flex items-start gap-3 p-4 rounded" style={{ backgroundColor: '#021D12' }}>
                    <Checkbox
                        checked={confirmed}
                        onCheckedChange={setConfirmed}
                        id="confirm-fields"
                        style={{ borderColor: '#31C16B' }}
                    />
                    <label
                        htmlFor="confirm-fields"
                        className="text-sm cursor-pointer"
                        style={{ color: '#9AA5A0' }}
                    >
                        I confirm these extracted values are correct. Manual edits will be captured in the audit trail.
                    </label>
                </div>

                <Button
                    onClick={handleConfirm}
                    disabled={!confirmed || submitting}
                    className="w-full"
                    style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                >
                    {submitting ? 'Confirming...' : 'Confirm and Continue'}
                    <CheckCircle className="w-4 h-4 ml-2" />
                </Button>
            </CardContent>
        </Card>
    );
}