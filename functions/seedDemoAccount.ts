import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        if (!user || user.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        const { reset } = await req.json().catch(() => ({}));

        // Demo customer details (view-only, no login)
        const demoExternalId = 'DEMO_CUSTOMER_001';
        const demoEmail = 'demo-data@phocis-internal.com';

        // Clean up existing demo data if reset requested
        if (reset) {
            const existingCustomers = await base44.asServiceRole.entities.PassportCustomer.filter({ 
                externalId: demoExternalId 
            });
            
            for (const customer of existingCustomers) {
                const accounts = await base44.asServiceRole.entities.PassportAccount.filter({ 
                    customerExternalId: customer.externalId 
                });
                
                for (const account of accounts) {
                    await base44.asServiceRole.entities.PassportAccount.delete(account.id);
                }
                
                await base44.asServiceRole.entities.PassportCustomer.delete(customer.id);
            }
        }

        // Create demo customer
        const customer = await base44.asServiceRole.entities.PassportCustomer.create({
            externalId: demoExternalId,
            passportId: 'DEMO_PASSPORT_' + Date.now(),
            customerType: 'BUSINESS',
            legalName: 'Sunset Capital Partners LLC',
            firstName: 'Demo',
            lastName: 'User',
            email: demoEmail,
            phone: '877-679-6879',
            ein: '12-3456789',
            businessCategory: 'LLC',
            mailingAddress: {
                addressLine1: '123 Demo Street',
                city: 'Los Angeles',
                state: 'CA',
                zip: '90001'
            },
            status: 'ACTIVE',
            cipStatus: 'VERIFIED',
            ofacStatus: 'VERIFIED',
            loanNumber: 'DEMO-2024-001',
            propertyAddress: '456 Sunset Blvd, Los Angeles, CA 90028',
            loanAmount: 2500000,
            metadata: { isDemo: true }
        });

        // Create master account
        const masterAccount = await base44.asServiceRole.entities.PassportAccount.create({
            externalId: 'DEMO_MASTER_001',
            passportId: 'DEMO_ACCT_MASTER_' + Date.now(),
            customerPassportId: customer.passportId,
            customerExternalId: customer.externalId,
            accountNumber: '9876543210',
            routingNumber: '123456789',
            accountType: 'MONEY_MARKET',
            displayName: 'Clearing Account',
            isMasterAccount: true,
            earnEnabled: true,
            earnProgram: 'STANDARD',
            clientEarnRate: 1.0,
            phocisGrossYieldRate: 3.0,
            netYieldRate: 2.0,
            status: 'ACTIVE',
            balance: 125000,
            availableBalance: 125000,
            currency: 'USD',
            fdicInsured: true,
            complianceGatingPassed: true,
            phocisDisclosuresSigned: true,
            passportDisclosuresSigned: true,
            metadata: { isDemo: true }
        });

        // Create 2 sub-accounts with different earn programs
        const subAccount1 = await base44.asServiceRole.entities.PassportAccount.create({
            externalId: 'DEMO_SUB_001',
            passportId: 'DEMO_ACCT_SUB1_' + Date.now(),
            customerPassportId: customer.passportId,
            customerExternalId: customer.externalId,
            accountNumber: '9876543211',
            routingNumber: '123456789',
            accountType: 'MONEY_MARKET',
            displayName: 'Clearing Account',
            isMasterAccount: false,
            parentMasterAccountId: masterAccount.id,
            earnEnabled: true,
            earnProgram: 'STANDARD',
            clientEarnRate: 1.0,
            phocisGrossYieldRate: 3.0,
            netYieldRate: 2.0,
            status: 'ACTIVE',
            balance: 500000,
            availableBalance: 500000,
            loanNumber: 'DEMO-2024-001',
            nickname: '456 Sunset Blvd',
            complianceGatingPassed: true,
            phocisDisclosuresSigned: true,
            passportDisclosuresSigned: true,
            metadata: { isDemo: true }
        });

        const subAccount2 = await base44.asServiceRole.entities.PassportAccount.create({
            externalId: 'DEMO_SUB_002',
            passportId: 'DEMO_ACCT_SUB2_' + Date.now(),
            customerPassportId: customer.passportId,
            customerExternalId: customer.externalId,
            accountNumber: '9876543212',
            routingNumber: '123456789',
            accountType: 'MONEY_MARKET',
            displayName: 'Clearing Account',
            isMasterAccount: false,
            parentMasterAccountId: masterAccount.id,
            earnEnabled: true,
            earnProgram: 'SIDE_CAR',
            clientEarnRate: 3.0,
            phocisGrossYieldRate: 3.0,
            netYieldRate: 0.0,
            status: 'ACTIVE',
            balance: 750000,
            availableBalance: 750000,
            loanNumber: 'DEMO-2024-002',
            nickname: '789 Pacific Coast Hwy',
            complianceGatingPassed: true,
            phocisDisclosuresSigned: true,
            passportDisclosuresSigned: true,
            metadata: { isDemo: true }
        });

        // Create sample transactions
        const transactions = [];
        
        // Deposit transactions
        for (let i = 0; i < 3; i++) {
            const tx = await base44.asServiceRole.entities.Transaction.create({
                passportAccountId: subAccount1.id,
                passportTransactionId: 'DEMO_TX_' + Date.now() + '_' + i,
                type: 'ACH_CREDIT',
                amount: 100000 + (i * 50000),
                status: 'COMPLETED',
                description: `Demo Deposit #${i + 1}`,
                counterpartyName: 'Demo Bank',
                fees: 0,
                metadata: { isDemo: true }
            });
            transactions.push(tx);
        }

        // Create a couple draw requests
        const draw1 = await base44.asServiceRole.entities.DrawRequest.create({
            drawNumber: 'DEMO-DRAW-001',
            passportAccountId: subAccount1.id,
            requestedAmount: 50000,
            approvedAmount: 50000,
            status: 'APPROVED',
            submittedBy: demoEmail,
            approvedBy: 'admin@phocistech.com',
            paymentMethod: 'ACH',
            notes: 'Demo draw request - Construction milestone',
            aiReviewStatus: 'PASS',
            metadata: { isDemo: true }
        });

        const draw2 = await base44.asServiceRole.entities.DrawRequest.create({
            drawNumber: 'DEMO-DRAW-002',
            passportAccountId: subAccount1.id,
            requestedAmount: 75000,
            approvedAmount: 75000,
            status: 'PAID',
            submittedBy: demoEmail,
            approvedBy: 'admin@phocistech.com',
            paymentMethod: 'ACH',
            notes: 'Demo draw request - Material costs',
            aiReviewStatus: 'PASS',
            paidDate: new Date().toISOString(),
            metadata: { isDemo: true }
        });

        // Create demo APY earnings
        const apyRun = await base44.asServiceRole.entities.ApyRun.create({
            periodLabel: 'January 2026',
            periodStart: '2026-01-01',
            periodEnd: '2026-01-31',
            status: 'COMPLETED',
            totalGrossEarnings: 9375,
            totalClientEarnings: 3125,
            totalNetEarnings: 6250,
            accountsProcessed: 2,
            metadata: { isDemo: true }
        });

        await base44.asServiceRole.entities.ApyEarning.create({
            apyRunId: apyRun.id,
            passportAccountId: subAccount1.id,
            masterAccountId: masterAccount.id,
            customerExternalId: customer.externalId,
            periodStart: '2026-01-01',
            periodEnd: '2026-01-31',
            periodLabel: 'January 2026',
            averageDailyBalance: 500000,
            phocisGrossYieldRate: 3.0,
            clientEarnRate: 1.0,
            netYieldRate: 2.0,
            grossEarnings: 3750,
            clientEarnings: 1250,
            netEarnings: 2500,
            status: 'CREDITED',
            metadata: { isDemo: true }
        });

        await base44.asServiceRole.entities.ApyEarning.create({
            apyRunId: apyRun.id,
            passportAccountId: subAccount2.id,
            masterAccountId: masterAccount.id,
            customerExternalId: customer.externalId,
            periodStart: '2026-01-01',
            periodEnd: '2026-01-31',
            periodLabel: 'January 2026',
            averageDailyBalance: 750000,
            phocisGrossYieldRate: 3.0,
            clientEarnRate: 3.0,
            netYieldRate: 0.0,
            grossEarnings: 5625,
            clientEarnings: 5625,
            netEarnings: 0,
            status: 'CREDITED',
            metadata: { isDemo: true }
        });

        // Create demo monthly statements for both sub-accounts
        const statements = [];
        
        // December 2025 statements
        const stmt1Dec = await base44.asServiceRole.entities.MonthlyStatement.create({
            passportAccountId: subAccount1.id,
            statementPeriod: 'December 2025',
            startDate: '2025-12-01',
            endDate: '2025-12-31',
            openingBalance: 450000,
            closingBalance: 500000,
            totalDebits: 0,
            totalCredits: 50000,
            earningsCredit: 1125,
            transactionCount: 1,
            status: 'READY',
            generatedDate: new Date('2025-12-31').toISOString(),
            metadata: { isDemo: true }
        });
        statements.push(stmt1Dec);

        const stmt2Dec = await base44.asServiceRole.entities.MonthlyStatement.create({
            passportAccountId: subAccount2.id,
            statementPeriod: 'December 2025',
            startDate: '2025-12-01',
            endDate: '2025-12-31',
            openingBalance: 700000,
            closingBalance: 750000,
            totalDebits: 0,
            totalCredits: 50000,
            earningsCredit: 5250,
            transactionCount: 1,
            status: 'READY',
            generatedDate: new Date('2025-12-31').toISOString(),
            metadata: { isDemo: true }
        });
        statements.push(stmt2Dec);

        // January 2026 statements
        const stmt1Jan = await base44.asServiceRole.entities.MonthlyStatement.create({
            passportAccountId: subAccount1.id,
            statementPeriod: 'January 2026',
            startDate: '2026-01-01',
            endDate: '2026-01-31',
            openingBalance: 500000,
            closingBalance: 501250,
            totalDebits: 50000,
            totalCredits: 51250,
            earningsCredit: 1250,
            transactionCount: 3,
            status: 'READY',
            generatedDate: new Date('2026-01-31').toISOString(),
            metadata: { isDemo: true }
        });
        statements.push(stmt1Jan);

        const stmt2Jan = await base44.asServiceRole.entities.MonthlyStatement.create({
            passportAccountId: subAccount2.id,
            statementPeriod: 'January 2026',
            startDate: '2026-01-01',
            endDate: '2026-01-31',
            openingBalance: 750000,
            closingBalance: 755625,
            totalDebits: 0,
            totalCredits: 5625,
            earningsCredit: 5625,
            transactionCount: 1,
            status: 'READY',
            generatedDate: new Date('2026-01-31').toISOString(),
            metadata: { isDemo: true }
        });
        statements.push(stmt2Jan);

        // Create onboarding progress
        await base44.asServiceRole.entities.OnboardingProgress.create({
            customerId: customer.externalId,
            currentStep: 5,
            completedSteps: [1, 2, 3, 4, 5],
            masterAccountCreated: true,
            earningSetupComplete: true,
            complianceDocsUploaded: true,
            onboardingComplete: true,
            completedAt: new Date().toISOString()
        });

        return Response.json({
            success: true,
            message: 'Demo account created successfully',
            data: {
                customer: {
                    email: demoEmail,
                    externalId: demoExternalId,
                    legalName: customer.legalName
                },
                accounts: {
                    master: {
                        id: masterAccount.id,
                        balance: masterAccount.balance
                    },
                    subAccounts: [
                        {
                            id: subAccount1.id,
                            nickname: subAccount1.nickname,
                            balance: subAccount1.balance,
                            earnProgram: subAccount1.earnProgram
                        },
                        {
                            id: subAccount2.id,
                            nickname: subAccount2.nickname,
                            balance: subAccount2.balance,
                            earnProgram: subAccount2.earnProgram
                        }
                    ]
                },
                stats: {
                    transactions: transactions.length,
                    drawRequests: 2,
                    apyEarnings: 2,
                    statements: statements.length
                }
            }
        });
    } catch (error) {
        console.error('Demo seed error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
});