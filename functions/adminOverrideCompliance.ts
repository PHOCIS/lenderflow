import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // ADMIN ONLY
        if (user.role !== 'admin') {
            return Response.json({ error: 'Admin access required' }, { status: 403 });
        }

        const { closingId, overrideReason } = await req.json();

        if (!overrideReason || overrideReason.trim().length < 10) {
            return Response.json({ 
                error: 'Override reason required (minimum 10 characters)' 
            }, { status: 400 });
        }

        // Get closing
        const closing = await base44.asServiceRole.entities.Closing.get(closingId);
        if (!closing) {
            return Response.json({ error: 'Closing not found' }, { status: 404 });
        }

        // Override compliance
        await base44.asServiceRole.entities.Closing.update(closingId, {
            complianceStatus: 'OVERRIDDEN',
            overrideReason,
            overriddenBy: user.email,
            overriddenAt: new Date().toISOString()
        });

        // Update account to allow activation
        await base44.asServiceRole.entities.PassportAccount.update(closing.accountId, {
            complianceGatingPassed: true,
            status: 'ACTIVE'
        });

        // Create audit log (CRITICAL - 7 year retention)
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'ACCOUNT_CREATED',
            entityType: 'Closing',
            entityId: closingId,
            userId: user.id,
            userEmail: user.email,
            action: 'COMPLIANCE_OVERRIDDEN',
            reason: overrideReason,
            beforeState: { complianceStatus: closing.complianceStatus },
            afterState: { complianceStatus: 'OVERRIDDEN' },
            metadata: {
                accountId: closing.accountId,
                overriddenBy: user.email,
                timestamp: new Date().toISOString()
            }
        });

        return Response.json({
            success: true,
            message: 'Compliance override applied. Account activated.',
            closingId,
            accountId: closing.accountId
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});