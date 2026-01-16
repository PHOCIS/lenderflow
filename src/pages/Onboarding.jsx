import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Circle } from 'lucide-react';
import WelcomeStep from '../components/onboarding/WelcomeStep';
import MasterAccountStep from '../components/onboarding/MasterAccountStep';
import EarningSetupStep from '../components/onboarding/EarningSetupStep';
import ComplianceStep from '../components/onboarding/ComplianceStep';
import CompleteStep from '../components/onboarding/CompleteStep';

export default function OnboardingPage() {
    const [user, setUser] = useState(null);
    const [currentStep, setCurrentStep] = useState(1);
    const queryClient = useQueryClient();

    useEffect(() => {
        base44.auth.me().then(setUser);
    }, []);

    const { data: customer } = useQuery({
        queryKey: ['customer', user?.email],
        queryFn: async () => {
            const customers = await base44.entities.PassportCustomer.filter({ email: user.email });
            return customers[0];
        },
        enabled: !!user
    });

    const { data: progress, isLoading } = useQuery({
        queryKey: ['onboarding-progress', customer?.externalId],
        queryFn: async () => {
            const existing = await base44.entities.OnboardingProgress.filter({ 
                customerId: customer.externalId 
            });
            if (existing[0]) return existing[0];
            
            const newProgress = await base44.entities.OnboardingProgress.create({
                customerId: customer.externalId,
                currentStep: 1,
                completedSteps: []
            });
            return newProgress;
        },
        enabled: !!customer
    });

    const updateProgressMutation = useMutation({
        mutationFn: (updates) => base44.entities.OnboardingProgress.update(progress.id, updates),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['onboarding-progress'] });
        }
    });

    useEffect(() => {
        if (progress) {
            setCurrentStep(progress.currentStep);
        }
    }, [progress]);

    const steps = [
        { number: 1, label: 'Welcome', component: WelcomeStep },
        { number: 2, label: 'Master Account', component: MasterAccountStep },
        { number: 3, label: 'Enable Earning', component: EarningSetupStep },
        { number: 4, label: 'Compliance Docs', component: ComplianceStep },
        { number: 5, label: 'Complete', component: CompleteStep }
    ];

    const handleStepComplete = async (stepNumber, updates = {}) => {
        const completedSteps = [...(progress.completedSteps || []), stepNumber];
        const nextStep = stepNumber + 1;
        
        await updateProgressMutation.mutateAsync({
            completedSteps,
            currentStep: nextStep <= 5 ? nextStep : 5,
            ...updates
        });

        // Send automated message
        await base44.functions.invoke('sendOnboardingMessage', {
            customerId: customer.externalId,
            step: stepNumber
        });

        if (nextStep <= 5) {
            setCurrentStep(nextStep);
        }
    };

    const forceCompleteMutation = useMutation({
        mutationFn: (reason) => base44.functions.invoke('markOnboardingComplete', {
            customerId: customer.externalId,
            reason
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['onboarding-progress'] });
            queryClient.invalidateQueries({ queryKey: ['onboarding-check'] });
        }
    });

    if (isLoading || !progress || !customer) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#021D12' }}>
                <div style={{ color: '#9AA5A0' }}>Loading onboarding...</div>
            </div>
        );
    }

    const CurrentStepComponent = steps[currentStep - 1]?.component;

    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-4xl mx-auto">
                <div className="mb-8 text-center">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696a938614cdc2b3a3c170fa/ee54325dd_6862d0ace719f93f92a4076e.png" 
                        alt="PHOCIS" 
                        className="h-16 w-auto mx-auto mb-4"
                    />
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>
                        Welcome to PHOCIS
                    </h1>
                    <p style={{ color: '#9AA5A0' }}>
                        Let's get your clearing platform set up in just a few steps
                    </p>
                    {user?.role === 'admin' && (
                        <Button
                            onClick={() => {
                                const reason = prompt('Reason for force complete:');
                                if (reason) forceCompleteMutation.mutate(reason);
                            }}
                            variant="outline"
                            size="sm"
                            className="mt-4"
                            style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                        >
                            Admin: Force Complete
                        </Button>
                    )}
                </div>

                {/* Progress Stepper */}
                <Card className="mb-8" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            {steps.map((step, idx) => {
                                const isCompleted = progress.completedSteps?.includes(step.number);
                                const isCurrent = currentStep === step.number;
                                
                                return (
                                    <React.Fragment key={step.number}>
                                        <div className="flex flex-col items-center">
                                            <div 
                                                className="w-10 h-10 rounded-full flex items-center justify-center mb-2"
                                                style={{
                                                    backgroundColor: isCompleted ? '#31C16B' : isCurrent ? '#31C16B40' : '#021D12',
                                                    borderWidth: 2,
                                                    borderStyle: 'solid',
                                                    borderColor: isCompleted || isCurrent ? '#31C16B' : '#31C16B40'
                                                }}
                                            >
                                                {isCompleted ? (
                                                    <CheckCircle2 className="w-5 h-5" style={{ color: '#021D12' }} />
                                                ) : (
                                                    <span className="font-semibold" style={{ 
                                                        color: isCurrent ? '#31C16B' : '#9AA5A0' 
                                                    }}>
                                                        {step.number}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-xs text-center" style={{ 
                                                color: isCompleted || isCurrent ? '#31C16B' : '#9AA5A0' 
                                            }}>
                                                {step.label}
                                            </span>
                                        </div>
                                        {idx < steps.length - 1 && (
                                            <div 
                                                className="flex-1 h-0.5 mx-2"
                                                style={{ 
                                                    backgroundColor: isCompleted ? '#31C16B' : '#31C16B40' 
                                                }}
                                            />
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Current Step Content */}
                {CurrentStepComponent && (
                    <CurrentStepComponent
                        onComplete={(updates) => handleStepComplete(currentStep, updates)}
                        customer={customer}
                        progress={progress}
                    />
                )}
            </div>
        </div>
    );
}