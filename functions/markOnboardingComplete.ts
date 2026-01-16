import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Admin access required' }, { status: 403 });
        }

        const { customerId, reason } = await req.json();

        // Find onboarding progress
        const progress = await base44.asServiceRole.entities.OnboardingProgress.filter({ 
            customerId 
        });

        if (!progress[0]) {
            return Response.json({ error: 'Onboarding progress not found' }, { status: 404 });
        }

        // Mark complete
        await base44.asServiceRole.entities.OnboardingProgress.update(progress[0].id, {
            onboardingComplete: true,
            completedAt: new Date().toISOString(),
            currentStep: 5,
            completedSteps: [1, 2, 3, 4, 5]
        });

        // Create audit log
        await base44.asServiceRole.entities.AuditLog.create({
            eventType: 'ACCOUNT_CREATED',
            entityType: 'OnboardingProgress',
            entityId: progress[0].id,
            userId: user.id,
            userEmail: user.email,
            action: 'ONBOARDING_FORCE_COMPLETE',
            beforeState: progress[0],
            afterState: { onboardingComplete: true },
            reason: reason || 'Admin override',
            metadata: {
                adminEmail: user.email,
                timestamp: new Date().toISOString()
            }
        });

        return Response.json({ 
            success: true, 
            message: 'Onboarding marked complete',
            progressId: progress[0].id
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});