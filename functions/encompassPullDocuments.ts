import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { loanGuid, documentTypes } = await req.json();

        if (!loanGuid) {
            return Response.json({ error: 'loanGuid required' }, { status: 400 });
        }

        // Default to HUD, 1003, 1008 if not specified
        const types = documentTypes || ['HUD-1', '1003', '1008'];

        // Get auth token
        const authResult = await base44.functions.invoke('encompassAuth', {});
        const { accessToken, instanceId, apiHost } = authResult.data;

        // Get list of attachments for loan
        const attachmentsResponse = await fetch(
            `${apiHost}/encompass/v3/loans/${loanGuid}/attachments`,
            {
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (!attachmentsResponse.ok) {
            const error = await attachmentsResponse.text();
            return Response.json({ 
                error: 'Failed to fetch attachments',
                details: error
            }, { status: 500 });
        }

        const attachments = await attachmentsResponse.json();

        // Filter for requested document types
        const relevantDocs = attachments.filter(att => 
            types.some(type => 
                att.title?.toLowerCase().includes(type.toLowerCase()) ||
                att.documentType?.toLowerCase().includes(type.toLowerCase())
            )
        );

        // Download each document
        const documents = [];
        for (const doc of relevantDocs) {
            const docResponse = await fetch(
                `${apiHost}/encompass/v3/loans/${loanGuid}/attachments/${doc.attachmentId}`,
                {
                    headers: {
                        'Authorization': `Bearer ${accessToken}`
                    }
                }
            );

            if (docResponse.ok) {
                const docBlob = await docResponse.blob();
                const buffer = await docBlob.arrayBuffer();
                const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));

                // Upload to PHOCIS storage
                const uploadResult = await base44.integrations.Core.UploadFile({
                    file: buffer
                });

                documents.push({
                    type: doc.documentType || 'Unknown',
                    title: doc.title,
                    fileUrl: uploadResult.file_url,
                    attachmentId: doc.attachmentId,
                    dateAdded: doc.dateAdded
                });
            }
        }

        return Response.json({
            success: true,
            documents,
            totalFound: relevantDocs.length
        });

    } catch (error) {
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});