# 03 — Backend Analysis: NPPRC-DRES

## 1. Backend Architecture

The NPPRC-DRES backend follows a **Next.js 16 App Router** architecture with three distinct code layers:

1. **Server Actions** (`src/server/actions/`) — Direct form submissions and data mutations called from client components with `"use server"` directive. These are the primary mutation layer.
2. **API Routes** (`src/app/api/`) — REST endpoints for TanStack Query fetches and Better Auth session handling.
3. **Business Services** (`src/server/services/`) — Core logic that encapsulates database operations, validation, and business rules. Called by Server Actions and API routes.

All data access goes through **Drizzle ORM** (`drizzle-orm`) with a Neon PostgreSQL pool (`@neondatabase/serverless`). The database client is created in `src/lib/db/index.ts`:

```ts
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool });
```

Schema is defined in `src/lib/db/schema/` and consists of:
- `auth-schema.ts` — Better Auth managed tables (`user`, `session`, `account`, `verification`)
- `business-schema.ts` — Application data tables (`farmers`, `crops`, `diseases`, `disease_reports`, `samples`, `lab_results`, etc.)

Relations are defined in `src/lib/db/schema/schema.ts` via `defineRelations()`.

## 2. API Routes and HTTP Methods

| Endpoint | HTTP Methods | Purpose | Authentication | Authorization |
|---|---|---|---|---|
| `/api/reports` | GET, POST | List/create reports | Session checked via `getSession()` | District/farmer scope enforced in service layer |
| `/api/reports/[id]` | GET, PATCH | Report detail/update | Session checked | Own/district/admin scope |
| `/api/farmers` | GET, POST | List/create farmers | Session checked | Office/admin only for POST |
| `/api/farmers/[id]` | GET, PATCH | Farmer detail/update | Session checked | Own/district/admin |
| `/api/farmers/[id]/link-user` | POST | Link user to farmer | Session checked | Office/admin only |
| `/api/me` | GET, PATCH | Current user profile | Session checked | Owner always |
| `/api/reference/*` | GET, POST | Reference data browse/create | Session checked | Admin/scientist for POST |
| `/api/auth/[...all]` | GET, POST | Better Auth session handling | Built-in to Better Auth | N/A |
| `/api/upload-auth` | GET | ImageKit upload auth params | Public (no auth check) | N/A |
| `/api/admin/*` | GET, POST, PATCH, DELETE | Admin CRUD operations | `authorizeRoles('admin')` | Admin only |
| `/api/admin/staff/[id]` | PATCH, DELETE, POST | Staff update/deactivate/reactivate | `authorizeRoles('admin')` | Admin only |

### API Error Handling
All API routes use the same pattern:
```ts
try {
  const session = await getSession();
  if (!session?.user) return handleApiError(new Error("UNAUTHORIZED"));
  // ... business logic
} catch (error) {
  return handleApiError(error);
}
```

Error formatter `handleApiError` in `src/server/actions/http.ts` maps error messages to structured JSON responses with appropriate HTTP status codes (400, 401, 403, 404, 409, 500).

## 3. Server Actions

Server Actions are the primary mutation interface between the UI and backend. Each begins with `"use server"` and follows a pattern of session validation → Zod schema validation → service call → revalidation.

### Key Server Actions

#### `src/server/actions/reports.ts`
- `submitReportAction(formData)` — Validates form via `submitReportFormSchema`, calls `submitReport()` service, revalidates `/reports`.
- `listReportsAction(formData)` — Parses report filters, calls `getYourReportList()`.

#### `src/server/actions/farmers.ts`
- `registerFarmerAction(formData)` — Validates farmer registration schema, calls `registerFarmer()` service with `registeredBy: user.id`, revalidates `/farmers`.
- `listFarmersAction(filters)` — Validates session, delegates to `listFarmers()`.
- `getFarmerAction(farmerId)` — Fetches single farmer with authorization.
- `updateFarmerAction(farmerId, formData)` — Validates profile update schema, calls `updateFarmer()`.
- `linkUserToFarmerAction(farmerId, userId)` — Validates session + role, calls `linkUserToFarmer()`.

#### `src/server/actions/admin.ts`
- `listStaffAction(formData)` — Lists staff with optional filters.
- `createStaffAction(formData)` — Admin only; validates staff schema, calls `createStaff()` which creates Better Auth user + staff profile + role.
- `updateStaffAction(userId, formData)` — Admin only; updates staff role/district/office.
- `deactivateStaffAction(userId)` — Admin only; bans user via Better Auth admin API.
- `reactivateStaffAction(userId)` — Admin only; un-bans user.
- `resetStaffPasswordAction(userId, formData)` — Admin only; resets password.
- `createDistrictAction(formData)`, `createMunicipalityAction`, `createCropAction`, `createDiseaseAction` — Admin-only reference data creation.

#### `src/server/actions/references.ts`
- `createCropAction`, `createDiseaseAction`, `createOfficeAction`, `createMunicipalityAction` — Admin/scientist authorized; validates input schema, inserts into DB.

#### `src/server/actions/http.ts`
- `handleApiError(error)` — Maps Zod errors and known error messages to structured JSON responses.
- `createApiResponse(data, pagination?, status?)` — Standardized success response.

## 4. Business Logic and Service Layers

### Service Layer Files

| File | Key Exported Functions |
|---|---|
| `src/server/services/report.ts` | `submitReport()`, `listReports()`, `getReport()`, `updateReport()`, `getYourReportList()`, `getAllReports()`, `getUnreviewedReport()`, `getResultsAwaitingRelease()` |
| `src/server/services/farmer.ts` | `registerFarmer()`, `getFarmer()`, `updateFarmer()`, `linkUserToFarmer()`, `listFarmers()` |
| `src/server/services/admin.ts` | `listStaff()`, `createStaff()`, `updateStaff()`, `deactivateStaff()`, `reactivateStaff()`, `resetStaffPassword()`, `createDistrict()`, `createMunicipality()`, `createCrop()`, `createDisease()`, `createOffice()` |
| `src/server/services/references.ts` | `getCrops()`, `getDistricts()`, `getMunicipalities()`, `getDisease()`, `getDiseaseByCrop()`, `searchAgriOffices()`, `createMunicipality()`, `createOffice()`, `createCrop()`, `createDisease()`, `createCropDisease()` |
| `src/server/services/query.ts` (implied) | Query management services |

### Core Business Rules Enforced in Services

#### Report Lifecycle (`src/server/services/report.ts`)
- **`submitReport()`**: Validates farmer profile exists if role is farmer, checks district scope for office, inserts `disease_reports` with status `"submitted"`, generates `reportCode` via `generateReportCode()`, inserts photo metadata into `reportPhotos`.
- **`updateReport()`**: Enforces `isValidReportTransition()` from `src/server/rules/report-transitions.ts`. Field-level role authorization via `FIELD_ROLES` map and `canEditField()`. Supports status transitions: `submitted` → `under_review` → `sample_requested` → `resolved` → `closed`. Allows `resolved` without sample if advice sufficient.
- **`getReport()`**: Checks viewer authorization. Farmers can only see their own reports (`createdBy === session.user.id`). Office users are district-scoped. Scientists/admins see all. Loads associated photos, lab results (if resolved), and assignee info.

#### Farmer Management (`src/server/services/farmer.ts`)
- **`registerFarmer()`**: Enforces phone uniqueness (`PHONE_EXISTS` error). Validates office role + district scope (`FORBIDDEN_DISTRICT`). Inserts farmer record with `status: "active"`, `smsOptIn: true` default, and `registeredBy: office userId`. **Important**: New farmer profiles are created with `userId: null` — they cannot log in until `linkUserToFarmer()` is called.
- **`linkUserToFarmer()`**: Admin/office can link a login user to an existing farmer. Checks: user not already linked to another farmer, farmer not already has a different user linked. On success, inserts `userRoles` with `"farmer"` role.
- **`updateFarmer()`**: Enforces district scoping for office users. Farmer can only edit allowed fields (`fullName`, `phone`, `municipalityId`, `wardNo`, `language`, `smsOptIn`). Phone uniqueness re-checked.
- **`getFarmer()`**: Authorization: farmer sees only own record (`f.userId === requesterId`). Office sees farmers in their district. Scientist/admin sees all.

#### Reference Data (`src/server/services/references.ts`)
- `getCrops()`, `getDistricts()`, `getMunicipalities()` — Public browseable; no auth check in service (auth checked at API route level).
- `createMunicipality()`, `createOffice()`, `createCrop()`, `createDisease()` — Require `authorizeReference()` which checks for `"admin"` or `"scientist"` role.
- `createCropDisease()` — Links crops to diseases; admin/scientist only.

#### Admin Services (`src/server/services/admin.ts`)
- `listStaff()` — District/scoped listing for office; all records for scientist/admin.
- `createStaff()` — Creates Better Auth user + assigns role + creates staff profile. Sets `mustChangePassword: true` in user data.
- `updateStaff()` — Updates `userRoles` and `staffProfiles` (districtId, officeId, designation).
- `deactivateStaff()/reactivateStaff()` — Calls Better Auth admin APIs (`banUser`, `unbanUser`).
- `resetStaffPassword()` — Calls Better Auth admin `setUserPassword()`.
- Reference data CRUD (`createDistrict()`, `createMunicipality()`, `createCrop()`, `createDisease()`, `createOffice()`) — All require `authorizeAdmin()`.

## 5. Authentication Implementation

### Better Auth Configuration (`src/lib/auth.ts`)
```ts
export const auth = betterAuth({
  appName: "NPPRC-DRES",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.NEXT_PUBLIC_APP_URL],
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  rateLimit: {
    enabled: true,
    customRules: {
      "/phone-number/send-otp": { window: 60, max: 1 },
      "/phone-number/verify": { window: 60, max: 5 },
      "/phone-number/request-password-reset": { window: 300, max: 3 },
    },
  },
  plugins: [
    phoneNumber({
      otpLength: 6,
      expiresIn: 300,
      allowedAttempts: 3,
      phoneNumberValidator: (value) => /^\+9779[678]\d{8}$/.test(value),
      requireVerification: true,
      signUpOnVerification: {
        getTempEmail: (phone) => `${phone.replace("+", "")}@phone.npprc.invalid`,
        getTempName: (phone) => phone,
      },
      callbackOnVerification: async ({ phoneNumber: phone, user }) => {
        await db.update(farmers).set({ userId: user.id }).where(and(eq(farmers.phone, phone), isNull(farmers.userId)));
      },
    }),
    admin(),
  ],
});
```

### OTP/SMS Workflow
1. User submits phone number on login page → `authClient.phoneNumber.sendOtp()` → Better Auth internal flow.
2. `src/server/sms/otp.ts` determines provider: `process.env.SMS_PROVIDER === "twilio"` ? "twilio" : "console".
3. **Console provider** (default in development): Logs OTP to console `[OTP:dev] phone -> code`. Returns undefined (no error).
4. **Twilio provider**: Requires `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` env vars. Calls `twilio().verify.v2.services(SERVICE_SID).verifications.create({ to: phoneNumber, channel: "sms" })`.
5. User enters OTP → `authClient.phoneNumber.verify()` → Better Auth verifies.
6. On successful phone verification, `callbackOnVerification` fires: updates `farmers.userId` = verified user's id if phone matches an existing farmer record with `userId IS NULL`.

### Session Management
- Better Auth issues an HTTP-only session cookie on sign-in.
- `src/lib/auth/session.ts` provides helpers: `getSession()`, `getRoles()`, `getDistrictScope()`, `requireRole()`, `authorizeRoles()`.
- Session is validated on every API route change via the proxy (`src/proxy.ts`).

## 6. Authorization and RBAC

### Role Definitions (`src/lib/permissions.ts` documented, `src/lib/auth/session.ts` implemented)
Roles: `farmer`, `office`, `lab`, `scientist`, `info`, `admin`.

### Permission Matrix (from `src/lib/permissions.ts` documented, enforced in code)
| Capability | farmer | office | lab | scientist | info | admin |
|---|---|---|---|---|---|---|
| report:submit | own | district | - | - | - | - |
| report:view | own | district | ✓ | ✓ | - | ✓ |
| sample:register | - | - | ✓ | ✓ | - | - |
| result:verify-release | - | - | - | ✓ | - | - |
| alert:publish | - | - | - | ✓ | - | - |
| admin:users | - | - | - | - | - | ✓ |

### Authorization Functions (from `src/lib/auth/session.ts`)
- `requireRole(role)`: Throws redirect to `/login` if not authenticated, or `/forbidden` if role missing.
- `requireAdmin()`: Calls `requireRole("admin")`.
- `requireDistrictScope(userId, targetDistrictId)`: If user has `"office"` role, checks `staff_profiles.districtId` matches `targetDistrictId`. Throws `FORBIDDEN_DISTRICT` if mismatch. Non-office roles (farmer, scientist, admin) bypass this check entirely.
- `authorizeRoles(checkRole)`: Returns `{ authorized: true/false, user, roles }` or `{ status: 401/403 }`.

### District Scoping Logic
- **Office users** have a `staff_profile` with `districtId` and optionally `officeId`.
- All report/list/farmer queries for office users include a `WHERE districtId = (profile districtId)` clause.
- Scientists and admins have no district scope; they see all records across all districts.
- Farmers have no district scope; they can only see their own reports (`createdBy === session.user.id`).

## 7. Input Validation

All user input passes through Zod schemas defined in `src/server/validators/index.ts`. Key validation layers:

### Report Submission Validation
- `submitReportFormSchema`: Enforces cropId (positive int), symptomsText (min 1, max 2000), severity enum, observedOn (ISO date, not future), districtId (positive int), municipalityId, wardNo (1-100), latitude/lng mutual exclusivity, photos array max 6.
- `reportFiltersSchema`: Pagination, search, cropId, districtId, status, date range, requesterId, assigneeId.

### Farmer Validation
- `farmerRegistrationSchema`: fullName (max 120), phone (Nepal E.164 regex), districtId (positive int), municipalityId, wardNo (1-35), language ("ne"/"en"), smsOptIn (boolean).
- `profileUpdateSchema`: name, phone, districtId, municipalityId, wardNo, language, smsOptIn.

### Reference Data Validation
- Schemas for district, municipality, crop, disease, office creation.

### Lab Result Validation
- `labResultSchema`: diseaseId (optional int), findingText (max 10000), method (testType enum), recommendation (max 10000).

### Constraints Enforced at DB Level
- `ux_farmers_phone` unique index on `farmers.phone` (BR-01).
- `reportCode` unique on `disease_reports`.
- `sampleCode` unique on `samples`.
- Check constraints: `ward_no_range` (1-100), `lat_lng_together` (lat xor lng must both be null).
- `chk_results_release`: `releasedAt IS NULL OR verifiedAt IS NOT NULL`.

## 8. Error Handling

### Server-Side Error Classes
- **Zod Validation Errors**: Returned as 400 with `fields` object detailing which inputs failed.
- **Business Logic Errors**: Thrown as `Error` with specific messages (`"FORBIDDEN"`, `"FORBIDDEN_DISTRICT"`, `"NO_FARMER_PROFILE"`, `"CROP_NOT_FOUND"`, `"PHONE_EXISTS"`, `"USER_ALREADY_LINKED"`, `"FARMER_ALREADY_LINKED"`, `"NOT_FOUND"`, `"INVALID_TRANSITION"`, `"INVALID_ID"`).
- **Unauthorized**: `401` with `{ error: { code: "UNAUTHORIZED", message: "Authentication required" } }`.
- **Forbidden**: `403` with `{ error: { code: "FORBIDDEN", message: "Access forbidden" } }`.
- **Forbidden District**: `403` with `{ error: { code: "FORBIDDEN_DISTRICT", message: "Access forbidden: not in your district" } }`.
- **Not Found**: `404` with `{ error: { code: "NOT_FOUND", message: "Resource not found" } }`.
- **Internal Error**: `500` with `{ error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } }`.

### Error Propagation Flow
1. User submits form → Server Action → Zod `.safeParse()` or `.parse()`.
2. If validation fails → `handleApiError(parsed.error)` → 400 JSON response.
3. If business logic error → `throw new Error("MESSAGE")` → caught in API route → `handleApiError(error)` → appropriate status code.
4. If unexpected error → `console.error("API Error:", error)` → 500 JSON response.

## 9. Database Access

All database operations use Drizzle ORM `db` instance (`src/lib/db/index.ts`). Key patterns:

- **`db.insert(table).values(data)`**: Insert new records.
- **`db.update(table).set(data).where(condition)`**: Update existing records.
- **`db.delete(table).where(condition)`**: Delete records.
- **`db.select().from(table).where(condition)`**: Query records.
- **Transactions**: `db.transaction(async (tx) => { ... })` for atomic operations (e.g., report submission + photo insert).
- **Aliases**: `alias(user, "assignee")` for self-joins.
- **SQL functions**: `sql` template literals for custom expressions (count, concat, check constraints).

### Key Table Access Patterns (from `src/server/services/report.ts`)
- Reports: `diseaseReports` + left joins to `farmers`, `crops`, `districts`, `municipalities`, `reportPhotos`, `samples`, `labResults`, `user` (createdBy), `user` (assignee), `diseases`.
- Farmers: `farmers` + left joins to `districts`, `municipalities`, `user` (registeredBy).
- Staff: `user` + left joins to `staffProfiles`, `agriOffices`, `districts`.

### Sample Tracking DB Flow
```sql
-- samples table: sampleCode, status, reportId, farmerId, cropId, submittedBy, originDistrictId, originMuniId, lat/lng, collectedOn, dispatchedOn, receivedAt, receivedBy, testType, status, rejectionReason
-- sample_status_history: id, sampleId, oldStatus, newStatus, changedBy, note, changedAt
-- lab_results: id, sampleId (UNIQUE), diseaseId, findingText, method, recommendation, reportFile, enteredBy, verifiedBy, verifiedAt, releasedBy, releasedAt
```

## 10. External Integrations

### SMS / OTP (`src/server/sms/otp.ts`)
- **Provider selection**: `process.env.SMS_PROVIDER === "twilio"` ? "twilio" : "console".
- **Console mode** (default): Prints OTP to dev console, returns success without network call.
- **Twilio mode**: Requires three env vars. Uses `twilio(sid, token).verify.v2.services(serviceSid).verifications.create()` and `verificationChecks.create()`.

### File Storage (`src/server/storage.ts`)
- **ImageKit** SDK initialized with `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`.
- Upload auth params generated via `getClient().getAuthenticationParameters()`.
- Direct browser upload to ImageKit CDN.
- File info retrieval via `getFileDetails(fileId)`.

### Twilio Integration (partial)
- SMS provider is configurable but in development default is "console".
- Full Twilio integration requires env vars that are not set in the current environment (as seen from `.env.example`).

## 11. SMS and OTP Workflow

### OTP Send Flow
1. Login page → user enters phone → `authClient.phoneNumber.sendOtp({ phoneNumber: normalized })`.
2. Better Auth plugin's `sendOTP` → `src/server/sms/otp.ts` `sendOtp()`.
3. If `SMS_PROVIDER === "console"`: `console.log("[OTP:dev] phone -> code")`; return.
4. If `SMS_PROVIDER === "twilio"`: call Twilio API to send SMS verification code.
5. User receives SMS (or sees console output in dev).
6. User enters OTP → `authClient.phoneNumber.verify({ phoneNumber: normalized, code: otp })`.
7. Better Auth verifies → on success, `callbackOnVerification` updates `farmers.userId`.

### Sample Registration & Status Updates
- Lab staff register samples via sample registration form → inserts `samples` table with status `"registered"`.
- Status transitions enforced via `isValidTransition()` in `src/server/rules/sample-transitions.ts`.
- Status change API endpoints (not fully inspected but implied by service layer) call `updateSampleStatus()` which validates transition and inserts into `sample_status_history`.

### Result Verification & Release
- Scientist verifies lab results → `POST /api/samples/[id]/result/verify`.
- Scientist releases results → `POST /api/samples/[id]/result/release`.
- On release: `labResults.released_at = now()`, `labResults.releasedBy = scientistUserId`.

## 12. Image Storage

- **Provider**: ImageKit CDN.
- **Upload flow**: Client compresses → requests upload auth from `/api/upload-auth` → uploads directly to ImageKit → server stores `fileId` + `url` in `reportPhotos` table.
- **Constraints**: Max 5 photos per report, max 5 MB per photo.
- **Storage key pattern**: `/reports/{reportCode}/photo-{index}.{ext}` (generated via `storage.generateFinalStorageKey()`).

## 13. Report Management

### Report Lifecycle
1. **Submission**: Farmer/office submits report → status `"submitted"`, reportCode generated (`RPT-YYYY-NNNNNN`).
2. **Scientist Review**: Scientist views report → PATCH status to `"under_review"` or `"sample_requested"`.
3. **Sample Requested**: If lab sample needed, status → `"sample_requested"`.
4. **Sample Processing**: Lab registers sample → tracks through `registered` → `in_transit` → `received` → `testing` → `result_ready`.
5. **Result Release**: Scientist verifies and releases → `lab_results` entry created with `released_at`, disease ID, finding text, recommendation.
6. **Report Closure**: Report status → `"resolved"` → `"closed"`.

### Report Update Authorizations
- **Farmer**: Can only edit own reports; limited fields.
- **Office**: Can edit reports in their district; can update status and assignedTo.
- **Scientist/Admin**: Full access to all fields including status, severity, assignedTo, suspectedDiseaseId, resolutionNote.

## 14. Sample Tracking

### Sample Status Transitions (SRS 5.1)
```
registered → in_transit, received, rejected
in_transit → received, rejected
received → testing, rejected
testing → result_ready, rejected
result_ready → released, testing
released → (final)
rejected → (final)
```

### Sample Registration
1. Lab staff registers sample via form → inserts `samples` with `status: "registered"`, links to `reportId` and `farmerId`.
2. Sample code generated: `SMP-YYYY-NNNNNN`.

### Sample Transit
- `registered` → `in_transit`: Sample dispatched to lab.
- `in_transit` → `received`: Lab receives sample.
- `received` → `testing`: Sample begins testing.

### Laboratory Testing
- `testing` → `result_ready`: Lab completes test, enters findings.

### Result Verification & Release
- `result_ready` → `released`: Scientist verifies findings, sets `lab_results.released_at`.
- `result_ready` → `rejected`: Lab marks sample rejected.

## 15. Laboratory Result Management

### Lab Result Entry
- One `lab_results` row per `sample_id` (unique constraint).
- Fields: `sampleId`, `diseaseId`, `findingText`, `method`, `recommendation`, `reportFile`, `enteredBy`, `verifiedBy`, `verifiedAt`, `releasedBy`, `releasedAt`.

### Verification Workflow
1. Scientist reviews report + sample findings.
2. Calls `POST /api/samples/[id]/result/verify` → marks result as verified (`verifiedAt` populated, `verifiedBy` = scientist id).
3. Scientist then releases result → `POST /api/samples/[id]/result/release` → sets `releasedAt = now()`, `releasedBy = scientist id`.

### Result Visibility
- Farmer can see released result in `/reports/[id]` page when `releasedResult` is populated.
- `releasedResult` contains: `findingText`, `recommendation`, `releasedAt`, `diseaseNameEn`.

## 16. Admin and Reference-Data Management

### Admin Capabilities
- Create/manage districts, municipalities, crops, diseases, agricultural offices.
- Create and manage staff accounts (users with roles).
- Ban/unban staff users.
- Manage farmer records (link/unlink user accounts).

### Reference Data Tables
- `districts`: district_id (PK), nameEn, nameNe, province.
- `municipalities`: municipality_id (PK), districtId FK, nameEn, nameNe, type.
- `agri_offices`: office_id (PK), name, level FK, districtId FK, municipalityId FK, phone, whatsappNo, email, address, isActive.
- `crops`: crop_id (PK), nameEn, nameNe, scientificName, category, season, isActive.
- `diseases`: disease_id (PK), nameEn, nameNe, pathogenName, pathogenType enum, symptoms, treatment, content (jsonb), isActive.
- `crop_diseases`: composite PK (cropId, diseaseId), description.

### Admin API Routes
- `POST /api/admin/reference/crops` / `diseases` / `districts` / `municipalities` / `offices` — Create new reference entry.
- `PATCH /api/admin/reference/:entity/:id` — Update reference entry.
- `GET /api/admin/staff` / `[id]` — Staff CRUD.
- `POST /api/admin/users/new/farmer` / `/admin/users` — Farmer/user management.
