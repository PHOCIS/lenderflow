import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        const { to, subject, html, text } = await req.json();

        if (!to || !subject || (!html && !text)) {
            return Response.json({ error: 'Missing required fields: to, subject, and (html or text)' }, { status: 400 });
        }

        const apiKey = Deno.env.get('MAILERLITE_API_KEY');

        if (!apiKey) {
            return Response.json({ error: 'MailerLite API key not configured' }, { status: 500 });
        }

        const emailData = {
            to: [{ email: to }],
            from: {
                email: 'notifications@phocistech.com',
                name: 'PHOCIS Tech'
            },
            subject: subject,
            html: html || text,
            text: text || html
        };

        const response = await fetch('https://connect.mailerlite.com/api/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(emailData)
        });

        if (!response.ok) {
            const error = await response.text();
            console.error('MailerLite error:', error);
            return Response.json({ error: 'Failed to send email', details: error }, { status: 500 });
        }

        const result = await response.json();

        return Response.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Email send error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});