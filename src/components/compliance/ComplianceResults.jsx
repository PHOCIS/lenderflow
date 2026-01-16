import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export default function ComplianceResults({ complianceResult, findings }) {
    const getStatusColor = (outcome) => {
        return outcome === 'PASS' ? '#31C16B' : outcome === 'FAIL' ? '#FF0000' : '#FFA500';
    };

    const getStatusIcon = (outcome) => {
        return outcome === 'PASS' ? CheckCircle : outcome === 'FAIL' ? XCircle : AlertCircle;
    };

    const StatusIcon = getStatusIcon(complianceResult.status);

    return (
        <div className="space-y-6">
            {/* Banner */}
            <Alert style={{
                backgroundColor: `${getStatusColor(complianceResult.status)}20`,
                borderColor: getStatusColor(complianceResult.status)
            }}>
                <StatusIcon className="w-6 h-6" style={{ color: getStatusColor(complianceResult.status) }} />
                <AlertDescription style={{ color: getStatusColor(complianceResult.status) }}>
                    <strong className="text-lg">{complianceResult.status}</strong>
                    <p className="mt-1">{complianceResult.rationaleSummary}</p>
                </AlertDescription>
            </Alert>

            {/* 4 Tiles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {findings.map((finding) => {
                    const TileIcon = getStatusIcon(finding.outcome);
                    return (
                        <Card key={finding.id} style={{
                            backgroundColor: '#031F14',
                            borderColor: getStatusColor(finding.outcome),
                            borderWidth: '2px'
                        }}>
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-lg" style={{ color: '#FFFFFF' }}>
                                        {finding.tileName.replace(/_/g, ' ')}
                                    </CardTitle>
                                    <Badge style={{
                                        backgroundColor: `${getStatusColor(finding.outcome)}20`,
                                        color: getStatusColor(finding.outcome)
                                    }}>
                                        <TileIcon className="w-3 h-3 mr-1" />
                                        {finding.outcome}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm mb-3" style={{ color: '#9AA5A0' }}>
                                    {finding.reason}
                                </p>
                                {finding.evidence && Object.keys(finding.evidence).length > 0 && (
                                    <div className="p-2 rounded text-xs" style={{
                                        backgroundColor: '#021D12',
                                        color: '#9AA5A0'
                                    }}>
                                        <strong>Evidence:</strong>
                                        <div className="mt-1 space-y-1">
                                            {Object.entries(finding.evidence).map(([key, value]) => (
                                                <div key={key}>
                                                    <span style={{ color: '#31C16B' }}>{key}:</span> {JSON.stringify(value)}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}