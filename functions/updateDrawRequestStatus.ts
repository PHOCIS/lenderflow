import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const hasDrawApproverAccess = user.role === 'admin' || user.customRoles?.includes('Draw Approver');
        
        if (!hasDrawApproverAccess) {
            return Response.json({ error: 'Draw Approver role required' }, { status: 403 });
        }

        const { drawRequestId, status, approvalReason, approvedAmount } = await req.json();

        // Get the draw request
        const drawRequest = await base44.asServiceRole.entities.DrawRequest.get(drawRequestId);
        
        if (!drawRequest) {
            return Response.json({ error: 'Draw request not found' }, { status: 404 });
        }

        // Get account to find customer
        const account = await base44.asServiceRole.entities.PassportAccount.get(drawRequest.passportAccountId);
        
        // Update draw request
        const updates = {
            status,
            reviewedBy: user.email,
            reviewedDate: new Date().toISOString()
        };

        if (status === 'APPROVED') {
            updates.approvedBy = user.email;
            updates.approvedDate = new Date().toISOString();
            updates.approvedAmount = approvedAmount || drawRequest.requestedAmount;
            updates.approvalReason = approvalReason;
        } else if (status === 'REJECTED') {
            updates.approvalReason = approvalReason;
        }

        await base44.asServiceRole.entities.DrawRequest.update(drawRequestId, updates);

        // Create notification for lender
        const notificationTitle = status === 'APPROVED' 
            ? `Draw Request #${drawRequest.drawNumber} Approved`
            : status === 'REJECTED'
            ? `Draw Request #${drawRequest.drawNumber} Rejected`
            : `Draw Request #${drawRequest.drawNumber} Under Review`;

        const notificationBody = status === 'APPROVED'
            ? `Your draw request for $${(approvedAmount || drawRequest.requestedAmount).toLocaleString()} has been approved.`
            : status === 'REJECTED'
            ? `Your draw request has been rejected. Reason: ${approvalReason || 'Not specified'}`
            : `Your draw request is now under review by our team.`;

        await base44.asServiceRole.entities.Notification.create({
            customerId: account.customerExternalId,
            type: 'DRAW_STATUS',
            entityRef: drawRequestId,
            title: notificationTitle,
            body: notificationBody
        });

        // Create message thread if approved or rejected
        if (status === 'APPROVED' || status === 'REJECTED') {
            const messageBody = status === 'APPROVED'
                ? `Your draw request #${drawRequest.drawNumber} for $${(approvedAmount || drawRequest.requestedAmount).toLocaleString()} has been approved.\n\nApproved by: ${user.full_name || user.email}\nApproval notes: ${approvalReason || 'None provided'}\n\nThe payment will be processed shortly.`
                : `Your draw request #${drawRequest.drawNumber} has been rejected.\n\nReviewed by: ${user.full_name || user.email}\nReason: ${approvalReason || 'Not specified'}\n\nPlease contact us if you have questions or would like to submit a revised request.`;

            const thread = await base44.asServiceRole.entities.MessageThread.create({
                customerId: account.customerExternalId,
                accountId: account.id,
                subject: notificationTitle,
                status: 'OPEN',
                lastMessageAt: new Date().toISOString()
            });

            const message = await base44.asServiceRole.entities.Message.create({
                threadId: thread.id,
                senderType: 'PHOCIS_ADMIN',
                senderUserId: user.email,
                body: messageBody,
                attachments: []
            });

            await base44.asServiceRole.entities.MessageReceipt.create({
                messageId: message.id,
                customerId: account.customerExternalId,
                deliveredAt: new Date().toISOString(),
                readAt: null
            });
        }

        // Create audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: status === 'APPROVED' ? 'DRAW_APPROVED' : status === 'REJECTED' ? 'DRAW_REJECTED' : 'DRAW_REVIEWED',
            entityType: 'DrawRequest',
            entityId: drawRequestId,
            userId: user.id,
            userEmail: user.email,
            action: `DRAW_STATUS_UPDATE_${status}`,
            beforeState: { status: drawRequest.status },
            afterState: { status, approvedAmount, approvalReason },
            reason: approvalReason,
            metadata: {
                reviewerEmail: user.email,
                timestamp: new Date().toISOString()
            }
        });

        return Response.json({ 
            success: true, 
            message: `Draw request ${status.toLowerCase()}`,
            drawRequestId 
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});