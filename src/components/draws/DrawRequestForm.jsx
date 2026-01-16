import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X } from 'lucide-react';

export default function DrawRequestForm({ projects, onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        projectId: '',
        drawNumber: '',
        requestedAmount: '',
        paymentMethod: 'ACH',
        notes: '',
        status: 'SUBMITTED'
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit({
            ...formData,
            requestedAmount: parseFloat(formData.requestedAmount),
            submittedDate: new Date().toISOString()
        });
    };

    return (
        <Card className="bg-slate-800/50 border-slate-700 mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-white">New Draw Request</CardTitle>
                <Button variant="ghost" size="icon" onClick={onCancel}>
                    <X className="h-5 w-5 text-slate-400" />
                </Button>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label className="text-slate-300">Project *</Label>
                            <Select
                                required
                                value={formData.projectId}
                                onValueChange={(value) => setFormData({...formData, projectId: value})}
                            >
                                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                                    <SelectValue placeholder="Select project" />
                                </SelectTrigger>
                                <SelectContent>
                                    {projects.map(project => (
                                        <SelectItem key={project.id} value={project.id}>
                                            {project.projectName}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label className="text-slate-300">Draw Number *</Label>
                            <Input
                                required
                                value={formData.drawNumber}
                                onChange={(e) => setFormData({...formData, drawNumber: e.target.value})}
                                className="bg-slate-700/50 border-slate-600 text-white"
                                placeholder="Draw #103"
                            />
                        </div>
                        <div>
                            <Label className="text-slate-300">Requested Amount *</Label>
                            <Input
                                required
                                type="number"
                                step="0.01"
                                value={formData.requestedAmount}
                                onChange={(e) => setFormData({...formData, requestedAmount: e.target.value})}
                                className="bg-slate-700/50 border-slate-600 text-white"
                                placeholder="50000.00"
                            />
                        </div>
                        <div>
                            <Label className="text-slate-300">Payment Method</Label>
                            <Select
                                value={formData.paymentMethod}
                                onValueChange={(value) => setFormData({...formData, paymentMethod: value})}
                            >
                                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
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
                        <Label className="text-slate-300">Notes</Label>
                        <Textarea
                            value={formData.notes}
                            onChange={(e) => setFormData({...formData, notes: e.target.value})}
                            className="bg-slate-700/50 border-slate-600 text-white"
                            rows={3}
                            placeholder="Additional details..."
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={onCancel} className="border-slate-600 text-slate-300">
                            Cancel
                        </Button>
                        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                            Submit Draw Request
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}