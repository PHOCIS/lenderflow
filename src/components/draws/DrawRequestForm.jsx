import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X } from 'lucide-react';

export default function DrawRequestForm({ account, onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        drawNumber: '',
        requestedAmount: '',
        paymentMethod: 'ACH',
        notes: ''
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        
        // Validate available balance
        const requestedAmount = parseFloat(formData.requestedAmount);
        if (requestedAmount > (account?.availableBalance || 0)) {
            alert('Insufficient available balance for this draw request.');
            return;
        }
        
        onSubmit({
            passportAccountId: account.id,
            drawNumber: formData.drawNumber,
            requestedAmount,
            paymentMethod: formData.paymentMethod,
            notes: formData.notes,
            status: 'SUBMITTED',
            submittedDate: new Date().toISOString()
        });
    };

    return (
        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }} className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle style={{ color: '#31C16B' }}>New Draw Request</CardTitle>
                <Button variant="ghost" size="icon" onClick={onCancel}>
                    <X className="h-5 w-5" style={{ color: '#9AA5A0' }} />
                </Button>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="p-3 rounded" style={{ backgroundColor: '#31C16B20' }}>
                        <p className="text-sm font-medium" style={{ color: '#31C16B' }}>
                            Source Account (Locked): {account?.nickname || account?.loanNumber || account?.accountNumber}
                        </p>
                        <p className="text-xs mt-1" style={{ color: '#ADE6C4' }}>
                            Available Balance: ${(account?.availableBalance || 0).toLocaleString()}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label style={{ color: '#ADE6C4' }}>Draw Number *</Label>
                            <Input
                                required
                                value={formData.drawNumber}
                                onChange={(e) => setFormData({...formData, drawNumber: e.target.value})}
                                style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                placeholder="Draw #103"
                            />
                        </div>
                        <div>
                            <Label style={{ color: '#ADE6C4' }}>Requested Amount *</Label>
                            <Input
                                required
                                type="number"
                                step="0.01"
                                value={formData.requestedAmount}
                                onChange={(e) => setFormData({...formData, requestedAmount: e.target.value})}
                                style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                placeholder="50000.00"
                            />
                        </div>
                        <div>
                            <Label style={{ color: '#ADE6C4' }}>Payment Method</Label>
                            <Select
                                value={formData.paymentMethod}
                                onValueChange={(value) => setFormData({...formData, paymentMethod: value})}
                            >
                                <SelectTrigger style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ACH">ACH Transfer</SelectItem>
                                    <SelectItem value="WIRE">Wire Transfer</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div>
                        <Label style={{ color: '#ADE6C4' }}>Notes</Label>
                        <Textarea
                            value={formData.notes}
                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                            style={{ backgroundColor: '#021D12', borderColor: '#31C16B40', color: '#ADE6C4' }}
                            rows={3}
                            placeholder="Additional details..."
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={onCancel} style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}>
                            Cancel
                        </Button>
                        <Button type="submit" style={{ backgroundColor: '#31C16B', color: '#021D12' }}>
                            Submit Draw Request
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}