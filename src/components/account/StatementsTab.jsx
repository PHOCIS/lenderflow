import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, Download } from 'lucide-react';

export default function StatementsTab({ accountId }) {
    const { data: statements, isLoading } = useQuery({
        queryKey: ['statements', accountId],
        queryFn: () => base44.entities.MonthlyStatement.filter({ 
            passportAccountId: accountId 
        }, '-endDate'),
        initialData: []
    });

    if (isLoading) {
        return <div style={{ color: '#9AA5A0' }}>Loading statements...</div>;
    }

    if (statements.length === 0) {
        return (
            <div className="text-center py-12" style={{ color: '#9AA5A0' }}>
                No statements available yet
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {statements.map((statement) => (
                <Card key={statement.id} style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                            <div className="flex items-start gap-3">
                                <div className="p-2 rounded" style={{ backgroundColor: '#31C16B20' }}>
                                    <FileText className="w-5 h-5" style={{ color: '#31C16B' }} />
                                </div>
                                <div>
                                    <h3 className="font-semibold" style={{ color: '#31C16B' }}>
                                        {statement.statementPeriod}
                                    </h3>
                                    <p className="text-sm" style={{ color: '#9AA5A0' }}>
                                        {statement.startDate} to {statement.endDate}
                                    </p>
                                </div>
                            </div>
                            <Badge style={{ 
                                backgroundColor: statement.status === 'READY' ? '#31C16B20' : '#9AA5A020',
                                color: statement.status === 'READY' ? '#31C16B' : '#9AA5A0'
                            }}>
                                {statement.status}
                            </Badge>
                        </div>

                        <div className="grid grid-cols-4 gap-4 mt-4 mb-4 text-sm">
                            <div>
                                <p style={{ color: '#9AA5A0' }}>Opening</p>
                                <p className="font-semibold" style={{ color: '#ADE6C4' }}>
                                    ${(statement.openingBalance || 0).toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p style={{ color: '#9AA5A0' }}>Closing</p>
                                <p className="font-semibold" style={{ color: '#ADE6C4' }}>
                                    ${(statement.closingBalance || 0).toLocaleString()}
                                </p>
                            </div>
                            <div>
                                <p style={{ color: '#9AA5A0' }}>Transactions</p>
                                <p className="font-semibold" style={{ color: '#ADE6C4' }}>
                                    {statement.transactionCount || 0}
                                </p>
                            </div>
                            <div>
                                <p style={{ color: '#9AA5A0' }}>Earnings</p>
                                <p className="font-semibold" style={{ color: '#31C16B' }}>
                                    ${(statement.earningsCredit || 0).toFixed(2)}
                                </p>
                            </div>
                        </div>

                        {statement.pdfUrl && statement.status === 'READY' && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="w-full"
                                style={{ borderColor: '#31C16B40', color: '#31C16B' }}
                                onClick={() => window.open(statement.pdfUrl, '_blank')}
                            >
                                <Download className="w-4 h-4 mr-2" />
                                Download PDF
                            </Button>
                        )}
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}