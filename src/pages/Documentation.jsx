import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertCircle, Clock, XCircle, ArrowRight } from 'lucide-react';

export default function DocumentationPage() {
    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <h1 className="text-3xl font-bold mb-8" style={{ color: '#31C16B' }}>
                    PHOCIS Banking Platform Documentation
                </h1>

                {/* Endpoint Map */}
                <Card className="mb-8" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>A. Endpoint Map (Passport → PHOCIS Functions)</CardTitle>
                    </CardHeader>
                    <CardContent style={{ color: '#ADE6C4' }}>
                        <div className="space-y-6">
                            <EndpointDoc
                                name="createPassportCustomer"
                                passportEndpoint="POST /v1/customer"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['externalId', 'type (BUSINESS/INDIVIDUAL/JOINT_TENANCY)', 'business{legalName, ein, email, ...}', 'individual{firstName, lastName, ...}', 'linkedDocument (SPAA)']}
                                responseFields={['id (passportId)', 'status', 'verification{cipStatus, ofacStatus}', 'createdOn']}
                                entitiesUpdated={['PassportCustomer (create)', 'AuditLog (create)']}
                            />
                            
                            <EndpointDoc
                                name="createPassportAccount"
                                passportEndpoint="POST /v1/customer/id/<id>/account"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['externalId', 'purpose (checking/savings)', 'isCustomerOwned: true', 'linkedDocument (SPAA)']}
                                responseFields={['id (passportId)', 'accountNumber', 'routingNumber', 'status', 'balance']}
                                entitiesUpdated={['PassportAccount (create)', 'AuditLog (create)']}
                            />

                            <EndpointDoc
                                name="linkExternalBank"
                                passportEndpoint="POST /v1/customer/id/<id>/externalAccount"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['externalId', 'holderName', 'accountNumber', 'routingNumber', 'type (CHECKING/SAVINGS)', 'holderType (CONSUMER)', 'validateAccount[{ews: true}]', 'prenote: NEVER', 'microDeposit: NEVER']}
                                responseFields={['id (passportId)', 'status', 'verification{ofacStatus}', 'bankInfo']}
                                entitiesUpdated={['ExternalBankAccount (create)', 'AuditLog (create)']}
                            />

                            <EndpointDoc
                                name="initiateACHCollect"
                                passportEndpoint="POST /v1/customer/externalId/<id>/account/externalId/<id>/transaction"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json', 'Idempotency-Key (via externalId)']}
                                requestFields={['externalId (idempotency)', 'method: ACH', 'type: REGULAR', 'amount', 'purpose', 'source{externalAccount{id}}', 'destination{account{id}}', 'processingDetail{processingMode: FORWARD, authType: WRITTEN}', 'allowDuplicate: true']}
                                responseFields={['id (passportTransactionId)', 'status', 'processDate', 'scheduleDate', 'expectedCompletionDate']}
                                entitiesUpdated={['Transaction (create with idempotency check)', 'Prevents duplicate via idempotencyKey lookup']}
                            />

                            <EndpointDoc
                                name="initiateACHSend"
                                passportEndpoint="POST /v1/customer/externalId/<id>/account/externalId/<id>/transaction"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json', 'Idempotency-Key (via externalId)']}
                                requestFields={['externalId (idempotency)', 'method: ACH', 'type: REGULAR', 'amount', 'purpose', 'source{account{id}}', 'destination{externalAccount{id}}', 'processingDetail{processingMode: FORWARD, authType: WRITTEN}', 'allowDuplicate: true']}
                                responseFields={['id (passportTransactionId)', 'status', 'processDate', 'expectedCompletionDate']}
                                entitiesUpdated={['Transaction (create with idempotency check)', 'DrawRequest (update with transactionId)', 'Prevents duplicate via idempotencyKey lookup']}
                            />

                            <EndpointDoc
                                name="initiateWire"
                                passportEndpoint="POST /v1/customer/externalId/<id>/account/externalId/<id>/transaction"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json', 'Idempotency-Key (via externalId)']}
                                requestFields={['externalId (idempotency)', 'method: WIRE', 'type: REGULAR', 'amount', 'purpose', 'source{account{id}}', 'destination{externalAccount{id}}', 'processingDetail{memo}', 'allowDuplicate: true']}
                                responseFields={['id (passportTransactionId)', 'status', 'processDate', 'processingDetail{wireReference}']}
                                entitiesUpdated={['Transaction (create with idempotency check)', 'DrawRequest (update)', 'Prevents duplicate via idempotencyKey lookup']}
                            />

                            <EndpointDoc
                                name="initiateBookTransfer"
                                passportEndpoint="POST /v1/transaction"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['externalId (idempotency)', 'method: BOOK', 'type: REGULAR', 'amount', 'purpose', 'source{account{id}}', 'destination{account{id}}', 'processInstantly: true', 'allowDuplicate: true']}
                                responseFields={['id (passportTransactionId)', 'status (should be COMPLETED)', 'processDate']}
                                entitiesUpdated={['Transaction (create)', 'AuditLog (create)']}
                            />

                            <EndpointDoc
                                name="cancelTransaction"
                                passportEndpoint="POST /v1/transaction/id/<id>/cancel"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['reason (mandatory): INCORRECTLY_CREATED | ON_CUSTOMER_REQUEST | INSUFFICIENT_FUNDS | OTHERS', 'comment (required if reason=OTHERS)']}
                                responseFields={['204 No Content']}
                                entitiesUpdated={['Transaction (immediate: CANCEL_REQUESTED, final: from webhook)', 'AuditLog (create)', 'Validation: only SCHEDULED/PENDING can be cancelled']}
                            />

                            <div className="p-4 rounded-lg my-4" style={{ backgroundColor: '#9AA5A020' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Cancel Transaction Validations:</p>
                                <ul className="space-y-1" style={{ color: '#ADE6C4' }}>
                                    <li>✓ reason is mandatory (400 if missing)</li>
                                    <li>✓ reason must be one of: INCORRECTLY_CREATED, ON_CUSTOMER_REQUEST, INSUFFICIENT_FUNDS, OTHERS</li>
                                    <li>✓ comment is required when reason = OTHERS (400 if missing)</li>
                                    <li>✓ Only SCHEDULED or PENDING transactions can be cancelled (400 for other statuses)</li>
                                    <li>✓ On success: immediate update to CANCEL_REQUESTED, final status from webhook</li>
                                </ul>
                            </div>

                            <EndpointDoc
                                name="listPassportTransactions"
                                passportEndpoint="POST /v1/transaction/list"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['filters[] (operator, key, values)', 'sortBy (id|createdOn|lastUpdatedOn)', 'sortOrder (ASC|DESC)', 'pageNumber', 'pageSize']}
                                responseFields={['resources[] (id, externalId, amount, method, type, status, source, destination)', 'totalCount', 'returnedCount', 'pageNumber', 'offset', 'hasMore']}
                                entitiesUpdated={['None (read-only)']}
                            />

                            <div className="p-4 rounded-lg my-4" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Transaction List Filter Keys (Operators):</p>
                                <div className="grid md:grid-cols-2 gap-2 text-sm" style={{ color: '#ADE6C4' }}>
                                    <div>
                                        <p className="font-semibold mb-1">IDs & References:</p>
                                        <ul className="space-y-1 text-xs">
                                            <li>• id (eq, in, gt, gte, lt, lte)</li>
                                            <li>• externalId (eq, in, like)</li>
                                            <li>• source.account.id (eq, in)</li>
                                            <li>• source.externalAccount.id (eq, in)</li>
                                            <li>• source.card.id (eq, in)</li>
                                            <li>• destination.account.id (eq, in)</li>
                                            <li>• destination.externalAccount.id (eq, in)</li>
                                            <li>• destination.address.id (eq, in)</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold mb-1">Attributes:</p>
                                        <ul className="space-y-1 text-xs">
                                            <li>• status (eq, in)</li>
                                            <li>• type (eq, in)</li>
                                            <li>• method (eq, in)</li>
                                            <li>• amount (eq, in, gt, gte, lt, lte)</li>
                                            <li>• scheduleDate (eq, gt, gte, lt, lte)</li>
                                            <li>• statusDate (eq, gt, gte, lt, lte)</li>
                                            <li>• createdOn (eq, gt, gte, lt, lte)</li>
                                            <li>• lastUpdatedOn (eq, gt, gte, lt, lte)</li>
                                            <li>• createdBy (eq)</li>
                                            <li>• lastUpdatedBy (eq)</li>
                                        </ul>
                                    </div>
                                </div>
                                <p className="mt-2 text-sm font-semibold" style={{ color: '#31C16B' }}>Sorting: id, createdOn, lastUpdatedOn only</p>
                            </div>

                            <EndpointDoc
                                name="listPassportLedger"
                                passportEndpoint="POST /v1/ledger/list"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['filters[] (account.id, isRealTime, customView, type, lastUpdatedOn)', 'sortOrder (ASC|DESC)', 'pageNumber', 'pageSize', 'isRealTime (default: true)', 'customView (default: false)']}
                                responseFields={['resources[] (id, schedule, type, method, amount, ledgerDate, narration, currentBalance)', 'totalCount', 'returnedCount', 'pageNumber', 'offset', 'hasMore']}
                                entitiesUpdated={['None (read-only)', 'Note: isRealTime=true for real-time pulls, customView=true for customer-facing view']}
                            />

                            <div className="p-4 rounded-lg my-4" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Ledger List Specifications:</p>
                                <div className="space-y-3 text-sm" style={{ color: '#ADE6C4' }}>
                                    <div>
                                        <p className="font-semibold">Filter Keys (Operators):</p>
                                        <ul className="space-y-1 text-xs ml-4">
                                            <li>• lastUpdatedOn (eq, gt, gte, lt, lte)</li>
                                            <li>• type (eq) - CREDIT or DEBIT</li>
                                            <li>• account.id (eq, in)</li>
                                            <li>• account.externalId (eq, in)</li>
                                            <li>• isRealTime (eq) - true for real-time pulls</li>
                                            <li>• customView (eq) - true for customer-facing simplified view</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold">Sorting:</p>
                                        <ul className="space-y-1 text-xs ml-4">
                                            <li>• lastUpdatedOn only (DESC or ASC)</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold">Latency Reality:</p>
                                        <ul className="space-y-1 text-xs ml-4">
                                            <li>• List API can be delayed - use isRealTime=true for accurate pulls</li>
                                            <li>• customView=true returns simplified view for customer display (not for sync)</li>
                                            <li>• The ledger is truth, not the UI button</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold">Persisted Fields:</p>
                                        <p className="text-xs ml-4">id, schedule{'{'}id, url{'}'}, type, method, amount, ledgerDate, narration, groupId, scheduleClass, currentBalance, holdBalance, actualBalance, createdOn/By, lastUpdatedOn/By</p>
                                    </div>
                                </div>
                            </div>

                            <EndpointDoc
                                name="listPassportReturns"
                                passportEndpoint="POST /v1/return/list"
                                headers={['Authorization: Bearer <JWT>', 'Content-Type: application/json']}
                                requestFields={['method (mandatory)', 'filters[]', 'sortBy', 'sortOrder', 'pageNumber', 'pageSize']}
                                responseFields={['resources[] (return details)', 'totalCount', 'returnedCount', 'hasMore']}
                                entitiesUpdated={['None (read-only)', 'On return webhook: Exception created, DrawRequest → RETURNED, Project → SUSPENDED']}
                            />

                            <EndpointDoc
                                name="handlePassportWebhook"
                                passportEndpoint="N/A (receives SNS webhooks)"
                                headers={['x-amz-sns-message-type', 'WWW-Authenticate: Basic (for subscription)']}
                                requestFields={['eventId', 'eventType', 'payload[]', 'MessageId (deliveryId)']}
                                responseFields={['success', 'eventType', 'webhookEventId']}
                                entitiesUpdated={['WebhookEvent (create immutable)', 'Transaction (update status)', 'DrawRequest (update on settlement)', 'LedgerEntry (create)', 'PassportAccount (balance sync)', 'Exception (create on return/chargeback)', 'AuditLog (create)']}
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Status Map */}
                <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>B. Status Map (Passport → UI Display)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-8">
                            <StatusTable
                                title="Transaction Lifecycle (ACH/Wire/Book)"
                                rows={[
                                    { passport: 'SCHEDULED', ui: 'INITIATED', canCancel: true, description: 'Transaction created, pending processing' },
                                    { passport: 'PENDING', ui: 'PENDING', canCancel: true, description: 'Awaiting sufficient balance or approval' },
                                    { passport: 'PROCESSING', ui: 'PROCESSING', canCancel: false, description: 'In transit via ACH/Wire network' },
                                    { passport: 'COMPLETED', ui: 'COMPLETED', canCancel: false, description: 'Funds moved, ledger updated' },
                                    { passport: 'SETTLED', ui: 'SETTLED', canCancel: false, description: 'Final settlement confirmed by Passport' },
                                    { passport: 'FAILED', ui: 'FAILED', canCancel: false, description: 'Transaction failed (NSF, validation, etc.)' },
                                    { passport: 'RETURNED', ui: 'RETURNED', canCancel: false, description: 'ACH/Wire returned by receiving bank' },
                                    { passport: 'CANCELLED', ui: 'FAILED', canCancel: false, description: 'User or system cancelled before processing' }
                                ]}
                            />

                            <StatusTable
                                title="Draw Request Lifecycle"
                                rows={[
                                    { passport: 'N/A', ui: 'SUBMITTED', canCancel: false, description: 'Draw submitted by borrower' },
                                    { passport: 'N/A', ui: 'UNDER_REVIEW', canCancel: false, description: 'Admin reviewing draw package' },
                                    { passport: 'N/A', ui: 'APPROVED', canCancel: false, description: 'Draw approved, ready for payment' },
                                    { passport: 'SCHEDULED/PENDING', ui: 'PENDING_SETTLEMENT', canCancel: true, description: 'Payment initiated, awaiting settlement' },
                                    { passport: 'SETTLED', ui: 'PAID', canCancel: false, description: 'Funds disbursed and confirmed' },
                                    { passport: 'FAILED', ui: 'FAILED', canCancel: false, description: 'Payment failed' },
                                    { passport: 'RETURNED', ui: 'RETURNED', canCancel: false, description: 'Payment returned, funds reversed' },
                                    { passport: 'N/A', ui: 'REJECTED', canCancel: false, description: 'Draw rejected by admin' }
                                ]}
                            />

                            <StatusTable
                                title="Return States"
                                rows={[
                                    { passport: 'return.created (type: REGULAR)', ui: 'RETURNED', canCancel: false, description: 'ACH/Wire returned with code (R01-R99)' },
                                    { passport: 'return.created (type: NOC)', ui: 'INFO', canCancel: false, description: 'Notification of Change (account updated)' }
                                ]}
                            />

                            <StatusTable
                                title="Chargeback States (Card only - Phase 2)"
                                rows={[
                                    { passport: 'chargeback.created (type: FIRST_CHARGEBACK)', ui: 'CHARGEBACK', canCancel: false, description: 'Cardholder disputed transaction' },
                                    { passport: 'chargeback.created (type: RETRIEVAL)', ui: 'RETRIEVAL', canCancel: false, description: 'Issuer requesting transaction docs' }
                                ]}
                            />

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Cancellation Rules:</p>
                                <ul className="space-y-1" style={{ color: '#ADE6C4' }}>
                                    <li>• Can cancel: SCHEDULED, PENDING status only</li>
                                    <li>• Cannot cancel: PROCESSING, COMPLETED, SETTLED (in-flight or finalized)</li>
                                    <li>• Cancel reasons: INCORRECTLY_CREATED, ON_CUSTOMER_REQUEST, INSUFFICIENT_FUNDS, OTHERS</li>
                                    <li>• Cancel triggers: Transaction → FAILED, DrawRequest → status unchanged unless PENDING_SETTLEMENT</li>
                                </ul>
                            </div>

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#9AA5A020' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Idempotency Enforcement:</p>
                                <ul className="space-y-1" style={{ color: '#ADE6C4' }}>
                                    <li>• Every payment function checks idempotencyKey before API call</li>
                                    <li>• Duplicate key → return existing Transaction, no new API call</li>
                                    <li>• Persisted: externalId, idempotencyKey, passportId, requestPayload, responsePayload</li>
                                    <li>• Webhooks: deliveryId checked in WebhookEvent for deduplication</li>
                                </ul>
                            </div>

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Webhook Processing (Deterministic):</p>
                                <ul className="space-y-1" style={{ color: '#ADE6C4' }}>
                                    <li>• SNS subscription confirmation: SubscriptionConfirmation message → GET SubscribeURL</li>
                                    <li>• Raw payload stored in WebhookEvent (immutable, append-only)</li>
                                    <li>• Delivery ID (MessageId) uniqueness enforced (no duplicate processing)</li>
                                    <li>• Status updates only from webhook-confirmed transitions</li>
                                    <li>• PAID status only on transaction.completed or transaction.settled</li>
                                    <li>• Returns: auto-create Exception (HIGH severity) + DrawRequest → RETURNED + Project → SUSPENDED</li>
                                    <li>• Chargebacks: auto-create Exception (CRITICAL severity) - card-only, Phase 2</li>
                                    <li>• Failed webhook processing logged in WebhookEvent.processingError</li>
                                </ul>
                            </div>

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#9AA5A020' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Return Handling (Auto-Freeze):</p>
                                <ul className="space-y-1" style={{ color: '#ADE6C4' }}>
                                    <li>1. Webhook: return.created received</li>
                                    <li>2. Transaction → status: RETURNED, returnReason set</li>
                                    <li>3. DrawRequest → status: RETURNED, reconciliationStatus: MATCHED</li>
                                    <li>4. Project → status: SUSPENDED (freeze further disbursements)</li>
                                    <li>5. Exception created: type=TRANSACTION_RETURNED, severity=HIGH, status=OPEN</li>
                                    <li>6. AuditLog entry with return code/reason</li>
                                    <li>7. Manual admin override required to resume project disbursements</li>
                                </ul>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Final Rules */}
                <Card className="mb-8" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>PAID Status Rules (No Exceptions)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="p-4 rounded-lg" style={{ backgroundColor: '#31C16B20' }}>
                            <p className="font-semibold mb-3" style={{ color: '#31C16B' }}>DrawRequest.status = PAID only when ALL are true:</p>
                            <ol className="space-y-2" style={{ color: '#ADE6C4' }}>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                                    <span>Webhook confirms: transaction.completed OR transaction.settled (never on transaction.scheduled or button click)</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                                    <span>Reconciliation passes: Transaction.amount == DrawRequest.approvedAmount (within $0.01)</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                                    <span>Ledger entry exists for transaction (proof of fund movement)</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <CheckCircle2 className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#31C16B' }} />
                                    <span>Transaction.status in [COMPLETED, SETTLED] (final states only)</span>
                                </li>
                            </ol>
                        </div>

                        <div className="p-4 rounded-lg mt-4" style={{ backgroundColor: '#9AA5A020' }}>
                            <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Truth Flow (Enforced):</p>
                            <div className="flex items-center gap-2 text-sm" style={{ color: '#ADE6C4' }}>
                                <span>Passport API</span>
                                <ArrowRight className="w-4 h-4" />
                                <span>Webhook</span>
                                <ArrowRight className="w-4 h-4" />
                                <span>LedgerEntry</span>
                                <ArrowRight className="w-4 h-4" />
                                <span>Reconciliation</span>
                                <ArrowRight className="w-4 h-4" />
                                <span>UI Status (PAID)</span>
                            </div>
                            <p className="mt-2 text-sm" style={{ color: '#9AA5A0' }}>
                                Never: UI Button → Status. The ledger is truth, not the button.
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Reconciliation Engine */}
                <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>Reconciliation Engine (v1)</CardTitle>
                    </CardHeader>
                    <CardContent style={{ color: '#ADE6C4' }}>
                        <p className="mb-4">Function: <code className="px-2 py-1 rounded" style={{ backgroundColor: '#021D12', color: '#31C16B' }}>reconcileTransactionAndDraw</code></p>
                        
                        <div className="space-y-4">
                            <div>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Checks Performed:</p>
                                <ul className="space-y-1">
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                                        Amount match: Transaction.amount == DrawRequest.approvedAmount
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                                        Status final: Transaction.status in [COMPLETED, SETTLED]
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                                        Ledger confirmation: LedgerEntry exists for transaction
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                                        ExternalId present: Transaction has stable externalId
                                    </li>
                                </ul>
                            </div>

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>On Success (MATCHED):</p>
                                <ul className="space-y-1">
                                    <li>→ DrawRequest.reconciliationStatus = MATCHED</li>
                                    <li>→ DrawRequest.reconciledDate = now</li>
                                    <li>→ AuditLog created with all checks passed</li>
                                </ul>
                            </div>

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#9AA5A020' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>On Failure (MISMATCH):</p>
                                <ul className="space-y-1">
                                    <li>→ DrawRequest.reconciliationStatus = MISMATCH</li>
                                    <li>→ Exception created (type: RECONCILIATION_MISMATCH, severity: HIGH)</li>
                                    <li>→ AuditLog created with mismatch details</li>
                                    <li>→ Appears in Exceptions Queue for ops review</li>
                                </ul>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function EndpointDoc({ name, passportEndpoint, headers, requestFields, responseFields, entitiesUpdated }) {
    return (
        <div className="border-l-4 pl-4" style={{ borderColor: '#31C16B' }}>
            <h3 className="font-bold text-lg mb-2" style={{ color: '#31C16B' }}>{name}</h3>
            <p className="text-sm mb-3" style={{ color: '#9AA5A0' }}>
                <code className="px-2 py-1 rounded" style={{ backgroundColor: '#021D12' }}>{passportEndpoint}</code>
            </p>
            
            <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div>
                    <p className="font-semibold mb-1" style={{ color: '#ADE6C4' }}>Headers:</p>
                    <ul className="space-y-1" style={{ color: '#9AA5A0' }}>
                        {headers.map((h, i) => <li key={i}>• {h}</li>)}
                    </ul>
                </div>
                
                <div>
                    <p className="font-semibold mb-1" style={{ color: '#ADE6C4' }}>Entities Updated:</p>
                    <ul className="space-y-1" style={{ color: '#9AA5A0' }}>
                        {entitiesUpdated.map((e, i) => <li key={i}>• {e}</li>)}
                    </ul>
                </div>
            </div>
            
            <div className="mt-3">
                <p className="font-semibold mb-1 text-sm" style={{ color: '#ADE6C4' }}>Request Fields:</p>
                <div className="flex flex-wrap gap-2">
                    {requestFields.map((f, i) => (
                        <Badge key={i} variant="outline" style={{ borderColor: '#31C16B40', color: '#9AA5A0' }}>
                            {f}
                        </Badge>
                    ))}
                </div>
            </div>
            
            <div className="mt-3">
                <p className="font-semibold mb-1 text-sm" style={{ color: '#ADE6C4' }}>Response Fields:</p>
                <div className="flex flex-wrap gap-2">
                    {responseFields.map((f, i) => (
                        <Badge key={i} style={{ backgroundColor: '#31C16B20', color: '#31C16B' }}>
                            {f}
                        </Badge>
                    ))}
                </div>
            </div>
        </div>
    );
}

function StatusTable({ title, rows }) {
    return (
        <div>
            <h3 className="font-bold text-lg mb-3" style={{ color: '#31C16B' }}>{title}</h3>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr style={{ borderBottom: '2px solid #31C16B40' }}>
                            <th className="text-left py-2 px-3" style={{ color: '#31C16B' }}>Passport Status</th>
                            <th className="text-left py-2 px-3" style={{ color: '#31C16B' }}>UI Status</th>
                            <th className="text-left py-2 px-3" style={{ color: '#31C16B' }}>Cancelable?</th>
                            <th className="text-left py-2 px-3" style={{ color: '#31C16B' }}>Description</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid #31C16B20' }}>
                                <td className="py-2 px-3">
                                    <code className="px-2 py-1 rounded text-xs" style={{ backgroundColor: '#021D12', color: '#ADE6C4' }}>
                                        {row.passport}
                                    </code>
                                </td>
                                <td className="py-2 px-3">
                                    <Badge style={{ backgroundColor: '#31C16B20', color: '#31C16B' }}>
                                        {row.ui}
                                    </Badge>
                                </td>
                                <td className="py-2 px-3">
                                    {row.canCancel ? (
                                        <CheckCircle2 className="w-4 h-4" style={{ color: '#31C16B' }} />
                                    ) : (
                                        <XCircle className="w-4 h-4" style={{ color: '#9AA5A0' }} />
                                    )}
                                </td>
                                <td className="py-2 px-3" style={{ color: '#9AA5A0' }}>
                                    {row.description}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}