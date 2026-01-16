import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { X } from 'lucide-react';

export default function ProjectForm({ onSubmit, onCancel }) {
    const [formData, setFormData] = useState({
        projectName: '',
        totalBudget: '',
        lenderName: '',
        borrowerName: '',
        propertyAddress: '',
        status: 'ACTIVE'
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit({
            ...formData,
            totalBudget: parseFloat(formData.totalBudget),
            availableBalance: parseFloat(formData.totalBudget),
            budgetUsed: 0
        });
    };

    return (
        <Card className="bg-slate-800/50 border-slate-700 mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-white">New Project</CardTitle>
                <Button variant="ghost" size="icon" onClick={onCancel}>
                    <X className="h-5 w-5 text-slate-400" />
                </Button>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <Label className="text-slate-300">Project Name *</Label>
                            <Input
                                required
                                value={formData.projectName}
                                onChange={(e) => setFormData({...formData, projectName: e.target.value})}
                                className="bg-slate-700/50 border-slate-600 text-white"
                                placeholder="Oakwood Estates Renovation"
                            />
                        </div>
                        <div>
                            <Label className="text-slate-300">Total Budget *</Label>
                            <Input
                                required
                                type="number"
                                step="0.01"
                                value={formData.totalBudget}
                                onChange={(e) => setFormData({...formData, totalBudget: e.target.value})}
                                className="bg-slate-700/50 border-slate-600 text-white"
                                placeholder="500000"
                            />
                        </div>
                        <div>
                            <Label className="text-slate-300">Lender Name</Label>
                            <Input
                                value={formData.lenderName}
                                onChange={(e) => setFormData({...formData, lenderName: e.target.value})}
                                className="bg-slate-700/50 border-slate-600 text-white"
                            />
                        </div>
                        <div>
                            <Label className="text-slate-300">Borrower Name</Label>
                            <Input
                                value={formData.borrowerName}
                                onChange={(e) => setFormData({...formData, borrowerName: e.target.value})}
                                className="bg-slate-700/50 border-slate-600 text-white"
                            />
                        </div>
                    </div>
                    <div>
                        <Label className="text-slate-300">Property Address</Label>
                        <Textarea
                            value={formData.propertyAddress}
                            onChange={(e) => setFormData({...formData, propertyAddress: e.target.value})}
                            className="bg-slate-700/50 border-slate-600 text-white"
                            rows={2}
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-4">
                        <Button type="button" variant="outline" onClick={onCancel} className="border-slate-600 text-slate-300">
                            Cancel
                        </Button>
                        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                            Create Project
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}