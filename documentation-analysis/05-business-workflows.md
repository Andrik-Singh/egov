# 05 — Business Workflows: NPPRC-DRES

This document traces the actual implementation of core business workflows in NPPRC-DRES, based on source-code inspection.

## 1. User Registration and Authentication

### Workflow: Farmer Sign-Up (Phone OTP Flow)

**Actors**: Prospective farmer → Better Auth system → Office staff (who links account later) → System.

**Step-by-Step Sequence**:
1. Farmer navigates to "/login" and selects "Phone" tab.
2. Farmer enters Nepal mobile number (normalized to "+9779XXXXXXX" format).
3. System validates format via `nepalPhoneSchema` regex: `^\+9779[678]\d{8}$`.
4. `authClient.phoneNumber.sendOtp({ phoneNumber: normalized })` triggers Better Auth phone plugin.
5. `src/server/sms/otp.ts` `sendOtp()`:
   - If `SMS_PROVIDER === "console"` (dev): prints `[OTP:dev] phone -> code` to console; OTP "sent" immediately.
   - If `SMS_PROVIDER === "twilio"`: calls Twilio Verify API `verifications.create({ to: phoneNumber, channel: "sms" })`.
6. Farmer receives OTP (via SMS or sees console output).
7. Farmer enters OTP in login form → `authClient.phoneNumber.verify({ phoneNumber: normalized, code: otp })`.
8. Better Auth verifies OTP → on success, `callbackOnVerification` fires:
   ```
   callbackOnVerification: async ({ phoneNumber: phone, user }) => {
     await db.update(farmers).set({ userId: user.id })
       .where(and(eq(farmers.phone, phone), isNull(farmers.userId)));
   },
   ```
   - If a farmer record exists with matching phone and `userId IS NULL`, it sets `userId` = verified user's id.
   - This links the login account to the farmer profile, enabling login.

**Database Tables Affected**: `user` (new row), `verification` (OTP token), `farmers` (userId updated).

**Failure Cases**:
- Phone number format invalid → `validation.phone` error shown.
- OTP expired (300s) or 3 attempts exceeded → error `auth.otpMaxAttempts` / `auth.otpInvalid`.
- Phone already registered to another account → `PHONE_EXISTS` error (409).
- Verification fails after 3 attempts → account locked temporarily.

## 2. Farmer Registration

### Workflow: Office-Assisted Farmer Registration

**Actors**: Office staff (logged in) → System → Farmer record → Linked user (optional).

**Step-by-Step Sequence**:
1. Office staff navigates to "/farmers" or "/admin/users/new/farmer".
2. Staff fills farmer form: fullName, phone (Nepal E.164), district, municipality, wardNo, language, smsOptIn.
3. Form validates via `farmerRegistrationSchema` (phone regex, required fields).
4. `registerFarmerAction` → `registerFarmer()` service called with `{..., registeredBy: user.id}`.
5. **Phone uniqueness check**: `db.select({ id: farmers.id }.from(farmers).where(eq(farmers.phone, data.phone))` → if exists, throw `PHONE_EXISTS`.
6. **Role + district scope validation**:
   - Verify `registeredBy` user has `"office"` or `"admin"` role via `getRoles()`.
   - If office (not admin): query `staff_profiles` for the registering user's `districtId`.
   - If profile missing or district mismatch → throw `FORBIDDEN_DISTRICT`.
   - If `profile.districtId !== data.districtId` → throw `FORBIDDEN_DISTRICT`.
7. **Insert farmer record**:
   ```
   await db.insert(farmers).values({
     fullName: data.fullName,
     phone: data.phone,
     districtId: data.districtId,
     municipalityId: data.municipalityId,
     wardNo: data.wardNo,
     language: data.language ?? "ne",
     smsOptIn: data.smsOptIn ?? true,
     registeredBy: data.registeredBy,
     status: "active",
   });
   ```
   - New farmer gets `userId: null` (cannot log in yet).
   - `smsOptIn` defaults to `true`.
8. Revalidate "/farmers" list.

**Database Tables Affected**: `farmers` (new row), `user_roles` (optionally inserted later via `linkUserToFarmer`).

**Authorization**: 
- Office: must be in their own district (BR-04).
- Admin: can register farmers in any district.

**Failure Cases**:
- Phone already registered → `PHONE_EXISTS`.
- Office staff trying to register farmer outside their district → `FORBIDDEN_DISTRICT`.
- Non-office/non-admin user attempting registration → `FORBIDDEN`.

## 3. Farmer Account Linking

### Workflow: Link User Login to Farmer Profile

**Actors**: Office staff or admin → System → Existing farmer profile + Login user.

**Step-by-Step Sequence**:
1. Office staff/admin navigates to "/farmers/[id]/link-user" or calls action.
2. System validates session + role: must have `"office"` or `"admin"`.
3. Farmer record retrieved via `getFarmer(requesterId, farmerId)`.
4. **Checks**:
   - If farmer already has `userId` set (linked to another user) → throw `FARMER_ALREADY_LINKED`.
   - If the login user (`session.user.id`) already has a farmer profile → throw `USER_ALREADY_LINKED`.
5. **District scope check** (office only): `requireDistrictScope(requesterId, farmer.districtId)` — office can only link farmers they registered.
6. **Link user to farmer**:
   ```
   await db.update(farmers).set({ userId }).where(eq(farmers.id, farmerId));
   await db.insert(userRoles).values({ userId, roles: "farmer" }).onConflictDoNothing();
   ```
   - Sets `farmers.userId` = login user's id.
   - Inserts `userRoles` row with role `"farmer"`.
   - User can now log in via email/password or OTP.

**Database Tables Affected**: `farmers` (userId updated), `user_roles` (new row).

**Failure Cases**:
- Farmer already linked → `FARMER_ALREADY_LINKED`.
- User already linked to another farmer → `USER_ALREADY_LINKED`.
- Office staff trying to link a farmer outside their district → `FORBIDDEN_DISTRICT`.

## 4. Disease Report Submission

### Workflow: Farmer/Office Submits Disease Report

**Actors**: Farmer or office staff → Form → System → Scientist/lab.

**Step-by-Step Sequence**:
1. Authenticated user (farmer or office) navigates to "/reports/new".
2. Form pre-fetches crops, diseases, districts, municipalities from reference services.
3. User fills form: crop selection, suspected disease (optional), symptoms text, severity, observed date, district/municipality/ward, GPS coordinates (lat/lng, one required), up to 5 photos.
4. Photos compressed client-side (max 1920px, quality 0.8).
5. `submitReportAction(formData)` called.
6. **Validation**:
   - Zod `submitReportFormSchema` parse: cropId (positive int), symptomsText (min 1, max 2000), severity enum, observedOn (ISO date, not future), districtId (positive int), photos max 6, lat/lng mutual exclusivity.
   - Session checked: `getSession()` → if no user, 401.
   - Role check: `isFarmer && !isAdmin` → fetch farmer profile (`farmers` table `userId` must match `session.user.id`). `isOffice && !isAdmin` → `requireDistrictScope(requesterId, data.districtId)`.
7. **DB Transaction** (`src/server/services/report.ts` `submitReport()`):
   - `db.insert(diseaseReports).values({..., status: "submitted", createdBy: requesterId})` → returns new `reportId`.
   - `generateReportCode(reportId)` → `RPT-YYYY-NNNNNN` format.
   - Update report row with generated `reportCode`.
   - If photos provided → `db.insert(reportPhotos).values(...)` for each photo (fileId, url, caption, reportId).
8. Revalidate "/reports" list page.
9. Return `{ reportId, reportCode }` to UI.

**Database Tables Affected**: `disease_reports` (new row + reportCode update), `reportPhotos` (new rows if photos).

**Authorization**: 
- Farmer: must have linked farmer profile (`farmers.userId === session.user.id`).
- Office: must be in the report's district scope.
- Admin: unrestricted.

**Failure Cases**:
- Validation errors (Zod) → 400 with field errors.
- Farmer without farmer profile → `NO_FARMER_PROFILE` error.
- Office in wrong district → `FORBIDDEN_DISTRICT`.
- Unauthenticated → `UNAUTHORIZED` (401).

## 5. Report Review by Scientists

### Workflow: Scientist Reviews and Updates Report Status

**Actors**: Scientist (logged in) → Report list → Report detail → Status update → System.

**Step-by-Step Sequence**:
1. Scientist navigates to "/scientist" → sees "Reports awaiting review" card with count + list.
2. Scientist clicks on a report → "/reports/[id]" detail page.
3. Scientist views report details + can PATCH status/fields.
4. `updateReport({ reportId, rawData })` called with partial data:
   - Allowed fields depend on role (via `canEditField(role, field)`):
     - `status`: allowed for `[scientist, admin, office]`.
     - `severity`: allowed for `[scientist, admin]`.
     - `assignedTo`: allowed for `[scientist, admin, office]`.
     - `suspectedDiseaseId`: allowed for `[scientist, admin, office]`.
     - `resolutionNote`: allowed for `[scientist, admin, office]`.
5. **Status transition validation**: `isValidReportTransition(current.status, newStatus)` from `src/server/rules/report-transitions.ts`:
   - `submitted` → `under_review` ✓
   - `submitted` → `sample_requested` ✗ (not allowed directly; must go `under_review` first)
   - `under_review` → `sample_requested` ✓
   - `under_review` → `resolved` ✓ (advice-only, no sample needed)
   - `sample_requested` → `resolved` ✓
   - `resolved` → `closed` ✓
6. If transition invalid → throw `INVALID_TRANSITION` (409).
7. If `changes.status` set and `!assigneeAfter && changes.status !== "submitted"` → error: "Choose a scientist to move forward".
8. If `changes.assignedTo` set and `assignedTo !== current.assigneeId` and `current.status !== "under_review"` and transition to `under_review` is valid → auto-set status to `under_review`.
9. `db.update(diseaseReports).set(changes).where(and(eq(diseaseReports.id, reportId), sameStatus))`.
10. Revalidate "/reports" and "/reports/[id]".

**Database Tables Affected**: `disease_reports` (status, assignedTo, severity, suspectedDiseaseId, resolutionNote updated).

**Authorization**: Scientist/admin can update any report. Office can only update reports in their district.

**Failure Cases**:
- Invalid status transition → `INVALID_TRANSITION` (409).
- Attempting to move from `closed` → any status → blocked (terminal status).
- Office updating fields outside allowed set → `FORBIDDEN`.
- Report not found or changed during save → "Report not found, or it changed while saving".

## 6. Sample Registration

### Workflow: Laboratory Registers a Physical Sample

**Actors**: Lab staff (logged in) → Sample form → System → Report linkage.

**Step-by-Step Sequence**:
1. Lab staff navigates to sample registration (UI not fully inspected but implied by "/lab" dashboard "Incoming Samples" empty state and workflow).
2. Form collects: reportId (link to disease report), farmerId (optional), cropId, origin district/municipality, GPS coordinates (lat/lng), collected date, test type (conventional/molecular/both).
3. Form validates via `sampleRegistrationSchema` (from `src/server/validators/index.ts`).
4. `db.insert(samples).values({...})` with:
   - `sampleCode` generated via `generateSampleCode(identityValue)` → `SMP-YYYY-NNNNNN`.
   - `status: "registered"` (default).
   - `testType` from form.
   - `submittedBy` = lab staff user id.
   - `originDistrictId`, `originMuniId` from form.
   - `reportId` FK to disease reports.
   - `farmerId` FK to farmers (optional).
   - `collectedOn` = timestamp.
5. Return sample ID and code to UI.

**Database Tables Affected**: `samples` (new row), `sample_status_history` (optionally first entry).

**Authorization**: Lab or scientist role required (enforced at API route / server action level).

**Failure Cases**:
- Invalid reportId or farmerId → `NOT_FOUND`.
- Missing required fields (cropId, originDistrictId, collectedOn) → Zod validation error.

## 7. Sample Transportation and Reception

### Workflow: Lab Tracks Sample in Transit

**Actors**: Lab staff → System → Sample status update.

**Step-by-Step Sequence**:
1. Lab staff views incoming samples list.
2. Staff updates sample status to move it forward in the pipeline.
3. Status transition called (e.g., `registered` → `in_transit` or `received`).
4. Validation via `isValidTransition(from, to)` from `src/server/rules/sample-transitions.ts`:
   - `registered` → `in_transit`, `received`, `rejected` ✓
   - `registered` → `testing` ✗ (not allowed)
5. If valid, `db.update(samples).set({ status: newStatus, ... }).where(eq(samples.id, sampleId))`.
6. Insert audit trail: `db.insert(sample_status_history).values({ sampleId, oldStatus: oldStatus, newStatus: newStatus, changedBy: userId, note })`.
7. Revalidate sample lists.

**Database Tables Affected**: `samples` (status updated), `sample_status_history` (new audit row).

**Transition Matrix** (from `src/server/rules/sample-transitions.ts`):
```
registered        → in_transit, received, rejected
in_transit        → received, rejected
received          → testing, rejected
testing           → result_ready, rejected
result_ready      → released, testing
released          → (terminal)
rejected          → (terminal)
```

**Failure Cases**:
- Invalid transition → behavior depends on implementation; likely error thrown or status ignored.
- Sample already in terminal state (`released`/`rejected`) → no further transitions allowed.

## 8. Laboratory Testing

### Workflow: Lab Performs Diagnostic Test

**Actors**: Lab staff → Sample → Test execution → System.

**Step-by-Step Sequence**:
1. Sample is in `testing` status (having transitioned from `received`).
2. Lab performs conventional or molecular test (external process not modeled in software).
3. Lab enters test result via form or API:
   - `POST /api/samples/[id]/result` or server action with `labResultSchema`:
     - `diseaseId` (integer, optional — if already identified).
     - `findingText` (string, max 10000 chars).
     - `method` (testType enum: conventional/molecular/both).
     - `recommendation` (optional string, max 10000).
4. On result entry:
   - `db.update(samples).set({ status: "result_ready" }).where(eq(samples.id, sampleId))`.
   - `db.insert(lab_results).values({ sampleId, diseaseId, findingText, method, recommendation, enteredBy: userId })`.
   - `verifiedBy` and `verifiedAt` left null until scientist verification.

**Database Tables Affected**: `samples` (status → `result_ready`), `lab_results` (new row, sampleId unique constraint).

**Authorization**: Lab staff can enter results; scientist must verify/release.

**Failure Cases**:
- Entering result for already-released sample → error or ignored.
- Missing findingText → Zod validation error (nonEmptyString).

## 9. Result Submission and Verification

### Workflow: Scientist Verifies and Releases Laboratory Result

**Actors**: Scientist (logged in) → Results awaiting release list → Select result → Verify → Release → Farmer sees result.

**Step-by-Step Sequence**:
1. Scientist navigates to "/scientist" → sees "Results awaiting release" card with count + list of reports with `status: "resolved"` and `lab_results.released_at IS NULL`.
2. Scientist clicks on a result → views report detail + sample finding.
3. Scientist clicks "Verify" → calls verification API/action:
   - Updates `lab_results.verifiedBy = scientistUserId`, `lab_results.verifiedAt = now()`.
   - Updates `samples.status` → `"result_ready"` (if not already).
4. Scientist clicks "Release" → calls release API/action:
   - Sets `lab_results.releasedAt = now()`, `lab_results.releasedBy = scientistUserId`.
   - This triggers the DB check constraint `chk_results_release`: `releasedAt IS NULL OR verifiedAt IS NOT NULL` → satisfied because just verified.
   - Farmer can now see result in "/reports/[id]".
5. Relevant paths revalidated: "/reports/[id]", "/scientist".

**Database Tables Affected**: `lab_results` (verifiedAt, releasedAt, verifiedBy, releasedBy updated), `samples` (status may stay `result_ready` or transition).

**Authorization**: Scientist role only (`requireRole("scientist")` in `getResultsAwaitingRelease` and release actions).

**Failure Cases**:
- Scientist trying to release without prior verification → DB constraint check fails (`chk_results_release`: `releasedAt IS NULL OR verifiedAt IS NOT NULL`).
- Trying to release already-released result → `releasedAt` already set; behavior depends on implementation (likely idempotent or error).
- Non-scientist attempting verification/release → `FORBIDDEN` (403).

## 10. Farmer Viewing Released Results

### Workflow: Farmer Views Report with Released Lab Result

**Actors**: Farmer (logged in) → Report detail page → System.

**Step-by-Step Sequence**:
1. Farmer navigates to "/reports/[id]" or sees report in "/my" dashboard.
2. `getReport(reportId)` fetches report detail + associated data.
3. Page checks `report.releasedResult`:
   - If `releasedResult IS NOT NULL` → show alert banner with finding text, recommendation, release date, and disease name.
   - If `releasedResult IS NULL` → show "No result yet" message.
4. Farmer can see full report details (symptoms, photos, location) regardless of result status.

**Database Tables Affected**: None (read-only view).

**Visibility Rule**: 
- `releasedResult` is populated when scientist releases result (`lab_results.released_at IS NOT NULL`).
- Farmer can see report but only gets finding text/recommendation after release.

**Failure Cases**:
- Farmer viewing another farmer's report without ownership → `FORBIDDEN` (enforced in `getReport()` service).

## 11. Early-Warning Publication

### Workflow: Scientist Publishes Early Warning/Advisory

**Actors**: Scientist → Notice/Advisory creation form → System → SMS/ Web dissemination.

**Step-by-Step Sequence** (partially verified from code):
1. Scientist navigates to notice creation UI (implied by `noticeCreateSchema` in `src/server/validators/index.ts` and `src/app/reference/` routes).
2. Form fields: type (notice/advisory/early_warning), title (max 200), body (max 10000), cropId (optional), districtId (optional), severity (info/watch/warning), publishAt (optional date), expiresAt (optional date), sendSms (boolean).
3. Validation via `noticeCreateSchema` Zod schema.
4. On submit: service inserts notice/advisory/early_warning record (table not explicitly inspected but implied by `noticeCreateSchema` and API routes).
5. If `sendSms: true` → SMS queued to opt-in farmers (`farmers.sms_opt_in = true`).
6. Early warning visible on reference/advisories page and potentially broadcast.

**Database Tables Affected**: Implied notice/advisory table (not fully inspected; schema has `noticeCreateSchema` but no explicit table seen in schema files; may be part of future expansion or separate system).

**Authorization**: Scientist role required for creation (implied by `authorizeReference()` in references service which checks for admin or scientist).

**Failure Cases**:
- Missing required fields → Zod validation error.
- SMS send without `sms_opt_in` → filtered out by SMS queue (BR-07 documented but implementation paths not fully verified).

## 12. SMS Notifications

### Workflow: SMS Sent to Opt-In Farmers

**Actors**: System → Twilio/console → Farmer's phone.

**Step-by-Step Sequence** (from `src/server/sms/otp.ts` and `config.ts`):
1. Early warning or advisory creation with `sendSms: true`.
2. SMS service queries farmers with `smsOptIn: true` (from `farmers` table).
3. `sendOtp()` pattern adapted for bulk SMS:
   - If `SMS_PROVIDER === "console"`: `console.log("[OTP:dev] phone -> code")` for each farmer (development only).
   - If `SMS_PROVIDER === "twilio"`: `twilio().verify.v2.services(SID).verifications.create({ to: phoneNumber, channel: "sms" })` per farmer.
4. SMS delivered (or logged in dev).

**Database Tables Affected**: `farmers` (smsOptIn filter), potential `message_log` table (referenced in `backend.md` "Phase 2 feature pending").

**Constraints** (BR-07 from `backend.md`):
- SMS only sent to farmers with `smsOptIn: true`.
- Default `smsOptIn` when registering farmer: `true`.

**Failure Cases**:
- Twilio env vars missing → system falls back to console mode (no actual SMS sent).
- Farmer opts out (`smsOptIn: false`) → excluded from SMS queue.
- Development mode → OTPs printed to console only.

## 13. Staff Management

### Workflow: Admin Creates/Manages Staff Accounts

**Actors**: Admin → Staff creation form → System.

**Step-by-Step Sequence**:
1. Admin navigates to "/admin/users/staff/new".
2. Form: email, name, password, role (office/lab/scientist/admin), districtId (optional), officeId (optional), designation (optional).
3. Validation via `staffCreateSchema` Zod schema.
4. `createStaffAction` → `createStaff()` service:
   - `authorizeAdmin()` check first.
   - `auth.api.createUser({ email, password, name, role: "user" + mustChangePassword flag })` → creates Better Auth user.
   - `db.insert(staff_profiles).values({ userId, districtId, officeId })`.
   - `db.insert(userRoles).values({ userId, roles: data.role }).onConflictDoNothing()`.
5. New staff member can log in; forced to change password on next sign-in (set via `mustChangePassword: true`).

**Database Tables Affected**: `user` (new), `user_roles` (new), `staff_profiles` (new).

**Staff Update Workflow**:
- Admin views "/admin/users" list.
- Calls `updateStaffAction(userId, formData)` → validates schema → updates `userRoles` (role) and `staffProfiles` (districtId, officeId, designation).
- Password reset via `resetStaffPasswordAction(userId, formData)` → calls `auth.admin.setUserPassword({ userId, password: newPassword })`.

**Failure Cases**:
- Non-admin attempting staff actions → `FORBIDDEN` (403).
- Duplicate email → Better Auth error (unique constraint on `user.email`).
- Invalid role value → Zod schema validation error.

## 14. Reference Data Management

### Workflow: Admin Creates/Manages Districts, Municipalities, Crops, Diseases

**Actors**: Admin → Reference data forms → System.

**Step-by-Step Sequence** (per entity type):
1. Admin navigates to reference creation page (e.g., "/reference/new/crops").
2. Form validates via respective Zod schema (`cropCreateSchema`, `diseaseCreateSchema`, `districtCreateSchema`, `municipalityCreateSchema`).
3. `createCropAction`, `createDiseaseAction`, `createDistrictAction`, `createMunicipalityAction` server actions called.
4. Each action calls respective service function which:
   - `authorizeAdmin()` or `authorizeReference()` (checks for `"admin"` or `"scientist"` role).
   - Inserts into corresponding `diseases`/`crops`/`districts`/`municipalities` table.
   - Returns created record ID.

**Authorization**:
- `authorizeAdmin()`: Only `"admin"` role can create districts, offices, and manage staff.
- `authorizeReference()`: `"admin"` or `"scientist"` can create crops, diseases, municipalities, offices.

**Database Tables Affected**: respective reference tables.

**Constraint**: Municipality must belong to the specified district (`createMunicipality` validates `muni.districtId === input.districtId`).

**Failure Cases**:
- Non-authorized role → `FORBIDDEN` (403).
- Validation errors (e.g., duplicate district nameEn) → Zod/db error.
- Municipality/district dependency violations → e.g., creating municipality with districtId that doesn't exist.