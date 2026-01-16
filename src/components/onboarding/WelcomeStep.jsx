import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Shield, Zap, Lock, TrendingUp } from 'lucide-react';

export default function WelcomeStep({ onComplete }) {
    const features = [
        {
            icon: Shield,
            title: 'FDIC-Insured Security',
            description: 'Your funds are held by federally insured partner banks with full passthrough insurance protection.'
        },
        {
            icon: Zap,
            title: 'Instant Access',
            description: 'Move capital between projects instantly with our digital clearing infrastructure.'
        },
        {
            icon: Lock,
            title: 'No Commingling',
            description: 'Each clearing account is isolated. Your capital stays separate and secure.'
        },
        {
            icon: TrendingUp,
            title: 'Revenue Share Earning',
            description: 'Choose earning programs that align with your business model and maximize returns.'
        }
    ];

    return (
        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
            <CardHeader>
                <CardTitle style={{ color: '#31C16B' }}>
                    The Digital Clearing Platform for Private Lenders
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <p style={{ color: '#ADE6C4' }}>
                    PHOCIS Tech© is NOT a bank—we're a fintech escrow alternative built specifically for 
                    direct and private money lenders. We revolutionize post-close capital management with 
                    institutional-grade security and zero operational disruption.
                </p>

                <div className="grid md:grid-cols-2 gap-4">
                    {features.map((feature, idx) => {
                        const Icon = feature.icon;
                        return (
                            <div 
                                key={idx}
                                className="p-4 rounded-lg"
                                style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40', borderWidth: 1 }}
                            >
                                <div className="flex items-start gap-3">
                                    <div 
                                        className="p-2 rounded"
                                        style={{ backgroundColor: '#31C16B40' }}
                                    >
                                        <Icon className="w-5 h-5" style={{ color: '#31C16B' }} />
                                    </div>
                                    <div>
                                        <h4 className="font-semibold mb-1" style={{ color: '#31C16B' }}>
                                            {feature.title}
                                        </h4>
                                        <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                            {feature.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div 
                    className="p-4 rounded-lg"
                    style={{ backgroundColor: '#31C16B10', borderColor: '#31C16B40', borderWidth: 1 }}
                >
                    <p className="text-sm" style={{ color: '#9AA5A0' }}>
                        <span className="font-semibold" style={{ color: '#31C16B' }}>What to expect:</span>
                        {' '}You'll create your Master Account, choose your earning program, upload compliance 
                        documents, and complete disclosures. The entire process takes about 5-10 minutes.
                    </p>
                </div>

                <div className="flex justify-end pt-4">
                    <Button 
                        onClick={() => onComplete()}
                        style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                        size="lg"
                    >
                        Get Started
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}