import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const CLIENT_ID = Deno.env.get("ENCOMPASS_CLIENT_ID");
        const CLIENT_SECRET = Deno.env.get("ENCOMPASS_CLIENT_SECRET");
        const INSTANCE_ID = Deno.env.get("ENCOMPASS_INSTANCE_ID");
        const API_HOST = Deno.env.get("ENCOMPASS_API_HOST");

        if (!CLIENT_ID || !CLIENT_SECRET || !INSTANCE_ID || !API_HOST) {
            return Response.json({ 
                error: 'Encompass credentials not configured' 
            }, { status: 500 });
        }

        // Get OAuth token
        const tokenResponse = await fetch(`${API_HOST}/oauth2/v1/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${btoa(`${CLIENT_ID}:${CLIENT_SECRET}`)}`
            },
            body: new URLSearchParams({
                grant_type: 'client_credentials',
                scope: 'lp'
            })
        });

        if (!tokenResponse.ok) {
            const error = await tokenResponse.text();
            return Response.json({ 
                error: 'Failed to authenticate with Encompass',
                details: error
            }, { status: 500 });
        }

        const tokenData = await tokenResponse.json();

        return Response.json({
            accessToken: tokenData.access_token,
            expiresIn: tokenData.expires_in,
            instanceId: INSTANCE_ID,
            apiHost: API_HOST
        });

    } catch (error) {
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});