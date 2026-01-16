import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TrendingUp, Loader2 } from 'lucide-react';

export default function EarningSetupStep({ onComplete, customer }) {
    const [selectedProgram, setSelectedProgram] = useState('TRADITIONAL');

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

    const updateAccountMutation = useMutation({
        mutationFn: async (program) => {
            const earnEnabled = program !== 'TRADITIONAL';
            const clientEarnRate = program === 'SIDE_CAR' ? 3.0 : program === 'STANDARD' ? 1.0 : 0;
            const netYieldRate = 3.0 - clientEarnRate;

            await base44.entities.PassportAccount.update(masterAccount.id, {
                earnProgram: program,
                earnEnabled,
                clientEarnRate,
                netYieldRate,
                rateVersion: 'v1.0'
            });
        }
    });

    const programs = [
        {
            id: 'TRADITIONAL',
            name: 'Traditional (0% Earn)',
            rate: '0%',
            description: 'No earning enabled. Use PHOCIS purely for capital clearing and operational efficiency.',
            requirements: 'No additional documentation required'
        },
        {
            id: 'STANDARD',
            name: 'Standard (1% Earn)',
            rate: '1%',
            description: 'Earn 1% interest credit monthly. Best for lenders who can provide HUD documentation and execute JV agreements.',
            requirements: 'Requires: Final HUD + JV Agreement'
        },
        {
            id: 'SIDE_CAR',
            name: 'Side Car (3% Earn)',
            rate: '3%',
            description: 'Maximum 3% interest credit. For lenders without HUD requirements who prefer simplified documentation.',
            requirements: 'No HUD required, streamlined docs'
        }
    ];

    const handleSubmit = async () => {
        await updateAccountMutation.mutateAsync(selectedProgram);
        onComplete({ earningSetupComplete: true });
    };

    return (
        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
            <CardHeader>
                <CardTitle style={{ color: '#31C16B' }}>Choose Your Earning Program</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                    <TrendingUp className="w-4 h-4" style={{ color: '#31C16B' }} />
                    <AlertDescription style={{ color: '#ADE6C4' }}>
                        <strong>PHOCIS Tech© Yield + Ownership Model:</strong> The bank pays yield at the 
                        program level to PHOCIS Tech. Your "earn rate" is a platform credit or revenue share 
                        from PHOCIS Tech, not direct interest from the bank. You can change programs later.
                    </AlertDescription>
                </Alert>

                <RadioGroup value={selectedProgram} onValueChange={setSelectedProgram}>
                    <div className="space-y-3">
                        {programs.map((program) => (
                            <div
                                key={program.id}
                                className="p-4 rounded-lg cursor-pointer transition-all"
                                style={{
                                    backgroundColor: selectedProgram === program.id ? '#31C16B20' : '#021D12',
                                    borderWidth: 2,
                                    borderStyle: 'solid',
                                    borderColor: selectedProgram === program.id ? '#31C16B' : '#31C16B40'
                                }}
                                onClick={() => setSelectedProgram(program.id)}
                            >
                                <div className="flex items-start gap-3">
                                    <RadioGroupItem value={program.id} id={program.id} />
                                    <div className="flex-1">
                                        <div className="flex items-center justify-between mb-2">
                                            <Label htmlFor={program.id} className="font-semibold cursor-pointer" style={{ color: '#31C16B' }}>
                                                {program.name}
                                            </Label>
                                            <span className="text-lg font-bold" style={{ color: '#31C16B' }}>
                                                {program.rate}
                                            </span>
                                        </div>
                                        <p className="text-sm mb-2" style={{ color: '#ADE6C4' }}>
                                            {program.description}
                                        </p>
                                        <p className="text-xs" style={{ color: '#9AA5A0' }}>
                                            {program.requirements}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </RadioGroup>

                <div className="flex justify-end pt-4">
                    <Button 
                        onClick={handleSubmit}
                        disabled={updateAccountMutation.isPending}
                        style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                        size="lg"
                    >
                        {updateAccountMutation.isPending ? (
                            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</>
                        ) : (
                            'Continue'
                        )}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}