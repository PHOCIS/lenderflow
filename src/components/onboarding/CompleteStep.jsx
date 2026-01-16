import React from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function CompleteStep({ progress, customer }) {
    const navigate = useNavigate();

    const completeMutation = useMutation({
        mutationFn: async () => {
            await base44.entities.OnboardingProgress.update(progress.id, {
                onboardingComplete: true,
                completedAt: new Date().toISOString()
            });

            // Send completion message
            await base44.functions.invoke('sendOnboardingMessage', {
                customerId: customer.externalId,
                step: 'complete'
            });
        }
    });

    const handleFinish = async () => {
        await completeMutation.mutateAsync();
        navigate(createPageUrl('Dashboard'));
    };

    return (
        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
            <CardHeader>
                <div className="flex items-center justify-center mb-4">
                    <div 
                        className="w-20 h-20 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: '#31C16B20' }}
                    >
                        <CheckCircle2 className="w-12 h-12" style={{ color: '#31C16B' }} />
                    </div>
                </div>
                <CardTitle className="text-center text-2xl" style={{ color: '#31C16B' }}>
                    Welcome to PHOCIS!
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <p className="text-center" style={{ color: '#ADE6C4' }}>
                    Your account is set up and ready to use. You can now start managing your capital 
                    with institutional-grade security and zero operational disruption.
                </p>

                <div 
                    className="p-4 rounded-lg space-y-3"
                    style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B40', borderWidth: 1 }}
                >
                    <h4 className="font-semibold" style={{ color: '#31C16B' }}>What's Next:</h4>
                    <ul className="space-y-2 text-sm" style={{ color: '#9AA5A0' }}>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                            <span>Check your Messages inbox for your account number and routing details</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                            <span>Create additional sub-accounts for specific loans or projects</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                            <span>Link external bank accounts to move funds in and out</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                            <span>Submit draw requests when you need to disburse capital</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                            <span>Track monthly earnings in your account's Earnings tab</span>
                        </li>
                    </ul>
                </div>

                <div 
                    className="p-4 rounded-lg text-center"
                    style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40', borderWidth: 1 }}
                >
                    <p className="text-sm mb-2" style={{ color: '#ADE6C4' }}>
                        <strong>Need Help?</strong>
                    </p>
                    <p className="text-xs" style={{ color: '#9AA5A0' }}>
                        Contact Jack at{' '}
                        <a href="mailto:jack@phocistech.com" style={{ color: '#31C16B' }}>
                            jack@phocistech.com
                        </a>
                        {' '}or call{' '}
                        <a href="tel:8776796879" style={{ color: '#31C16B' }}>
                            877.679.6879
                        </a>
                    </p>
                </div>

                <div className="flex justify-center pt-4">
                    <Button 
                        onClick={handleFinish}
                        disabled={completeMutation.isPending}
                        style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                        size="lg"
                    >
                        Go to Dashboard
                        <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}