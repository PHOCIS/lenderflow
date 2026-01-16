import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

const STEP_MESSAGES = {
    1: {
        subject: 'Welcome to PHOCIS - Getting Started',
        body: `Welcome to PHOCIS Tech©!

You've completed the introduction. Next, we'll create your Master Account—the central clearing account where all monthly earnings will be deposited.

Your Master Account will:
• Serve as the primary destination for all platform earnings
• Link to all future sub-accounts you create
• Maintain FDIC passthrough insurance protection
• Keep your capital isolated and secure

Ready when you are. Let's build your financial infrastructure.`
    },
    2: {
        subject: 'Master Account Created Successfully',
        body: `Your Master Account has been created!

This account will receive all monthly earnings credits and serve as the parent account for any additional clearing accounts you create.

Next step: Choose your earning program (Traditional, Standard, or Side Car) based on your business model and documentation preferences.

Need help deciding? Contact Jack at jack@phocistech.com or 877.679.6879.`
    },
    3: {
        subject: 'Earning Program Configured',
        body: `Your earning program has been set up.

You're almost done! The final step is uploading compliance documents and accepting platform disclosures. This ensures we meet all regulatory requirements and you understand how the platform works.

This should take just a few minutes.`
    },
    4: {
        subject: 'Compliance Documents Received',
        body: `All compliance requirements are complete!

Your documents have been received and will be reviewed. All materials are retained for 7 years per regulatory requirements.

You're ready to finalize your onboarding in the next step.`
    },
    complete: {
        subject: 'Account Activated - Welcome to PHOCIS',
        body: `Congratulations! Your PHOCIS account is now active.

Your master clearing account is ready to use. Here's what you can do now:

✓ Create additional sub-accounts for specific loans or projects
✓ Link external bank accounts to move funds
✓ Submit draw requests for capital disbursement
✓ Track monthly earnings in your Earnings tab
✓ View transaction history and statements

Your account number and routing details are available in your account dashboard.

Questions? We're here to help:
• Email: jack@phocistech.com
• Phone/Text: 877.679.6879

Welcome to the future of private lending capital management.

— The PHOCIS Team`
    }
};

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { customerId, step } = await req.json();
        const message = STEP_MESSAGES[step];

        if (!message) {
            return Response.json({ error: 'Invalid step' }, { status: 400 });
        }

        // Create message thread
        const thread = await base44.asServiceRole.entities.MessageThread.create({
            customerId,
            subject: message.subject,
            status: 'OPEN',
            lastMessageAt: new Date().toISOString()
        });

        // Create message
        const msg = await base44.asServiceRole.entities.Message.create({
            threadId: thread.id,
            senderType: 'PHOCIS_ADMIN',
            senderUserId: 'system@phocistech.com',
            body: message.body,
            attachments: []
        });

        // Create receipt
        await base44.asServiceRole.entities.MessageReceipt.create({
            messageId: msg.id,
            customerId,
            deliveredAt: new Date().toISOString(),
            readAt: null
        });

        // Create notification
        await base44.asServiceRole.entities.Notification.create({
            customerId,
            type: 'NEW_MESSAGE',
            entityRef: msg.id,
            title: message.subject,
            body: message.body.substring(0, 100) + '...'
        });

        return Response.json({ success: true, threadId: thread.id });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});