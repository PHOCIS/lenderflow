import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        const payload = await req.json();
        const { drawRequestId, paymentMethod = 'ACH' } = payload;

        // Get draw request
        const draw = await base44.asServiceRole.entities.DrawRequest.get(drawRequestId);
        
        if (!draw) {
            return Response.json({ error: 'Draw request not found' }, { status: 404 });
        }

        if (draw.status !== 'APPROVED') {
            return Response.json({ error: 'Draw must be APPROVED before payment' }, { status: 400 });
        }

        // Get project and account
        const project = await base44.asServiceRole.entities.Project.get(draw.projectId);
        if (!project) {
            return Response.json({ error: 'Project not found' }, { status: 404 });
        }

        // Initiate payment based on method
        let paymentResult;
        
        if (paymentMethod === 'ACH') {
            paymentResult = await base44.asServiceRole.functions.invoke('initiateACHSend', {
                externalId: `draw-${drawRequestId}-${Date.now()}`,
                passportAccountExternalId: project.passportAccountId,
                externalBankAccountId: draw.recipientAccountId,
                amount: draw.approvedAmount,
                description: `Draw ${draw.drawNumber} - ${project.projectName}`,
                drawRequestId
            });
        } else if (paymentMethod === 'WIRE') {
            paymentResult = await base44.asServiceRole.functions.invoke('initiateWire', {
                externalId: `draw-${drawRequestId}-${Date.now()}`,
                passportAccountExternalId: project.passportAccountId,
                externalBankAccountId: draw.recipientAccountId,
                amount: draw.approvedAmount,
                description: `Draw ${draw.drawNumber} - ${project.projectName}`,
                drawRequestId
            });
        }

        // Audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'PAYMENT_INITIATED',
            entityType: 'DrawRequest',
            entityId: drawRequestId,
            userId: user.id,
            userEmail: user.email,
            action: `Payment initiated via ${paymentMethod}`,
            beforeState: { status: draw.status },
            afterState: { status: 'PENDING_SETTLEMENT' },
            metadata: {
                paymentMethod,
                amount: draw.approvedAmount,
                paymentResult: paymentResult.data
            }
        });

        return Response.json({
            success: true,
            draw,
            paymentResult: paymentResult.data
        });

    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});