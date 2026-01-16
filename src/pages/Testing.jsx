import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertCircle, Code } from 'lucide-react';

export default function TestingPage() {
    return (
        <div className="min-h-screen p-6" style={{ backgroundColor: '#021D12' }}>
            <div className="max-w-7xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold mb-2" style={{ color: '#31C16B' }}>
                        Acceptance Criteria & Test Cases
                    </h1>
                    <p style={{ color: '#9AA5A0' }}>
                        Required proofs for Passport API v1.39.0 compliance
                    </p>
                </div>

                {/* A) Cancel Transaction Tests */}
                <Card className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>A) Cancel Transaction — Required Tests</CardTitle>
                    </CardHeader>
                    <CardContent style={{ color: '#ADE6C4' }}>
                        <div className="space-y-6">
                            <TestCase
                                number="A1"
                                title="Happy Path"
                                status="MUST PASS"
                                request={{
                                    endpoint: 'POST /v1/transaction/id/{id}/cancel',
                                    body: { reason: 'INCORRECTLY_CREATED' }
                                }}
                                expectedBehavior={[
                                    'HTTP 204 No Content from Passport',
                                    'Transaction.status immediately set to CANCEL_REQUESTED (not FAILED)',
                                    'Final status (CANCELLED or CANCEL_FAILED) comes from webhook only',
                                    'AuditLog created with: eventType=TRANSACTION_RECONCILED, action=TRANSACTION_CANCELLED',
                                    'AuditLog includes: reason, userId, userEmail, timestamp'
                                ]}
                            />

                            <TestCase
                                number="A2"
                                title="Validation Fail — Missing Comment"
                                status="MUST FAIL"
                                request={{
                                    endpoint: 'POST /v1/transaction/id/{id}/cancel',
                                    body: { reason: 'OTHERS' }
                                }}
                                expectedBehavior={[
                                    'HTTP 400 Bad Request (before calling Passport)',
                                    'Error message: "comment is required when reason is OTHERS"',
                                    'No API call made to Passport',
                                    'No database changes'
                                ]}
                            />

                            <TestCase
                                number="A3"
                                title="Enum Enforcement"
                                status="MUST FAIL"
                                request={{
                                    endpoint: 'POST /v1/transaction/id/{id}/cancel',
                                    body: { reason: 'INVALID_REASON' }
                                }}
                                expectedBehavior={[
                                    'HTTP 400 Bad Request',
                                    'Error message includes valid reasons: INCORRECTLY_CREATED, ON_CUSTOMER_REQUEST, INSUFFICIENT_FUNDS, OTHERS',
                                    'No API call made to Passport'
                                ]}
                            />

                            <TestCase
                                number="A4"
                                title="Status Enforcement"
                                status="MUST FAIL"
                                request={{
                                    endpoint: 'POST /v1/transaction/id/{id}/cancel',
                                    body: { reason: 'INCORRECTLY_CREATED' },
                                    note: 'Transaction status is PROCESSING or COMPLETED'
                                }}
                                expectedBehavior={[
                                    'HTTP 400 Bad Request',
                                    'Error message: "Transaction status {status} is not cancelable. Only SCHEDULED or PENDING transactions can be cancelled."',
                                    'No API call made to Passport'
                                ]}
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* B) List Transactions Tests */}
                <Card className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>B) List Transactions — Required Behavior</CardTitle>
                    </CardHeader>
                    <CardContent style={{ color: '#ADE6C4' }}>
                        <TestCase
                            number="B1"
                            title="Filter + Sort Compliance"
                            status="MUST PASS"
                            request={{
                                endpoint: 'POST /v1/transaction/list',
                                body: {
                                    filters: [
                                        { operator: 'eq', key: 'externalId', values: ['test-123'] },
                                        { operator: 'gte', key: 'createdOn', values: ['2026-01-01T00:00:00'] }
                                    ],
                                    sortBy: 'lastUpdatedOn',
                                    sortOrder: 'DESC',
                                    pageNumber: 1,
                                    pageSize: 50
                                }
                            }}
                            expectedBehavior={[
                                'Request sent to Passport as POST /v1/transaction/list',
                                'Response includes: totalCount, returnedCount, pageNumber, offset, hasMore',
                                'Response.resources[] contains transactions matching filters',
                                'Each transaction includes: id, externalId, amount, method, type, status, source, destination, scheduleDate',
                                'Results sorted by lastUpdatedOn DESC'
                            ]}
                        />

                        <div className="p-4 rounded-lg mt-4" style={{ backgroundColor: '#9AA5A020' }}>
                            <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Supported Filter Keys:</p>
                            <div className="grid md:grid-cols-3 gap-2 text-xs" style={{ color: '#ADE6C4' }}>
                                <div>id, externalId, status, type, method, amount</div>
                                <div>source.account.id, source.externalAccount.id, source.card.id</div>
                                <div>destination.account.id, destination.externalAccount.id, destination.address.id</div>
                                <div>scheduleDate, statusDate, createdOn, lastUpdatedOn</div>
                                <div>createdBy, lastUpdatedBy, processingDetail.location.id</div>
                            </div>
                            <p className="mt-2 font-semibold" style={{ color: '#31C16B' }}>Supported Sort Fields: id, createdOn, lastUpdatedOn</p>
                        </div>
                    </CardContent>
                </Card>

                {/* C) List Ledger Tests */}
                <Card className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>C) List Ledger — Required Behavior</CardTitle>
                    </CardHeader>
                    <CardContent style={{ color: '#ADE6C4' }}>
                        <TestCase
                            number="C1"
                            title="Real-Time Ledger Pull"
                            status="MUST PASS"
                            request={{
                                endpoint: 'POST /v1/ledger/list',
                                body: {
                                    filters: [
                                        { operator: 'eq', key: 'account.id', values: ['12345'] }
                                    ],
                                    isRealTime: true,
                                    customView: true,
                                    sortOrder: 'DESC',
                                    pageNumber: 1,
                                    pageSize: 25
                                }
                            }}
                            expectedBehavior={[
                                'Request includes filter: isRealTime=true (for accurate pulls)',
                                'Request includes filter: customView=true (for customer-facing view)',
                                'Response includes: totalCount, returnedCount, pageNumber, offset, hasMore',
                                'Each ledger entry persists: id, schedule.id, schedule.url, type, method, amount',
                                'Additional fields: ledgerDate, narration, groupId, scheduleClass',
                                'Balance fields: currentBalance, holdBalance, actualBalance',
                                'Audit fields: createdOn, createdBy, lastUpdatedOn, lastUpdatedBy'
                            ]}
                        />

                        <div className="p-4 rounded-lg mt-4" style={{ backgroundColor: '#31C16B20' }}>
                            <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>CRITICAL RULE:</p>
                            <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                Dashboard/activity feed MUST be ledger-backed. Ledger lines are truth, not transaction list.
                                This prevents "the button said paid but the money never moved" scenarios.
                            </p>
                        </div>

                        <div className="p-4 rounded-lg mt-4" style={{ backgroundColor: '#9AA5A020' }}>
                            <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Supported Ledger Filter Keys:</p>
                            <ul className="text-xs space-y-1" style={{ color: '#ADE6C4' }}>
                                <li>• lastUpdatedOn (eq, gt, gte, lt, lte)</li>
                                <li>• type (eq) - CREDIT or DEBIT</li>
                                <li>• account.id (eq, in)</li>
                                <li>• account.externalId (eq, in)</li>
                                <li>• isRealTime (eq) - ALWAYS true for sync operations</li>
                                <li>• customView (eq) - true for customer display only</li>
                            </ul>
                            <p className="mt-2 font-semibold" style={{ color: '#31C16B' }}>Sorting: lastUpdatedOn only</p>
                        </div>
                    </CardContent>
                </Card>

                {/* D) Returns Tests */}
                <Card className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>D) Returns — Required Behavior</CardTitle>
                    </CardHeader>
                    <CardContent style={{ color: '#ADE6C4' }}>
                        <TestCase
                            number="D1"
                            title="Method Filter Mandatory"
                            status="MUST FAIL"
                            request={{
                                endpoint: 'POST /v1/return/list',
                                body: {
                                    pageNumber: 1,
                                    pageSize: 50
                                }
                            }}
                            expectedBehavior={[
                                'HTTP 400 Bad Request',
                                'Error message: "method is mandatory for return list"',
                                'No API call made to Passport'
                            ]}
                        />

                        <TestCase
                            number="D2"
                            title="Return Processing (Webhook or Poll)"
                            status="MUST PASS"
                            request={{
                                note: 'When return.created webhook arrives or return detected via polling'
                            }}
                            expectedBehavior={[
                                'Exception row created: type=TRANSACTION_RETURNED, severity=HIGH, status=OPEN',
                                'Transaction updated: status=RETURNED, returnReason set',
                                'DrawRequest updated: status=RETURNED, reconciliationStatus=MATCHED',
                                'Project updated: status=SUSPENDED',
                                'Project.metadata includes: suspendedDueToReturn with details',
                                'AuditLog created with return code/reason',
                                'Further disbursements on that Project blocked until admin override',
                                'Exception appears in Exceptions Queue for ops review'
                            ]}
                        />

                        <div className="p-4 rounded-lg mt-4" style={{ backgroundColor: '#31C16B20' }}>
                            <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Return Auto-Freeze Flow:</p>
                            <ol className="text-sm space-y-1" style={{ color: '#ADE6C4' }}>
                                <li>1. Webhook: return.created received (or detected via polling)</li>
                                <li>2. Transaction → RETURNED</li>
                                <li>3. DrawRequest → RETURNED</li>
                                <li>4. Project → SUSPENDED (auto-freeze)</li>
                                <li>5. Exception created (appears in queue)</li>
                                <li>6. Admin must manually review and override to resume disbursements</li>
                            </ol>
                        </div>
                    </CardContent>
                </Card>

                {/* E) Webhook Subscription */}
                <Card className="mb-6" style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>E) Webhook Subscription (SNS) — Required Behavior</CardTitle>
                    </CardHeader>
                    <CardContent style={{ color: '#ADE6C4' }}>
                        <TestCase
                            number="E1"
                            title="SNS Subscription Confirmation"
                            status="MUST PASS"
                            request={{
                                note: 'When SNS sends SubscriptionConfirmation message'
                            }}
                            expectedBehavior={[
                                'Webhook endpoint detects: x-amz-sns-message-type = SubscriptionConfirmation',
                                'Reads SubscribeURL from message body',
                                'Performs GET request to SubscribeURL to confirm subscription',
                                'Returns HTTP 200 with success message',
                                'Subscription is activated in SNS'
                            ]}
                        />

                        <TestCase
                            number="E2"
                            title="Webhook with Auth (if required)"
                            status="MUST PASS"
                            request={{
                                note: 'If webhook endpoint requires authentication'
                            }}
                            expectedBehavior={[
                                'First request: respond HTTP 401 with header WWW-Authenticate: Basic',
                                'SNS retries with credentials',
                                'Confirm subscription via GET to SubscribeURL',
                                'All subsequent webhooks authenticated properly'
                            ]}
                        />

                        <div className="p-4 rounded-lg mt-4" style={{ backgroundColor: '#9AA5A020' }}>
                            <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Required Webhook Logs:</p>
                            <pre className="text-xs p-3 rounded" style={{ backgroundColor: '#021D12', color: '#ADE6C4' }}>
{`{
  "messageType": "SubscriptionConfirmation",
  "subscribeURL": "https://...",
  "action": "GET_SUBSCRIBE_URL",
  "result": "SUCCESS"
}`}
                            </pre>
                        </div>
                    </CardContent>
                </Card>

                {/* F) Definition of Done */}
                <Card style={{ backgroundColor: '#021D1240', borderColor: '#31C16B40' }}>
                    <CardHeader>
                        <CardTitle style={{ color: '#31C16B' }}>F) Definition of Done (No Wiggle Room)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Required Deliverables:</p>
                                <ol className="space-y-2" style={{ color: '#ADE6C4' }}>
                                    <li>1. <strong>Endpoint Map</strong> — All functions mapped to Passport endpoints (Done ✓ in Documentation)</li>
                                    <li>2. <strong>Status Map</strong> — Passport status → UI status for all transaction types (Done ✓ in Documentation)</li>
                                    <li>3. <strong>Test Logs/Screenshots for A–E</strong> — Evidence of each test case passing/failing as expected</li>
                                    <li>4. <strong>PAID Confirmation</strong> — DrawRequest.status = PAID only when:
                                        <ul className="ml-6 mt-1 space-y-1 text-sm">
                                            <li>→ Webhook confirms: transaction.completed or transaction.settled</li>
                                            <li>→ Reconciliation passes: amount match, ledger entry exists, status final</li>
                                            <li>→ Never on button click, never on "initiated" status</li>
                                        </ul>
                                    </li>
                                </ol>
                            </div>

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#9AA5A020' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>Show Receipts (Required Evidence):</p>
                                <div className="space-y-3 text-sm" style={{ color: '#ADE6C4' }}>
                                    <div>
                                        <p className="font-semibold">A) Cancel Transaction:</p>
                                        <ul className="ml-4 space-y-1">
                                            <li>• Screenshot of 400 error when reason=OTHERS without comment</li>
                                            <li>• AuditLog entry showing cancel request</li>
                                            <li>• Transaction status = CANCEL_REQUESTED (not FAILED)</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold">B) List Transactions:</p>
                                        <ul className="ml-4 space-y-1">
                                            <li>• Request/response showing filters working</li>
                                            <li>• Confirm totalCount, pageNumber, hasMore in response</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold">C) List Ledger:</p>
                                        <ul className="ml-4 space-y-1">
                                            <li>• Request with isRealTime=true, customView=true</li>
                                            <li>• Response showing currentBalance, holdBalance, actualBalance</li>
                                            <li>• Dashboard feed powered by ledger entries (not transaction list)</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold">D) Returns:</p>
                                        <ul className="ml-4 space-y-1">
                                            <li>• Return list call with method=ACH</li>
                                            <li>• Exception created from return webhook</li>
                                            <li>• Project status = SUSPENDED</li>
                                        </ul>
                                    </div>
                                    <div>
                                        <p className="font-semibold">E) Webhook:</p>
                                        <ul className="ml-4 space-y-1">
                                            <li>• Log showing SubscriptionConfirmation handled</li>
                                            <li>• SubscribeURL GET request confirmed</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            <div className="p-4 rounded-lg" style={{ backgroundColor: '#31C16B20' }}>
                                <p className="font-semibold mb-2" style={{ color: '#31C16B' }}>The Ledger Is Truth:</p>
                                <p className="text-sm" style={{ color: '#ADE6C4' }}>
                                    This prevents 2am calls from lenders saying "your button showed PAID but the money never moved."
                                    Status updates flow: Passport → Webhook → LedgerEntry → UI status. Never UI → status.
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function TestCase({ number, title, status, request, expectedBehavior }) {
    const statusColor = status === 'MUST PASS' ? '#31C16B' : '#9AA5A0';
    const bgColor = status === 'MUST PASS' ? '#31C16B20' : '#9AA5A020';
    
    return (
        <div className="border-l-4 pl-4 py-2" style={{ borderColor: statusColor }}>
            <div className="flex items-start justify-between mb-2">
                <div>
                    <h4 className="font-semibold text-lg" style={{ color: '#31C16B' }}>
                        {number}. {title}
                    </h4>
                    <Badge style={{ backgroundColor: bgColor, color: statusColor }}>
                        {status}
                    </Badge>
                </div>
            </div>
            
            {request.endpoint && (
                <div className="mt-3 p-3 rounded" style={{ backgroundColor: '#021D12' }}>
                    <p className="text-xs font-semibold mb-2" style={{ color: '#9AA5A0' }}>Request:</p>
                    <code className="text-xs" style={{ color: '#ADE6C4' }}>{request.endpoint}</code>
                    {request.body && (
                        <pre className="mt-2 text-xs" style={{ color: '#ADE6C4' }}>
                            {JSON.stringify(request.body, null, 2)}
                        </pre>
                    )}
                </div>
            )}
            
            {request.note && (
                <div className="mt-3 p-3 rounded" style={{ backgroundColor: '#9AA5A020' }}>
                    <p className="text-sm" style={{ color: '#ADE6C4' }}>{request.note}</p>
                </div>
            )}
            
            <div className="mt-3">
                <p className="text-xs font-semibold mb-2" style={{ color: '#31C16B' }}>Expected Behavior:</p>
                <ul className="space-y-1">
                    {expectedBehavior.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm" style={{ color: '#ADE6C4' }}>
                            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: statusColor }} />
                            <span>{item}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}