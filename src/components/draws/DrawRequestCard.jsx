import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CheckCircle, XCircle, DollarSign, Clock, Send } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function DrawRequestCard({ draw, projects = [], onUpdateStatus, onExecutePayment, hasDrawApproverAccess }) {
    const [showApproval, setShowApproval] = useState(false);
    const [approvalData, setApprovalData] = useState({
        approvedAmount: draw.requestedAmount,
        approvalReason: ''
    });

    const project = projects.find(p => p.id === draw.projectId);

    const statusConfig = {
        SUBMITTED: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50', icon: Clock },
        UNDER_REVIEW: { color: 'bg-blue-500/20 text-blue-400 border-blue-500/50', icon: Clock },
        APPROVED: { color: 'bg-green-500/20 text-green-400 border-green-500/50', icon: CheckCircle },
        PAID: { color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50', icon: CheckCircle },
        PENDING_SETTLEMENT: { color: 'bg-orange-500/20 text-orange-400 border-orange-500/50', icon: Clock },
        FAILED: { color: 'bg-red-500/20 text-red-400 border-red-500/50', icon: XCircle },
        RETURNED: { color: 'bg-red-500/20 text-red-400 border-red-500/50', icon: XCircle },
        REJECTED: { color: 'bg-gray-500/20 text-gray-400 border-gray-500/50', icon: XCircle }
    };

    const config = statusConfig[draw.status] || statusConfig.SUBMITTED;
    const StatusIcon = config.icon;

    const handleApprove = async () => {
        const user = await base44.auth.me();
        onUpdateStatus({
            id: draw.id,
            status: 'APPROVED',
            approvedBy: user.email,
            approvedAmount: parseFloat(approvalData.approvedAmount),
            approvalReason: approvalData.approvalReason
        });
        setShowApproval(false);
    };

    const handleReject = async () => {
        const user = await base44.auth.me();
        onUpdateStatus({
            id: draw.id,
            status: 'REJECTED',
            approvedBy: user.email,
            approvalReason: approvalData.approvalReason
        });
        setShowApproval(false);
    };

    return (
        <Card className="bg-slate-800/50 border-slate-700 hover:border-emerald-500/30 transition-all">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-white text-xl">{draw.drawNumber}</CardTitle>
                        {project && (
                            <p className="text-sm text-slate-400 mt-1">{project.projectName}</p>
                        )}
                    </div>
                    <Badge variant="outline" className={config.color}>
                        <StatusIcon className="w-4 h-4 mr-1" />
                        {draw.status.replace(/_/g, ' ')}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                        <p className="text-xs text-slate-400">Requested</p>
                        <p className="text-lg font-bold text-white">
                            ${draw.requestedAmount?.toLocaleString()}
                        </p>
                    </div>
                    {draw.approvedAmount && (
                        <div>
                            <p className="text-xs text-slate-400">Approved</p>
                            <p className="text-lg font-bold text-emerald-400">
                                ${draw.approvedAmount?.toLocaleString()}
                            </p>
                        </div>
                    )}
                    <div>
                        <p className="text-xs text-slate-400">Method</p>
                        <p className="text-sm font-medium text-white">
                            {draw.paymentMethod || 'ACH'}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-slate-400">Submitted</p>
                        <p className="text-sm text-slate-300">
                            {new Date(draw.submittedDate || draw.created_date).toLocaleDateString()}
                        </p>
                    </div>
                </div>

                {draw.notes && (
                    <div className="pt-3 border-t border-slate-700">
                        <p className="text-xs text-slate-400 mb-1">Notes</p>
                        <p className="text-sm text-slate-300">{draw.notes}</p>
                    </div>
                )}

                {/* Admin actions */}
                {(draw.status === 'SUBMITTED' || draw.status === 'UNDER_REVIEW') && hasDrawApproverAccess ? (
                    <div className="pt-4 border-t border-slate-700">
                        {!showApproval ? (
                            <div className="flex gap-3">
                                <Button 
                                    onClick={() => setShowApproval(true)}
                                    className="bg-green-600 hover:bg-green-700 flex-1"
                                >
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Review
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div>
                                    <Label className="text-slate-300 text-xs">Approved Amount</Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={approvalData.approvedAmount}
                                        onChange={(e) => setApprovalData({...approvalData, approvedAmount: e.target.value})}
                                        className="bg-slate-700/50 border-slate-600 text-white"
                                    />
                                </div>
                                <div>
                                    <Label className="text-slate-300 text-xs">Reason</Label>
                                    <Textarea
                                        value={approvalData.approvalReason}
                                        onChange={(e) => setApprovalData({...approvalData, approvalReason: e.target.value})}
                                        className="bg-slate-700/50 border-slate-600 text-white"
                                        rows={2}
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <Button 
                                        onClick={handleApprove}
                                        className="bg-green-600 hover:bg-green-700 flex-1"
                                    >
                                        Approve
                                    </Button>
                                    <Button 
                                        onClick={handleReject}
                                        variant="outline"
                                        className="border-red-500 text-red-400 hover:bg-red-500/10 flex-1"
                                    >
                                        Reject
                                    </Button>
                                    <Button 
                                        onClick={() => setShowApproval(false)}
                                        variant="ghost"
                                        className="text-slate-400"
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : null}

                {/* Pending approval notice for non-approvers */}
                {(draw.status === 'SUBMITTED' || draw.status === 'UNDER_REVIEW') && !hasDrawApproverAccess && (
                    <div className="pt-4 border-t border-slate-700">
                        <div className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded">
                            <p className="text-sm text-yellow-400">
                                Awaiting review by authorized approver
                            </p>
                        </div>
                    </div>
                )}

                {/* Execute payment for approved draws */}
                {draw.status === 'APPROVED' && hasDrawApproverAccess && (
                    <div className="pt-4 border-t border-slate-700">
                        {draw.paymentMethod === 'WIRE' ? (
                            <Button 
                                onClick={() => {
                                    const confirm = window.confirm(
                                        `Confirm Wire Transfer:\n\nAmount: $${draw.approvedAmount?.toLocaleString()}\n\nThis action cannot be undone.`
                                    );
                                    if (confirm) {
                                        onExecutePayment({ 
                                            drawRequestId: draw.id, 
                                            paymentMethod: draw.paymentMethod 
                                        });
                                    }
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 w-full"
                            >
                                <Send className="w-4 h-4 mr-2" />
                                Execute Wire Transfer (Dual Confirm)
                            </Button>
                        ) : (
                            <Button 
                                onClick={() => onExecutePayment({ 
                                    drawRequestId: draw.id, 
                                    paymentMethod: draw.paymentMethod 
                                })}
                                className="bg-emerald-600 hover:bg-emerald-700 w-full"
                            >
                                <Send className="w-4 h-4 mr-2" />
                                Execute Payment ({draw.paymentMethod})
                            </Button>
                        )}
                    </div>
                )}

                {/* Payment confirmation */}
                {(draw.status === 'PAID' || draw.status === 'PENDING_SETTLEMENT') && draw.paidDate && (
                    <div className="pt-3 border-t border-slate-700">
                        <div className="flex items-center gap-2 text-sm">
                            <CheckCircle className="w-4 h-4 text-emerald-400" />
                            <span className="text-slate-300">
                                {draw.status === 'PAID' ? 'Paid' : 'Payment Pending Settlement'} on {new Date(draw.paidDate).toLocaleDateString()}
                            </span>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}