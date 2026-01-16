# COMPLIANCE TEST INSTRUCTIONS - VERIFICATION ARTIFACTS

## Routes & Access

**Test Page URL:** `/ComplianceTest`
- Direct access for admins only
- Runs full compliance flow against sample HUD
- Returns all verification artifacts

**Production Flow:** `/CreateAccount`
- Real subaccount creation with compliance gate
- HUD upload → extraction → confirmation → compliance run
- Account cannot activate until compliance PASS

## Navigation
- Admin users: See "Compliance Test" in left sidebar
- Or direct URL: `https://your-app.base44.app/ComplianceTest`

## Running the Test

1. Navigate to `/ComplianceTest`
2. Click "Run Test" button
3. System will:
   - Create test customer & account
   - Upload sample HUD (https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/696a938614cdc2b3a3c170fa/95dcb83f4_sample-HUD-cash.pdf)
   - Run AI extraction
   - Confirm fields
   - Sign disclosures
   - Run CA compliance
   - Create immutable audit trail

## Expected Artifacts

### A) Extraction Output
Look for card titled "A) Extraction Preview (with confidence + source)"

**Required fields extracted:**
- propertyAddress: 1425 XYZ Lane, Roanoke, VA 24018
- borrowerName: John F. Doe and Jane E. Doe
- lenderName: Lending Bank
- loanAmount: $500,000.00 (line 202)
- contractSalesPrice: $800,000.00 (line 101)
- settlementDate: 03/10/2023

Each field shows:
- Value
- Confidence % (should be 80%+ for clear fields)
- Source: Page number, line number, snippet from doc

**Screenshot location:** Section A card with green/orange badges

### B) Required Fields Confirmation Gate
Look for card titled "B) Required Fields Confirmation Gate"

Shows:
- ✓ Confirmation timestamp
- ✓ User who confirmed
- Note: "Manual edits captured in audit trail. No overwrites."

**Screenshot location:** Section B green alert box

### C) Compliance Run Output
Look for card titled "C) Compliance Run Output"

**Banner Result:** PASS | FAIL | NEEDS_REVIEW
- Should be PASS for sample HUD (all fields present, disclosures signed)
- Banner color: Green=PASS, Red=FAIL, Orange=REVIEW

**4 Tiles (grid layout):**

1. **AMOUNT MATCH**
   - Outcome: PASS
   - Reason: "Loan amount $500,000 matches expected deposit within tolerance."
   - Evidence: extractedLoanAmount, expectedDeposit, source

2. **LICENSE POSTURE**
   - Outcome: PASS
   - Reason: "Lender entity structure does not trigger additional license review."
   - Evidence: lenderName ("Lending Bank")

3. **JV RISK**
   - Outcome: FAIL (if no JV uploaded) or PASS (if JV present)
   - Reason: "Earn-enabled account requires JV agreement. No JV document uploaded."
   - OR: "JV agreement present and parsed. Key terms: [snippet]"

4. **INTEREST_BEARING_REVIEW**
   - Outcome: PASS
   - Reason: "Earn-enabled account (STANDARD). Client Earn Rate: 1%. Both disclosures signed."
   - Evidence: earnProgram, clientEarnRate, disclosuresSigned=true

**Screenshot location:** Section C - banner + 4 tile cards

### D) Immutable Audit Proof
Look for card titled "D) Immutable Audit Proof"

**Runbook IDs (copy these):**
- closingId: [UUID]
- hudDocumentId: [UUID]
- auditRunId: [UUID]
- customerId: TEST_[timestamp]
- accountId: ACCT_[timestamp]

**Audit Record Fields:**
- Bot Version: v1.0-CA
- Created At: [timestamp]
- Created By: [user email]
- Status: PASS | FAIL | NEEDS_REVIEW
- Retention Class: SEVEN_YEARS

**Snapshots visible:**
- inputSnapshot JSON (required fields + account lane + doc IDs)
- findingsSnapshot JSON (4 tiles results)

**Immutability proof:**
- Green alert: "Record is IMMUTABLE. Tagged retentionClass=SEVEN_YEARS. No edits allowed."

**Screenshot location:** Section D with JSON preview boxes

## Gate Enforcement Verification

### Test 1: Block account activation before compliance PASS
1. Go to real CreateAccount flow
2. Upload HUD but do NOT confirm fields → account stays PENDING
3. Confirm fields but do NOT run compliance → account stays PENDING
4. Run compliance → if FAIL, account stays PENDING
5. Only PASS → account can activate

**Code location:** `PassportAccount.status` should remain 'PENDING' until:
- `Closing.complianceStatus === 'PASS'`
- OR admin override with AuditLog

### Test 2: Block draw before compliance PASS
1. Attempt to create DrawRequest on PENDING account → should fail
2. Only accounts with `complianceGatingPassed=true` can draw

**Code location:** DrawRequest creation should check account compliance status

### Test 3: Admin override
**Function:** (not yet created - needs implementation)
- Admin can force `complianceStatus='OVERRIDDEN'`
- Must provide `overrideReason`
- Creates AuditLog entry with eventType='ACCOUNT_ACTIVATED_OVERRIDE'

## Draw AI Review Demo

**Not yet implemented in test page**

To test manually:
1. Create DrawRequest with `requestedAmount=10000`
2. Upload invoice showing total $8000
3. Call `base44.functions.invoke('reviewDrawDocuments', { drawRequestId })`
4. Expected result:
   - aiReviewStatus: 'FAIL' or 'NEEDS_REVIEW'
   - flags: ['Invoice total $8,000 does not match requested $10,000']
   - Approval blocked unless admin acknowledges

## Naming/Casing Fix

**Current:** /ComplianceTest
**Should be:** /compliance-test (lowercase with hyphens)

Base44 note: If you get 404, try both casings. Platform may not have deployed yet.

## Success Criteria

✅ Extraction shows 6+ fields with confidence + source
✅ Confirmation gate requires checkbox + logs edits
✅ Compliance banner shows PASS/FAIL/REVIEW
✅ 4 tiles show outcome + rationale + evidence
✅ Audit record has inputSnapshot + findingsSnapshot + version
✅ retentionClass=SEVEN_YEARS visible
✅ Record is immutable (no update endpoint)
✅ Account stays PENDING until compliance PASS
✅ Draw AI flags mismatch invoices

## Common Issues

1. **404 on /ComplianceTest**
   - Try /compliance-test (lowercase)
   - Check if admin user (only admins see nav link)

2. **Extraction fails**
   - Check AI integration API key
   - Check file URL is accessible
   - Look for extractionStatus='FAILED' in InboundDocument

3. **Compliance run blocked**
   - Verify requiredFieldsConfirmed=true
   - Verify both disclosures signed
   - Check error message for specific gate failure

4. **No audit record created**
   - Check ClosingAuditRun entity permissions
   - Verify function completed successfully
   - Look in browser console for errors

## Next Steps After Verification

1. Integrate compliance gate into CreateAccount UI flow
2. Add admin override function with AuditLog
3. Wire draw AI review into DrawRequest approval flow
4. Add compliance status check to account activation
5. Create compliance history/run list view for accounts