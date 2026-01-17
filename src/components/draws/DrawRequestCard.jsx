import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, Clock, DollarSign, AlertCircle, FileText } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function DrawRequestCard({ drawRequest, onUpdateStatus, onExecutePayment }) {
    const [showApproval, setShowApproval] = useState(false);
    const [approvalReason, setApprovalReason] = useState('');
    const [approvedAmount, setApprovedAmount] = useState(drawRequest.requestedAmount);
    const [user, setUser] = useState(null);
    const [aiReviewing, setAiReviewing] = useState(false);
    const [acknowledging, setAcknowledging] = useState(false);

    useEffect(() => {
        base44.auth.me().then(setUser);
    }, []);

    useEffect(() => {
        // Auto-trigger AI review if not yet run and status is SUBMITTED
        if (drawRequest.status === 'SUBMITTED' && drawRequest.aiReviewStatus === 'NOT_RUN') {
            triggerAiReview();
        }
    }, [drawRequest.id]);

    const triggerAiReview = async () => {
        setAiReviewing(true);
        try {
            await base44.functions.invoke('reviewDrawDocuments', {
                drawRequestId: drawRequest.id
            });
        } catch (error) {
            console.error('AI review failed:', error);
        } finally {
            setAiReviewing(false);
        }
    };

    const handleAcknowledgeReview = async () => {
        setAcknowledging(true);
        try {
            await base44.entities.DrawRequest.update(drawRequest.id, {
                adminAcknowledgedReview: true,
                adminAcknowledgedBy: user.email,
                adminAcknowledgedAt: new Date().toISOString()
            });

            await base44.entities.AuditLog.create({
                eventType: 'DRAW_REVIEWED',
                entityType: 'DrawRequest',
                entityId: drawRequest.id,
                userId: user.id,
                userEmail: user.email,
                action: 'ADMIN_ACKNOWLEDGED_AI_REVIEW',
                metadata: {
                    aiReviewStatus: drawRequest.aiReviewStatus,
                    flagCount: drawRequest.aiFlags?.length || 0
                }
            });

            window.location.reload();
        } catch (error) {
            alert('Error acknowledging review: ' + error.message);
        } finally {
            setAcknowledging(false);
        }
    };

    const statusConfig = {
        SUBMITTED: { color: 'bg-blue-100 text-blue-800', icon: Clock, label: 'Submitted' },
        UNDER_REVIEW: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'Under Review' },
        APPROVED: { color: 'bg-green-100 text-green-800', icon: CheckCircle2, label: 'Approved' },
        PAID: { color: 'bg-green-100 text-green-800', icon: CheckCircle2, label: 'Paid' },
        REJECTED: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Rejected' },
        FAILED: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Failed' }
    };

    const { color, icon: Icon, label } = statusConfig[drawRequest.status] || statusConfig.SUBMITTED;

    const hasDrawApprovalAccess = user?.customRoles?.includes('Draw Approver') || user?.role === 'admin';

    const handleApprove = () => {
        onUpdateStatus({
            id: drawRequest.id,
            status: 'APPROVED',
            approvedAmount,
            reason: approvalReason
        });
        setShowApproval(false);
    };

    const handleReject = () => {
        const reason = prompt('Rejection reason:');
        if (reason) {
            onUpdateStatus({
                id: drawRequest.id,
                status: 'REJECTED',
                reason
            });
        }
    };

    const handleExecute = () => {
        const amount = drawRequest.approvedAmount || drawRequest.requestedAmount;
        
        // Wire dual-confirm
        if (drawRequest.paymentMethod === 'WIRE') {
            const confirmAmount = prompt(`WIRE CONFIRMATION REQUIRED\n\nPlease re-enter the exact amount to confirm:\n\nAmount: $${amount}`);
            if (!confirmAmount || parseFloat(confirmAmount) !== amount) {
                alert('Amount confirmation failed. Wire transfer cancelled.');
                return;
            }
            
            const confirmLast4 = prompt(`Wire confirmation step 2:\n\nPlease enter the last 4 digits of the destination account to proceed.`);
            if (!confirmLast4 || confirmLast4.length !== 4) {
                alert('Destination account confirmation failed. Wire transfer cancelled.');
                return;
            }
        }
        
        if (confirm(`Execute payment of $${amount}?`)) {
            onExecutePayment(drawRequest.id);
        }
    };

    // Block approval if AI review failed
    const canApprove = drawRequest.aiReviewStatus === 'PASS' || 
                       (drawRequest.aiReviewStatus === 'NEEDS_REVIEW' && drawRequest.adminAcknowledgedReview);
    const isBlocked = drawRequest.aiReviewStatus === 'FAIL';

    return (
        <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle style={{ color: '#31C16B' }}>
                            {drawRequest.drawNumber || `Draw #${drawRequest.id.substring(0, 8)}`}
                        </CardTitle>
                        <div className="flex gap-2 mt-2">
                            <Badge className={color}>
                                <Icon className="w-3 h-3 mr-1" />
                                {label}
                            </Badge>
                            {drawRequest.paymentMethod && (
                                <Badge variant="outline" style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}>
                                    {drawRequest.paymentMethod}
                                </Badge>
                            )}
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-sm" style={{ color: '#9AA5A0' }}>Requested</p>
                        <p className="text-2xl font-bold" style={{ color: '#31C16B' }}>
                            ${drawRequest.requestedAmount.toLocaleString()}
                        </p>
                        {drawRequest.approvedAmount && drawRequest.approvedAmount !== drawRequest.requestedAmount && (
                            <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                Approved: ${drawRequest.approvedAmount.toLocaleString()}
                            </p>
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {drawRequest.notes && (
                    <div>
                        <p className="text-sm font-medium mb-1" style={{ color: '#9AA5A0' }}>Notes:</p>
                        <p style={{ color: '#ADE6C4' }}>{drawRequest.notes}</p>
                    </div>
                )}

                {/* AI Review Status */}
                {aiReviewing && (
                    <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                        <Clock className="w-4 h-4 animate-spin" style={{ color: '#31C16B' }} />
                        <AlertDescription style={{ color: '#ADE6C4' }}>
                            AI reviewing supporting documents...
                        </AlertDescription>
                    </Alert>
                )}

                {drawRequest.aiReviewStatus === 'FAIL' && (
                    <Alert style={{ backgroundColor: '#FF000020', borderColor: '#FF0000' }}>
                        <XCircle className="w-4 h-4" style={{ color: '#FF0000' }} />
                        <AlertDescription>
                            <p className="font-bold" style={{ color: '#FF0000' }}>AI Review: FAILED</p>
                            <p className="text-sm mt-1" style={{ color: '#FF0000' }}>Approval blocked. Admin review required.</p>
                            {drawRequest.aiFlags && drawRequest.aiFlags.length > 0 && (
                                <ul className="mt-2 space-y-1 text-sm">
                                    {drawRequest.aiFlags.map((flag, idx) => (
                                        <li key={idx} style={{ color: '#FF0000' }}>• {flag}</li>
                                    ))}
                                </ul>
                            )}
                        </AlertDescription>
                    </Alert>
                )}

                {drawRequest.aiReviewStatus === 'NEEDS_REVIEW' && !drawRequest.adminAcknowledgedReview && (
                    <Alert style={{ backgroundColor: '#FFA50020', borderColor: '#FFA500' }}>
                        <AlertCircle className="w-4 h-4" style={{ color: '#FFA500' }} />
                        <AlertDescription>
                            <p className="font-bold" style={{ color: '#FFA500' }}>AI Review: NEEDS MANUAL REVIEW</p>
                            {drawRequest.aiFlags && drawRequest.aiFlags.length > 0 && (
                                <ul className="mt-2 space-y-1 text-sm">
                                    {drawRequest.aiFlags.map((flag, idx) => (
                                        <li key={idx} style={{ color: '#FFA500' }}>• {flag}</li>
                                    ))}
                                </ul>
                            )}
                            {hasDrawApprovalAccess && (
                                <Button
                                    onClick={handleAcknowledgeReview}
                                    disabled={acknowledging}
                                    size="sm"
                                    className="mt-3"
                                    style={{ backgroundColor: '#FFA500', color: '#021D12' }}
                                >
                                    {acknowledging ? 'Acknowledging...' : 'Admin: Acknowledge Flags & Proceed'}
                                </Button>
                            )}
                        </AlertDescription>
                    </Alert>
                )}

                {drawRequest.aiReviewStatus === 'PASS' && (
                    <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B' }}>
                        <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                        <AlertDescription style={{ color: '#31C16B' }}>
                            AI Review: PASSED - No issues detected
                        </AlertDescription>
                    </Alert>
                )}

                {drawRequest.status === 'SUBMITTED' && hasDrawApprovalAccess && (
                    <div className="space-y-3">
                        {isBlocked ? (
                            <Alert style={{ backgroundColor: '#FF000020', borderColor: '#FF0000' }}>
                                <XCircle className="w-4 h-4" style={{ color: '#FF0000' }} />
                                <AlertDescription style={{ color: '#FF0000' }}>
                                    Approval blocked by AI review failure. Requires manual investigation.
                                </AlertDescription>
                            </Alert>
                        ) : !canApprove ? (
                            <Alert style={{ backgroundColor: '#FFA50020', borderColor: '#FFA500' }}>
                                <AlertCircle className="w-4 h-4" style={{ color: '#FFA500' }} />
                                <AlertDescription style={{ color: '#FFA500' }}>
                                    AI flagged issues. Admin must acknowledge before approval.
                                </AlertDescription>
                            </Alert>
                        ) : (
                            <>
                                {showApproval ? (
                                    <div className="space-y-3 p-4 rounded" style={{ backgroundColor: '#021D12' }}>
                                        <div>
                                            <label className="text-sm" style={{ color: '#9AA5A0' }}>Approved Amount</label>
                                            <input
                                                type="number"
                                                value={approvedAmount}
                                                onChange={(e) => setApprovedAmount(Number(e.target.value))}
                                                className="w-full p-2 rounded mt-1"
                                                style={{ backgroundColor: '#031F14', borderColor: '#31C16B40', color: '#ADE6C4', borderWidth: 1 }}
                                            />
                                        </div>
                                        <Textarea
                                            placeholder="Approval notes (optional)"
                                            value={approvalReason}
                                            onChange={(e) => setApprovalReason(e.target.value)}
                                            style={{ backgroundColor: '#031F14', borderColor: '#31C16B40', color: '#ADE6C4' }}
                                        />
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={handleApprove}
                                                style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                            >
                                                Confirm Approval
                                            </Button>
                                            <Button
                                                onClick={() => setShowApproval(false)}
                                                variant="outline"
                                                style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}
                                            >
                                                Cancel
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex gap-2">
                                        <Button
                                            onClick={() => setShowApproval(true)}
                                            style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                                        >
                                            Approve Draw
                                        </Button>
                                        <Button
                                            onClick={handleReject}
                                            variant="outline"
                                            style={{ borderColor: '#FF000040', color: '#FF6B6B' }}
                                        >
                                            Reject
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {drawRequest.status === 'SUBMITTED' && !hasDrawApprovalAccess && (
                    <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B40' }}>
                        <Clock className="w-4 h-4" style={{ color: '#31C16B' }} />
                        <AlertDescription style={{ color: '#ADE6C4' }}>
                            Pending approval from authorized personnel
                        </AlertDescription>
                    </Alert>
                )}

                {drawRequest.status === 'APPROVED' && (
                    <div className="space-y-3">
                        <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B' }}>
                            <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                            <AlertDescription style={{ color: '#31C16B' }}>
                                Approved {drawRequest.approvedDate && `on ${new Date(drawRequest.approvedDate).toLocaleDateString()}`}
                            </AlertDescription>
                        </Alert>
                        <Button
                            onClick={handleExecute}
                            style={{ backgroundColor: '#31C16B', color: '#021D12' }}
                        >
                            <DollarSign className="w-4 h-4 mr-2" />
                            Execute Payment
                        </Button>
                    </div>
                )}

                {drawRequest.status === 'PAID' && (
                    <Alert style={{ backgroundColor: '#31C16B20', borderColor: '#31C16B' }}>
                        <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                        <AlertDescription style={{ color: '#31C16B' }}>
                            Paid {drawRequest.paidDate && `on ${new Date(drawRequest.paidDate).toLocaleDateString()}`}
                        </AlertDescription>
                    </Alert>
                )}

                {drawRequest.approvalReason && (
                    <div className="p-3 rounded" style={{ backgroundColor: '#021D12' }}>
                        <p className="text-sm font-medium" style={{ color: '#9AA5A0' }}>Approval Notes:</p>
                        <p style={{ color: '#ADE6C4' }}>{drawRequest.approvalReason}</p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}