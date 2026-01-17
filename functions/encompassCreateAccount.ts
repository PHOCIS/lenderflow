import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { loanGuid, accountDetails } = await req.json();

        if (!loanGuid) {
            return Response.json({ error: 'loanGuid required' }, { status: 400 });
        }

        // Step 1: Sync borrower data
        const syncResult = await base44.functions.invoke('encompassSyncBorrower', { loanGuid });
        const customer = syncResult.data.customer;

        // Step 2: Pull documents (HUD, 1003, 1008)
        const docsResult = await base44.functions.invoke('encompassPullDocuments', { 
            loanGuid,
            documentTypes: ['HUD-1', 'HUD', 'Settlement Statement', '1003', '1008']
        });
        const documents = docsResult.data.documents;

        // Step 3: Find HUD document
        const hudDoc = documents.find(d => 
            d.type?.toLowerCase().includes('hud') || 
            d.title?.toLowerCase().includes('hud') ||
            d.title?.toLowerCase().includes('settlement')
        );

        if (!hudDoc) {
            return Response.json({ 
                error: 'HUD document not found in Encompass loan',
                availableDocuments: documents.map(d => d.title)
            }, { status: 400 });
        }

        // Step 4: Create InboundDocument for HUD
        const inboundDoc = await base44.asServiceRole.entities.InboundDocument.create({
            type: 'HUD',
            fileUrl: hudDoc.fileUrl,
            uploadedBy: user.email,
            uploadedAt: new Date().toISOString(),
            extractionStatus: 'PENDING',
            metadata: {
                source: 'Encompass',
                loanGuid: loanGuid,
                originalTitle: hudDoc.title,
                attachmentId: hudDoc.attachmentId
            }
        });

        // Step 5: Create Closing record
        const closing = await base44.asServiceRole.entities.Closing.create({
            customerId: customer.externalId,
            state: 'CA', // Default, can be overridden
            hudDocumentId: inboundDoc.id,
            complianceStatus: 'NOT_RUN',
            metadata: {
                source: 'Encompass',
                loanGuid: loanGuid
            }
        });

        // Step 6: Create PassportAccount (subaccount)
        const accountData = {
            externalId: `ENP_ACC_${loanGuid}`,
            customerExternalId: customer.externalId,
            displayName: accountDetails?.displayName || 'Clearing Account',
            nickname: accountDetails?.nickname || customer.propertyAddress,
            loanNumber: customer.loanNumber,
            earnEnabled: accountDetails?.earnEnabled || false,
            earnProgram: accountDetails?.earnProgram || 'TRADITIONAL',
            status: 'PENDING',
            complianceGatingPassed: false,
            finalHudUrl: hudDoc.fileUrl,
            metadata: {
                source: 'Encompass',
                loanGuid: loanGuid,
                closingId: closing.id
            }
        };

        const account = await base44.asServiceRole.entities.PassportAccount.create(accountData);

        // Step 7: Update closing with accountId
        await base44.asServiceRole.entities.Closing.update(closing.id, {
            accountId: account.id
        });

        // Step 8: Run HUD extraction
        const extractionResult = await base44.functions.invoke('runHudAndJvExtraction', {
            closingId: closing.id,
            hudDocumentId: inboundDoc.id
        });

        return Response.json({
            success: true,
            customer,
            account,
            closing,
            hudDocument: inboundDoc,
            extraction: extractionResult.data,
            allDocuments: documents,
            message: 'Account created from Encompass loan. Complete field confirmation and compliance.'
        });

    } catch (error) {
        return Response.json({ 
            error: error.message 
        }, { status: 500 });
    }
});