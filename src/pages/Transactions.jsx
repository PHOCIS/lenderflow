import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowUpRight, ArrowDownLeft, ArrowRightLeft, CheckCircle, Clock, XCircle } from 'lucide-react';

export default function Transactions() {
    const { data: transactions, isLoading } = useQuery({
        queryKey: ['transactions'],
        queryFn: () => base44.entities.Transaction.list('-created_date', 100),
        initialData: []
    });

    const typeConfig = {
        ACH_COLLECT: { icon: ArrowDownLeft, color: 'text-green-500', label: 'ACH In' },
        ACH_SEND: { icon: ArrowUpRight, color: 'text-red-500', label: 'ACH Out' },
        WIRE_SEND: { icon: ArrowUpRight, color: 'text-orange-500', label: 'Wire Out' },
        BOOK_TRANSFER: { icon: ArrowRightLeft, color: 'text-blue-500', label: 'Transfer' }
    };

    const statusConfig = {
        INITIATED: { icon: Clock, color: 'bg-slate-500/20 text-slate-400' },
        PENDING: { icon: Clock, color: 'bg-yellow-500/20 text-yellow-400' },
        PROCESSING: { icon: Clock, color: 'bg-blue-500/20 text-blue-400' },
        COMPLETED: { icon: CheckCircle, color: 'bg-green-500/20 text-green-400' },
        SETTLED: { icon: CheckCircle, color: 'bg-emerald-500/20 text-emerald-400' },
        FAILED: { icon: XCircle, color: 'bg-red-500/20 text-red-400' },
        RETURNED: { icon: XCircle, color: 'bg-orange-500/20 text-orange-400' }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-white mb-2">Transaction Ledger</h1>
                    <p className="text-slate-400">Complete audit trail of all money movements</p>
                </div>

                <Card className="bg-slate-800/50 border-slate-700">
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-slate-700 hover:bg-transparent">
                                    <TableHead className="text-slate-300">Type</TableHead>
                                    <TableHead className="text-slate-300">Amount</TableHead>
                                    <TableHead className="text-slate-300">Status</TableHead>
                                    <TableHead className="text-slate-300">Date</TableHead>
                                    <TableHead className="text-slate-300">Transaction ID</TableHead>
                                    <TableHead className="text-slate-300">Initiated By</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    Array(10).fill(0).map((_, i) => (
                                        <TableRow key={i} className="border-slate-700">
                                            <TableCell><div className="h-4 w-20 bg-slate-700 rounded animate-pulse" /></TableCell>
                                            <TableCell><div className="h-4 w-24 bg-slate-700 rounded animate-pulse" /></TableCell>
                                            <TableCell><div className="h-6 w-24 bg-slate-700 rounded animate-pulse" /></TableCell>
                                            <TableCell><div className="h-4 w-32 bg-slate-700 rounded animate-pulse" /></TableCell>
                                            <TableCell><div className="h-4 w-40 bg-slate-700 rounded animate-pulse" /></TableCell>
                                            <TableCell><div className="h-4 w-32 bg-slate-700 rounded animate-pulse" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    transactions.map(txn => {
                                        const typeInfo = typeConfig[txn.type] || typeConfig.ACH_SEND;
                                        const TypeIcon = typeInfo.icon;
                                        const statusInfo = statusConfig[txn.status] || statusConfig.PENDING;
                                        const StatusIcon = statusInfo.icon;

                                        return (
                                            <TableRow key={txn.id} className="border-slate-700 hover:bg-slate-700/30">
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <TypeIcon className={`w-4 h-4 ${typeInfo.color}`} />
                                                        <span className="text-slate-300 font-medium">{typeInfo.label}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-white font-semibold">
                                                    ${txn.amount?.toLocaleString()}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={statusInfo.color}>
                                                        <StatusIcon className="w-3 h-3 mr-1" />
                                                        {txn.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-slate-300">
                                                    {new Date(txn.created_date).toLocaleString()}
                                                </TableCell>
                                                <TableCell className="text-slate-400 text-xs font-mono">
                                                    {txn.externalId || txn.passportTransactionId}
                                                </TableCell>
                                                <TableCell className="text-slate-400 text-sm">
                                                    {txn.initiatedBy || 'System'}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </Card>

                {!isLoading && transactions.length === 0 && (
                    <div className="text-center py-16">
                        <p className="text-slate-400 text-lg">No transactions yet</p>
                    </div>
                )}
            </div>
        </div>
    );
}