# 06 — Business Rules and RBAC: NPPRC-DRES

This document documents the business rules, role-permission matrices, and constraints observed in the NPPRC-DRES source code.

## 1. Complete Role-Permission Matrix

The following matrix captures the authorization capabilities enforced in the codebase. Rules are derived from `src/lib/auth/session.ts` authorization functions, service-layer checks (`src/server/services/*`), and API route guards.

| Capability | farmer | office | lab | scientist | admin |
|---|---|---|---|---|---|
| `report:submit` | own reports only (via `createdBy` check) | district-scoped reports | not allowed | not allowed | not allowed |
| `report:view` | own reports only (`createdBy === session.user.id`) | district-scoped reports | all reports | all reports | all reports |
| `report:edit` (status/fields) | own reports only; limited fields (fullName, phone, municipalityId, wardNo, language, smsOptIn) | reports in own district; can update status, assignedTo | all reports; all fields | all reports; all fields | all reports; all fields |
| `sample:register` | not allowed | not allowed | lab registers samples for own district reports | scientist can register | not allowed |
| `result:verify-release` | not allowed | not allowed | not allowed | scientist verifies and releases | not allowed |
| `alert:publish` | not allowed | not allowed | not allowed | scientist publishes advisories/early warnings | not allowed |
| `admin:users` | not allowed | not allowed | not allowed | not allowed | create/ban/staff and farmer accounts |
| `admin:reference` | not allowed | create offices in own district | create offices in own district | create crops/diseases | full admin reference CRUD |
| `farmer:link-user` | not allowed | office can link users to farmers in own district | not allowed | not allowed | admin can link any user to any farmer |
| `farmer:update` (own profile) | farmer can update own `fullName, phone, municipalityId, wardNo, language, smsOptIn` | office can update farmers in own district (district scoping) | not allowed | scientist can update any farmer | admin can update any farmer |
| `district:scope` | N/A | office restricted to own district (enforced via `requireDistrictScope`) | N/A | N/A (no district scope) | N/A (no restriction) |
| `report:transition` | N/A | N/A | N/A | scientist can transition reports | admin can transition any report |

### Authorization Functions (from `src/lib/auth/session.ts`)

- **`requireRole(role)`**: Reads `user_roles` table; redirects to `/login` (401) if not authenticated, or `/forbidden` (403) if role missing.
- **`requireAdmin()`**: Calls `requireRole("admin")`.
- **`requireDistrictScope(userId, targetDistrictId)`**: 
  - If user has `"office"` role: queries `staff_profiles` for `districtId`; throws `FORBIDDEN_DISTRICT` if scope mismatch.
  - If user is `"farmer"`, `"scientist"`, or `"admin"`: bypasses the check entirely (non-office roles).
- **`authorizeRoles(checkRole)`**: Returns `{ authorized: true/false, user, roles }` or `{ status: 401/403 }`.

### Role Hierarchy (via `pathForRoles`)

Higher-priority role determines dashboard redirect:
```
admin > scientist > lab > office > farmer > /
```
Used by `getRedirectPath()` in `src/app/dashboard/page.tsx`.

---

## 2. Business Rule Inventory

| Rule ID | Rule Description | Enforced In | Status |
|---|---|---|---|
| **BR-01** | Farmer phone numbers must be unique across the system. | DB unique index `ux_farmers_phone`; server check `PHONE_EXISTS` error. | ✅ Enforced |
| **BR-02** | Sample status transitions must follow SRS 5.1 directed graph. | `isValidTransition()` in `src/server/rules/sample-transitions.ts`. | ✅ Enforced |
| **BR-03** | Only scientist role can verify and release laboratory results. | `requireRole("scientist")` in `getResultsAwaitingRelease()` and release actions. | ✅ Enforced |
| **BR-04** | Office users are scoped to their own district; admin has no district scope. | `requireDistrictScope()` in `src/lib/auth/session.ts`; all report/list/farmer queries include district filter for office. | ✅ Enforced |
| **BR-05** | Early-warning/advisory publication restricted to scientist role. | `authorizeReference()` checks for `"admin"` or `"scientist"`. | ✅ Enforced |
| **BR-06** | New farmer profiles are created with `userId: null`; account linking required for login. | `registerFarmer()` in `src/server/services/farmer.ts` sets `userId: null`; `linkUserToFarmer()` sets `userId` and inserts `userRoles`. | ✅ Enforced |
| **BR-07** | SMS notifications only sent to farmers with `sms_opt_in: true`. | SMS service queries `farmers` table with `smsOptIn: true` filter. | ✅ Enforced |
| **BR-08** | Report status transitions follow SRS 5.2 directed graph. | `isValidReportTransition()` in `src/server/rules/report-transitions.ts`. | ✅ Enforced |
| **BR-09** | Laboratory results must have `verifiedAt` set before `releasedAt` can be populated. | DB check constraint `chk_results_release`: `releasedAt IS NULL OR verifiedAt IS NOT NULL`. | ✅ Enforced |
| **BR-10** | Ward number must be between 1 and 100 if provided. | DB check `ward_no_range`: `wardNo IS NULL OR wardNo BETWEEN 1 AND 100`. | ✅ Enforced |
| **BR-11** | GPS coordinates must be provided together (lat XOR lng). | DB check `lat_lng_together`: `(latitude IS NULL) = (longitude IS NULL)`. | ✅ Enforced |
| **BR-12** | Report code format: `RPT-YYYY-NNNNNN` generated from identity column. | `generateReportCode()` in `src/server/rules/codes.ts`. | ✅ Enforced |
| **BR-13** | Sample code format: `SMP-YYYY-NNNNNN` generated from identity column. | `generateSampleCode()` in `src/server/rules/codes.ts`. | ✅ Enforced |
| **BR-14** | Each sample has exactly one associated lab result (unique constraint). | DB unique constraint on `lab_results.sampleId`. | ✅ Enforced |
| **BR-15** | Farmer SMS opt-in defaults to `true` on registration. | `farmerRegistrationSchema` default + `registerFarmer()` sets `smsOptIn: true`. | ✅ Enforced |

---

## 3. Report Lifecycle Diagram

```
submitted  ───────► under_review ───────► sample_requested ───────► resolved ───────► closed
     │                  │                  │                      │
     │                  │                  └─► (advice only)      │
     │                  └──────────────────┘                      │
     └────────────────────────────────────────────────────────┘
     (A report may move to "resolved" from "under_review" without a sample if advice is sufficient.)
```

**Transition Rules** (from `src/server/rules/report-transitions.ts`):
- `submitted` → `under_review` (requires assignee)
- `submitted` → `sample_requested` **not allowed directly**
- `under_review` → `sample_requested`
- `under_review` → `resolved` (advice-only)
- `sample_requested` → `resolved`
- `resolved` → `closed`

**Terminal Statuses**: `closed` (no further transitions).

---

## 4. Sample Lifecycle Diagram

```
registered ───────► in_transit ───────► received ───────► testing ───────► result_ready ───────► released
     │                  │                  │                      │
     │                  │                  └─► (rejected branch)│
     │                  └──────────────────┬───────────────────┘
     │                        │                      │
     └──────────────┬─────────┘                      │
                  rejected (final) at any stage            │
```

**Transition Rules** (from `src/server/rules/sample-transitions.ts`):
- `registered` → `in_transit`, `rejected`, `received`
- `in_transit` → `rejected`, `received`
- `received` → `rejected`, `testing`
- `testing` → `rejected`, `result_ready`
- `result_ready` → `rejected`, `released`
- `released`, `rejected` are terminal.

---

## 5. District-Scoped Authorization Explanation

The application enforces district-level access control for the `office` role. This is a core security mechanism to prevent data leakage between administrative regions.

### How District Scoping Works:

1. **Staff Profile**: When an office user is created (via `createStaff`), a `staff_profiles` record is created with their `districtId` (the district they operate in).

2. **Query Scoping**: All report and farmer listing queries for office users automatically add a `WHERE districtId = (profile districtId)` clause. For example:
   - `listReports()` in `src/server/services/report.ts` adds `conditions.push(eq(diseaseReports.districtId, filters.districtId))` when role is office.
   - `listFarmers()` in `src/server/services/farmer.ts` adds scope `eq(staffProfiles.districtId, profile.districtId)` for office role.

3. **Explicit Checks**: Functions like `requireDistrictScope(userId, targetDistrictId)` explicitly verify that the office user's assigned district matches the target district ID being accessed. If the user is not in the specified district, `FORBIDDEN_DISTRICT` error is thrown.

4. **Bypass Rules**: 
   - `farmer` role: No district scoping; farmer can only see their own reports (`createdBy === session.user.id`).
   - `scientist` role: No district scoping; scientist can see all reports across all districts.
   - `admin` role: No district scoping; admin has full cross-district access.

5. **UI Impact**: 
   - Office dashboards (`/office`) only show reports and farmers within their assigned district.
   - Report creation (`/reports/new`) for office users validates that the reported district matches the user's district scope.
   - Farmer registration (`/farmers/new`) for office users is restricted to farmers in their own district.

---

## 6. Result Verification/Release Restrictions

The release of laboratory results is the most critical control point in the NPPRC-DRES workflow. Multiple independent checks ensure correctness:

### DB-Level Constraint (`chk_results_release`)
```sql
check("chk_results_release", 
  sql`${t.releasedAt} IS NULL OR ${t.verifiedAt} IS NOT NULL`
)
```
- Ensures that a result cannot be marked as `released` unless it has first been `verified`.
- If `releasedAt` is set and `verifiedAt` is NULL, the constraint fails, preventing the update.

### Authorization-Level Checks

1. **`getResultsAwaitingRelease()`** (in `src/server/services/report.ts`):
   ```ts
   if (role !== 'scientist') throw new Error("FORBIDDEN")
   ```
   - Only scientists can view the "results awaiting release" list.

2. **Verification Action**:
   - Updates `lab_results.verifiedBy` = scientist user ID.
   - Updates `lab_results.verifiedAt` = `now()`.
   - Updates `samples.status` → `result_ready` (if not already).

3. **Release Action**:
   - Updates `lab_results.releasedAt` = `now()`.
   - Updates `lab_results.releasedBy` = scientist user ID.
   - The DB constraint `chk_results_release` is checked automatically; since just verified, `verifiedAt IS NOT NULL` is satisfied.

### Farmer Visibility

- Farmer sees `releasedResult` in report detail only when `lab_results.released_at IS NOT NULL`.
- Before release, the page shows "No result yet" alert.
- After release, the alert shows disease name, finding text, recommendation, and release date.

### Failure Cases

- Scientist attempting to release without prior verification → DB constraint error (prevented at database level).
- Non-scientist attempting verification/release → `FORBIDDEN` (403) from `requireRole("scientist")` checks.
- Releasing an already-released result → idempotent behavior or error depending on exact implementation.

---

## 7. Data Visibility Rules

| Viewer Role | Visible Reports | Visible Samples | Visible Lab Results |
|---|---|---|---|
| `farmer` | Own reports only (`createdBy === session.user.id`) | Own linked samples (`farmerId === farmer.id`) | Not visible directly; accessible only via report detail `releasedResult` after scientist release. |
| `office` | Reports in own district (`districtId = profile.districtId`) | Samples linked to reports in own district | Not visible directly. |
| `lab` | Not applicable (labs don't view reports per se) | Samples assigned/owned by lab's district reports | Enter/verify results for assigned samples. |
| `scientist` | All reports across all districts | All samples across all districts | View all lab results; verify and release. |
| `admin` | All reports across all districts | All samples across all districts | View all lab results; verify and release; can access any farmer data. |

**Photo Visibility**: 
- `reportPhotos` are visible to any authenticated user who can view the parent report (no additional access control beyond report authorization).

**Query Visibility**: 
- `queries` and `query_messages` are visible to the reporting farmer and scientists/admins managing those queries.
