# NPPRC-DRES Backend Function Mapping

This document shows how backend functions map across layers: **Services → Actions → API Routes**, with authorization and validation flow.

---

## 1. Farmer Profile & Registration (FR-01, BR-04, BR-06)

### Service Layer (`src/server/services/farmer.ts`)

| Function | Purpose | Authz | Validation | DB Operations |
|----------|---------|-------|------------|---------------|
| `registerFarmer(data)` | Office registers farmer without login | `requireRole("office")` + `requireDistrictScope` | `farmerRegistrationSchema` | `INSERT farmers` |
| `listFarmers(requesterId, filters)` | Paginated farmer list with district scoping | Role-based: office→district, scientist/admin→all | `paginationSchema` + filters | `SELECT` with joins |
| `getFarmer(requesterId, farmerId)` | Single farmer detail | Farmer→own, office→district, scientist/admin→all | - | `SELECT` with joins |
| `updateFarmer(requesterId, farmerId, data)` | Edit farmer profile | Farmer→allowed fields, office→district, admin→all | `profileUpdateSchema` | `UPDATE farmers` |
| `linkUserToFarmer(requesterId, farmerId, userId)` | Attach login to farmer (BR-06) | Admin or registering office only | - | `UPDATE farmers` + `INSERT user_roles` |

---

### Server Actions (`src/server/actions/farmers.ts`)

| Action | Calls Service | Authz | Revalidation |
|--------|--------------|-------|--------------|
| `registerFarmerAction(formData)` | `registerFarmer` | `requireAuth("office", "admin")` | `/farmers` |
| `listFarmersAction(filters)` | `listFarmers` | `getSession()` | - |
| `getFarmerAction(farmerId)` | `getFarmer` | `getSession()` | - |
| `updateFarmerAction(farmerId, formData)` | `updateFarmer` | `getSession()` | `/farmers`, `/farmers/:id`, `/profile` |
| `linkUserToFarmerAction(farmerId, userId)` | `linkUserToFarmer` | `requireAuth("office", "admin")` | `/farmers`, `/farmers/:id` |

**Error Mapping** (Actions → Form Errors):
```
PHONE_EXISTS      → { phone: ["This phone number is already registered"] }
FORBIDDEN_DISTRICT → { _form: ["You can only register/update farmers in your district"] }
FORBIDDEN         → { _form: ["Only office staff can register farmers"] / ["Not allowed to update this field"] }
NOT_FOUND         → { _form: ["Farmer not found"] }
USER_ALREADY_LINKED → { _form: ["This user already has a farmer profile"] }
FARMER_ALREADY_LINKED → { _form: ["This farmer already has a login account"] }
```

---

### API Routes (`src/app/api/farmers/`)

| Route | Method | Calls | Authz | Validator |
|-------|--------|-------|-------|-----------|
| `/api/farmers` | GET | `listFarmers` | `getSession()` | `reportFiltersSchema` (query params) |
| `/api/farmers` | POST | `registerFarmer` | `requireAuth("office", "admin")` | `farmerRegistrationSchema` |
| `/api/farmers/[id]` | GET | `getFarmer` | `getSession()` | - |
| `/api/farmers/[id]` | PATCH | `updateFarmer` | `getSession()` | `profileUpdateSchema` |
| `/api/farmers/[id]/link-user` | POST | `linkUserToFarmer` | `requireAuth("office", "admin")` | `z.object({ userId: z.string() })` |

**Error Handling** (Routes → HTTP Responses):
```
UNAUTHORIZED        → 401
FORBIDDEN           → 403
FORBIDDEN_DISTRICT  → 403
NOT_FOUND           → 404
PHONE_EXISTS        → 409 { code: "CONFLICT", fields: { phone: [...] } }
USER_ALREADY_LINKED → 409
FARMER_ALREADY_LINKED → 409
VALIDATION_ERROR    → 400 { code: "VALIDATION_ERROR", fields: {...} }
INTERNAL_ERROR      → 500
```

---

### Validation Schemas (`src/server/validators/index.ts`)

```
farmerRegistrationSchema
├── fullName: string (1-120)
├── phone: nepalPhoneSchema (E.164 +9779[6-8]XXXXXXXX)
├── districtId: int > 0
├── municipalityId: int > 0 (optional)
├── wardNo: int 1-35 (optional)
├── language: "ne" | "en" (default "ne")
└── smsOptIn: boolean (default true)

profileUpdateSchema
├── name: string (optional)
├── phone: nepalPhoneSchema (optional)
├── districtId: int > 0 (optional)
├── municipalityId: int > 0 (optional)
├── wardNo: int 1-35 (optional)
├── language: "ne" | "en" (optional)
└── smsOptIn: boolean (optional)
```

---

## 2. Office Directory (FR-05.5, M7)

### API Route (`src/app/api/reference/offices/route.ts`)

| Route | Method | Authz | Validator | Returns |
|-------|--------|-------|-----------|---------|
| `/api/reference/offices` | GET | Public | `querySchema { districtId? }` | Active offices with district/municipality names |

**Service**: Direct DB query (no service layer - read-only reference data)

---

## 3. Authorization Flow (`src/lib/session.ts`)

```
Request
  │
  ├─► getSession() ──► Better Auth session cookie
  │
  ├─► getRoles(userId) ──► SELECT user_roles WHERE user_id = ?
  │                        │
  │                        └─► Returns: AppRole[] (farmer, office, lab, scientist, info, admin)
  │
  ├─► requireRole(userId, ...allowedRoles)
  │     └─► Throws "FORBIDDEN" if no matching role
  │
  ├─► getDistrictScope(userId) ──► SELECT staff_profiles.district_id WHERE user_id = ?
  │                                └─► Returns: number | null
  │
  ├─► requireDistrictScope(userId, targetDistrictId)
  │     ├─► If role ≠ "office": allow (only office is district-scoped)
  │     ├─► Gets district scope
  │     └─► Throws "FORBIDDEN_DISTRICT" if scope ≠ target
  │
  └─► requireAdmin(userId)
        └─► Throws "FORBIDDEN" if role ≠ "admin"
```

### Role Guard Functions Per Area Layout (Step 2A)

| Area | Guard Function | Redirect Target |
|------|---------------|-----------------|
| `/my` | `requireAuth("farmer")` | `/my` |
| `/office` | `requireAuth("office")` | `/office` |
| `/lab` | `requireAuth("lab")` | `/lab` |
| `/scientist` | `requireAuth("scientist")` | `/scientist` |
| `/admin` | `requireAuth("admin")` | `/admin` |

---

## 4. Database Schema Relationships (Farmers)

```
user (Better Auth)
  │
  ├─► user_roles (user_id, role, granted_by) ──► Role enforcement
  │
  ├─► staff_profiles (user_id PK, office_id, district_id, designation)
  │     │
  │     └─► district_id ──► BR-04 district scoping for OFFICE
  │
  └─► farmers (farmer_id PK, user_id UNIQUE NULLABLE, registered_by → user.id)
        │
        ├─► user_id = NULL ──► Farmer without login (BR-06)
        ├─► user_id = user.id ──► Farmer with login
        ├─► registered_by ──► Office user who registered (FR-01.4)
        ├─► district_id ──► BR-04 scoping
        └─► phone ──► FR-01.2 unique constraint (via service check)
```

---

## 5. Request Flow Diagrams

### Office Registers Farmer (Office-Assisted)

```
POST /api/farmers { fullName, phone, districtId, ... }
        │
        ▼
requireAuth("office", "admin") ──► 401/403
        │
        ▼
farmerRegistrationSchema.parse() ──► 400 VALIDATION_ERROR
        │
        ▼
registerFarmer(data, registeredBy=user.id)
        │
        ├─► getRoles(registeredBy) ──► Must include "office"
        │
        ├─► getDistrictScope(registeredBy) ──► Must match data.districtId
        │
        ├─► SELECT farmers WHERE phone = data.phone ──► 409 PHONE_EXISTS
        │
        └─► INSERT farmers { ..., user_id: NULL, registered_by: user.id }
              │
              ▼
        Returns { farmerId }
```

### Farmer Updates Own Profile

```
PATCH /api/farmers/:id { fullName, smsOptIn, ... }
        │
        ▼
getSession() ──► 401
        │
        ▼
profileUpdateSchema.parse() ──► 400
        │
        ▼
updateFarmer(requesterId, farmerId, data)
        │
        ├─► getFarmer(requesterId, farmerId) ──► Authorization:
        │     ├─► Farmer: must own (user_id = requesterId)
        │     ├─► Office: requireDistrictScope(requesterId, farmer.districtId)
        │     └─► Admin/Scientist: allow
        │
        ├─► If phone changing: SELECT farmers WHERE phone = newPhone ──► 409 PHONE_EXISTS
        │
        ├─► If office: block districtId changes ──► 403 FORBIDDEN_DISTRICT
        │
        ├─► If farmer: block disallowed fields (districtId, status) ──► 403 FORBIDDEN
        │
        └─► UPDATE farmers SET ... WHERE id = farmerId
```

### Link Login to Farmer (BR-06)

```
POST /api/farmers/:id/link-user { userId }
        │
        ▼
requireAuth("office", "admin") ──► 401/403
        │
        ▼
linkUserToFarmer(requesterId, farmerId, userId)
        │
        ├─► getFarmer(requesterId, farmerId) ──► Auth check
        │
        ├─► If office: must be registered_by = requesterId
        │
        ├─► SELECT farmers WHERE user_id = userId ──► 409 USER_ALREADY_LINKED
        │
        ├─► If farmer.user_id exists ≠ userId ──► 409 FARMER_ALREADY_LINKED
        │
        ├─► UPDATE farmers SET user_id = userId WHERE id = farmerId
        │
        └─► INSERT user_roles { userId, role: "farmer", granted_by: requesterId }
              │
              ▼
        Returns { success: true }
```

---

## 6. Test Coverage (`src/server/services/farmer.test.ts`)

| Test Suite | Scenarios |
|------------|-----------|
| `registerFarmer` | ✅ Success (office in district), ✅ PHONE_EXISTS (FR-01.2), ✅ FORBIDDEN (non-office), ✅ FORBIDDEN_DISTRICT (no scope), ✅ FORBIDDEN_DISTRICT (different district - BR-04), ✅ Admin any district |
| `listFarmers` | ✅ Office sees district only (BR-04), ✅ Scientist sees all, ✅ Admin sees all, ✅ Search filter |
| `getFarmer` | ✅ Farmer sees own, ✅ FORBIDDEN (other farmer), ✅ Office sees district (BR-04), ✅ FORBIDDEN_DISTRICT (outside), ✅ Scientist sees all |
| `updateFarmer` | ✅ PHONE_EXISTS (FR-01.2), ✅ FORBIDDEN_DISTRICT (office outside - BR-04), ✅ FORBIDDEN_DISTRICT (office changes district), ✅ Farmer allowed fields only, ✅ FORBIDDEN (farmer disallowed fields), ✅ Admin any field |
| `linkUserToFarmer` | ✅ Office who registered, ✅ USER_ALREADY_LINKED, ✅ FARMER_ALREADY_LINKED, ✅ FORBIDDEN (office didn't register), ✅ Admin any |

---

## 7. Key Business Rules Enforced

| Rule | ID | Enforced In |
|------|-----|-------------|
| Unique phone per farmer | FR-01.2 | `registerFarmer`, `updateFarmer` |
| Office registers farmers without login | FR-01.4 | `registerFarmer` (user_id = NULL) |
| Office district scoping | BR-04 | `registerFarmer`, `listFarmers`, `getFarmer`, `updateFarmer`, `linkUserToFarmer` |
| Farmer without login cannot sign in | BR-06 | `farmers.user_id = NULL`; `linkUserToFarmer` creates login + role |
| Only office/admin register farmers | FR-01.4 | `requireAuth("office", "admin")` |
| Farmer edits own profile (limited fields) | FR-01.5 | `updateFarmer` field allowlist |

---

## 8. Files Reference

```
src/
├── lib/
│   ├── auth.ts              # Better Auth config (admin plugin enabled)
│   ├── session.ts           # Authorization helpers (requireAdmin, getRedirectPath, getMustChangePassword)
│   ├── http.ts              # API response helpers
│   ├── db/
│   │   ├── index.ts         # Drizzle client (neon-http)
│   │   └── schema/
│   │       ├── auth-schema.ts    # Better Auth tables (generated)
│   │       └── business-schema.ts # App tables (farmers, staff_profiles, user_roles)
│   └── permissions.ts       # Role-capability matrix
├── server/
│   ├── services/
│   │   ├── farmer.ts        # Core business logic
│   │   ├── farmer.test.ts   # Unit tests
│   │   ├── admin.ts         # Admin service (staff, reference data)
│   │   └── admin.test.ts    # Unit tests for admin service
│   ├── actions/
│   │   ├── farmers.ts       # Server actions (form handlers)
│   │   └── admin.ts         # Server actions for admin
│   └── validators/
│       └── index.ts         # Zod schemas
└── app/api/
    ├── farmers/
    │   ├── route.ts                 # GET list, POST create
    │   ├── [id]/route.ts            # GET one, PATCH update
    │   └── [id]/link-user/route.ts  # POST link login
    ├── admin/
    │   ├── staff/
    │   │   ├── route.ts             # GET list, POST create
    │   │   └── [id]/route.ts        # PATCH update, DELETE deactivate, POST reactivate
    │   └── reference/
    │       ├── districts/route.ts   # POST create
    │       ├── municipalities/route.ts
    │       ├── crops/route.ts
    │       ├── diseases/route.ts
    │       └── offices/route.ts
    └── reference/
        └── offices/route.ts         # GET office directory
```

---

## 9. Technical Debt / Known Issues

1. **Database Driver**: Uses `neon-http` (no transactions). `linkUserToFarmer` does 2 writes (UPDATE + INSERT) non-atomically. Fix: Switch to `drizzle-orm/node-postgres` or Neon WebSocket driver for Step 4.

2. **No Server-Only Guards**: Service files missing `import "server-only"`.

3. **Auth Callback Side Effect**: `lib/auth.ts` `callbackOnVerification` writes to `farmers` table directly - should use service.

4. **Structured Logging**: Uses `console.error` instead of proper logger.

5. **Phone Duplicate Check**: Application-level (race condition possible). DB unique index on `farmers.phone` not enforced (families share phones per schema comment).

---

## 10. Running Tests

```bash
# Run all tests
npm run test

# Run only farmer tests
npm run test -- src/server/services/farmer.test.ts

# Run admin tests
npm run test -- src/server/services/admin.test.ts

# With coverage
npm run test -- --coverage
```

---

## 11. Step 2A Entry

**Step completed**: Sign-in, role resolution, admin services, farmer complete profile

### Admin Service Functions

| Function | Purpose | Authz | DB Operations |
|----------|---------|-------|---------------|
| `listStaff(requesterId, filters)` | List all staff with roles/profiles | `requireRole("admin")` | SELECT users, user_roles, staff_profiles |
| `createStaff(data)` | Create staff user with Better Auth admin API | `requireRole("admin")` | `auth.api.admin.createUser`, INSERT staff_profiles, INSERT user_roles |
| `updateStaff(data)` | Update role/district/office/designation | `requireRole("admin")` | DELETE/INSERT user_roles, UPDATE staff_profiles |
| `deactivateStaff(requesterId, userId)` | Ban user (deactivate) | `requireRole("admin")` | `auth.api.admin.banUser` |
| `reactivateStaff(requesterId, userId)` | Unban user (reactivate) | `requireRole("admin")` | `auth.api.admin.unbanUser` |
| `resetStaffPassword(requesterId, userId, newPassword)` | Reset password, set mustChangePassword | `requireRole("admin")` | `auth.api.admin.setUserPassword`, UPDATE user |

### Reference Data Creation

| Function | Table |
|----------|-------|
| `createDistrict(data)` | districts |
| `createMunicipality(data)` | municipalities |
| `createCrop(data)` | crops |
| `createDisease(data)` | diseases |
| `createOffice(data)` | agri_offices |

### Session Helpers Added

| Function | Purpose |
|----------|---------|
| `requireAdmin(userId)` | Throws FORBIDDEN if not admin |
| `getMustChangePassword(userId)` | Returns boolean - prompts password change on login. **Note**: Requires schema regeneration via Better Auth CLI after adding `additionalFields` configuration. Currently commented out in `session.ts`. |
| `getRedirectPath(roles)` | Returns post-login redirect URL based on roles |

### Farmer Complete Profile

**New function in `src/server/services/auth.ts`**:
- `completeFarmerProfile(userId, data)` - Creates farmers row when phone sign-up succeeds but no existing farmer record exists. Links the user and grants "farmer" role.

### Guard Functions for Area Layouts (Step 2A)

Each area layout must call:
- `requireAuth("farmer")` for `/my`
- `requireAuth("office")` for `/office`  
- `requireAuth("lab")` for `/lab`
- `requireAuth("scientist")` for `/scientist`
- `requireAuth("admin")` for `/admin`

### Forced Password Change Mechanism

- Uses Better Auth's `additionalFields` to add `mustChangePassword` boolean to user table
- When admin creates staff via `createStaff()`, the new user gets `mustChangePassword: true`
- **To enable**: Run `npx better-auth generate` after adding `additionalFields` to `auth.ts`
- Middleware checks this flag after login and redirects to password change page
- After successful change, flag is cleared

### Admin Staff API Routes Added

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/admin/staff` | GET | List staff (admin only) |
| `/api/admin/staff` | POST | Create staff (admin only) |
| `/api/admin/staff/[id]` | PATCH | Update staff / reset password |
| `/api/admin/staff/[id]` | DELETE | Deactivate (ban) staff |
| `/api/admin/staff/[id]` | POST | Reactivate (unban) staff |

### Tests Added

- `src/server/services/admin.test.ts`: 18 tests
  - Staff listing with admin-only access
  - Staff creation with Better Auth admin API
  - Staff update/deactivate/reactivate/password reset
  - Admin-only rejection for all mutations
  - Reference data creation guards

---

## Step 3 Entry: Disease Report Submission (FR-02, FR-03, BR-01, BR-04, UC-01, Report Status Model 5.2)

**Step completed**: Disease reports with photo handling, self-service and office-assisted submission, scientist triage, and role-scoped lists.

### Database Migration

- Added `resolution_note` column to `disease_reports` table (nullable text) for storing advice when a report is resolved without a sample.

### Service Layer (`src/server/services/report.ts`)

| Function | Purpose | Authz | Validation | DB Operations |
|----------|---------|-------|------------|---------------|
| `submitReport(data, requesterId, channel)` | Create report, generate `RPT-YYYY-NNNNNN` code | Farmer→own, office→district, admin→all | `reportSubmissionSchema` | `INSERT disease_reports` + code update |
| `listReports(requesterId, filters)` | Paginated list scoped by role/district | Farmer→own, office→district, scientist/lab/admin→all | `reportFiltersSchema` | `SELECT` with joins |
| `getReport(requesterId, reportId)` | Single report with photos, samples, released result | Farmer→own, office→district, scientist/lab→all; result only if `released_at` not null (BR-01) | - | `SELECT` with joins |
| `updateReportStatus(requesterId, reportId, data)` | Scientist triage: status, assignedTo, resolutionNote | `requireAuth("scientist", "admin")` + `isValidReportTransition` | `reportStatusUpdateSchema` | `UPDATE disease_reports` |
| `addPhoto(reportId, data)` | Save photo metadata after upload | Farmer→own, office→district | `photoSaveSchema` | `INSERT report_photos` |
| `deletePhoto(requesterId, reportId, photoId)` | Remove photo before review | Farmer→own, office→district, scientist→all | - | `DELETE report_photos` |

### Report Status Transitions (`src/server/rules/report-transitions.ts`)

```
submitted → under_review → sample_requested → resolved → closed
                    └─────────────→ resolved (advice only)
```

### Storage Abstraction (`src/server/storage.ts`)

- `StorageService` interface with `createUploadUrl`, `createDownloadUrl`, `deleteObject`
- Local filesystem driver for dev (`STORAGE_DRIVER=local`)
- S3-compatible driver for production (Cloudflare R2)
- Validates MIME type (JPEG/PNG), file size (5MB max), generates unique storage keys

### Server Actions (`src/server/actions/reports.ts`)

| Action | Calls Service | Authz | Revalidation |
|--------|--------------|-------|--------------|
| `submitReportAction(formData)` | `submitReport` | `getSession()` | `/reports` |
| `listReportsAction(filters)` | `listReports` | `getSession()` | - |

### API Routes (`src/app/api/reports/`)

| Route | Method | Calls | Authz | Validator |
|-------|--------|-------|-------|-----------|
| `/api/reports` | GET | `listReports` | `getSession()` | `reportListSchema` (query) |
| `/api/reports` | POST | `submitReport` | `getSession()` | `reportSubmissionSchema` |
| `/api/reports/[id]` | GET | `getReport` | `getSession()` | - |
| `/api/reports/[id]` | PATCH | `updateReportStatus` | `requireAuth("scientist", "admin")` | `statusUpdateSchema` |
| `/api/reports/[id]/photos/upload-url` | POST | `storage.createUploadUrl` | `getSession()` | `uploadUrlSchema` |
| `/api/reports/[id]/photos` | POST | `addPhoto` | `getSession()` + role/district | `photoSaveSchema` |
| `/api/reports/[id]/photos/[photoId]` | DELETE | `deletePhoto` | `getSession()` + role/district | - |

### Error Handling (Routes → HTTP Responses)

```
UNAUTHORIZED        → 401
FORBIDDEN           → 403
FORBIDDEN_DISTRICT  → 403
NOT_FOUND           → 404
INVALID_TRANSITION  → 409
RESOLUTION_NOTE_REQUIRED → 400
VALIDATION_ERROR    → 400 { code: "VALIDATION_ERROR", fields: {...} }
INTERNAL_ERROR      → 500
```

### Tests Added

- `src/server/services/report.test.ts`: 20+ tests
  - Authorization: farmer sees own, office sees district, scientist/admin see all
  - Office-assisted channel: office submits with `channel: office_assisted` + `farmerId`
  - Photo rules: 5 photo max, 5MB limit, MIME validation (JPEG/PNG)
  - Allowed report transitions per SRS 5.2
  - Resolution note required when resolving
  - Photo deletion blocked after `under_review` status

### Config Added (`src/lib/config.ts`)

```typescript
reports: {
  maxPhotoSizeMb: 5,
  maxPhotosPerReport: 5,
  maxPhotoSizeBytes: 5242880,
}
```

### Files Reference

```
src/
├── lib/
│   ├── config.ts                    # Added report photo limits
│   └── ...
├── server/
│   ├── services/
│   │   ├── report.ts                # Core business logic
│   │   └── report.test.ts           # Unit tests
│   ├── actions/
│   │   └── reports.ts               # Server actions
│   ├── validators/
│   │   └── index.ts                 # Added: reportStatusUpdateSchema, photoUploadUrlSchema, photoSaveSchema
│   ├── rules/
│   │   ├── codes.ts                 # Existing: generateReportCode
│   │   ├── report-transitions.ts    # NEW: report status transition rules
│   │   └── ...
│   └── storage.ts                   # NEW: storage abstraction
└── app/api/reports/
    ├── route.ts                     # GET list, POST create
    ├── [id]/route.ts                # GET detail, PATCH status
    ├── [id]/photos/
    │   ├── upload-url/route.ts      # POST signed upload URL
    │   ├── route.ts                 # POST save photo metadata
    │   └── [photoId]/route.ts       # DELETE photo
```