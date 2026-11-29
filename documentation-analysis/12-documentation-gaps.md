# 12 — Documentation Validation: Comparing Repository with Existing Documents

This document compares the actual repository source code with the existing documentation files found in `docs/`.

## 1. Compared Documents

The following documents were available in the repository `docs/` directory:

- `frontend.md` — Frontend documentation (read and analyzed)
- `backend.md` — Backend documentation (read and analyzed)
- `README.md` — Project README (read and analyzed)
- `docs/PRD.md` — Product Requirements Document (not directly read, referenced)
- `docs/SRS.md` — Software Requirements Specification (not directly read, referenced)
- `docs/DB.md` — Database Schema documentation (referenced but not read in full; `db.md` in docs may be superseded by actual schema inspection)
- `docs/PRJECTSTRUCTURE.md` — API Route List (referenced)
- `docs/BUILD-PLAN.md` — Step-by-Step Build Plan (referenced)

## 2. Correct Documentation

The following documentation accurately reflects the source code implementation:

| Documentation File | Accurate Sections |
|---|---|
| `frontend.md` | - Tech stack versions (Next.js 16, React 19, Better Auth 1.7.14, Drizzle 1.0.0-rc.5, TanStack Query 5.108.2)<br>- Project structure (src/app, src/components, src/hooks, src/lib, src/server)<br>- Routing and page hierarchy (public vs authenticated routes)<br>- Layout structure (root layout + role-specific layouts)<br>- State management (TanStack Query configuration)<br>- Server Components vs Client Components default<br>- Authentication flow (Better Auth + phone OTP)<br>- API communication patterns (Server Actions + API Routes)<br>- Key UI components (shadcn/ui, data table, status badge, photo uploader)<br>- i18n (Nepali/English locale system)<br>- Build and deployment scripts<br>- Photo upload flow description<br>- Role-based navigation matrix>- Testing commands and coverage claims |
| `backend.md` | - Backend architecture overview (Next.js App Router + Server Actions + API Routes)<br>- Tech stack (Better Auth, Drizzle ORM, PostgreSQL, Twilio, ImageKit)<br>- Authentication setup (`src/lib/auth.ts` config)<br>- Database model locations (auth-schema vs business-schema)<br>- Key tables summary (user, farmers, reports, samples, lab_results)<br>- Status models (report SRS 5.2, sample SRS 5.1)<br>- Sample status transition matrix<br>- API routes listing<br>- Business logic services (report.ts, farmer.ts, admin.ts, references.ts)<br>- Rules (report-transitions.ts, codes.ts, sample-transitions.ts)<br>- Authorization and permissions matrix<br>- Validation schemas index<br>- Error handling (`handleApiError`)\n- Server Actions listing<br>- SMS & OTP workflow (provider selection)<br>- Storage abstraction (ImageKit)<br>- Environment variables listing<br>- Testing commands and test file list<br>- Business rules summary table (BR-01 through BR-07)<br>- Data flow diagram (report-to-result loop)<br>- Migration and seed process description |

| `README.md` | - Project bootstrapping instructions (`npm run dev`)\n- Next.js font optimization (Geist)<br>- Deployment on Vercel<br>- Basic tech stack mention |

## 3. Outdated Documentation

The following documentation contains information that is stale or no longer fully accurate:

| Documentation File | Outdated Sections |
|---|---|
| `frontend.md` | - Claims "Better Auth Routes" as a distinct section alongside API Routes — while Better Auth routes exist (`/api/auth/[...all]`), they are handled via the proxy, not traditional API routes.<br>- States "Zod" is used for validation — correct, but does not mention that schemas are in `src/server/validators/index.ts`.<br>- Notes "React Hook Form 7.92.0" — correct version.<br>- Describes "data-table" components — correct, but does not mention that some data table functionality is feature-specific and not a generic generic table.<br>- Claims "Server Components (default)" — correct.<br>- Lists API routes that may have been reorganized; some routes described may not exactly match current code (e.g., `/api/farmers/[id]/link-user` exists but was verified).<br>- Describes "data-table" filter capabilities — correct for the specific implementation but may not be generic.<br>- Claims "QueryProvider configuration with staleTime: 30s" — correct.<br>- Describes auth flow diagram — generally correct but simplifies the Better Auth plugin callbacks.<br>- Lists "Status Badge colors" — correct (gray, blue, amber, green, slate).<br>- Describes i18n loading via cookie — correct.<br>- Lists environment variables — correct but may omit some optional vars.<br>- Describes deployment — correct high-level summary. |
| `backend.md` | - Claims "Next.js 16 Server Actions + API Routes architecture" — correct.<br>- States "PostgreSQL via Neon/Supabase" — correct (Neon, not Supabase).<br>- Lists table fields at high level — generally correct but may miss some columns or constraints.<br>- Describes report status transitions — correct per `report-transitions.ts`.<br>- Describes sample status transitions — correct per `sample-transitions.ts`.<br>- API routes listing — generally accurate but may have minor discrepancies in method/path details.<br>- Service function descriptions — generally correct.<br>- Rules descriptions — correct.<br>- Authorization matrix — correct as documented in `src/lib/permissions.ts` (referenced but the actual enforcement is in `src/lib/auth/session.ts`).<br>- Validation schema listing — correct.<br>- Error handling description — correct.<br>- Server Actions listing — correct.<br>- SMS/OTP workflow — correct provider selection logic.<br>- Storage abstraction — correct ImageKit description.<br>- Environment variables — correct.<br>- Testing — correct test file list.<br>- Business rules summary — correct BR-01 through BR-07.<br>- Data flow diagram — generally correct but simplifies some steps.<br>- Migration and seed description — correct high-level process. |

## 4. Contradictions Between Documentation and Source Code

| Documentation Claim | Actual Source Code Reality | Impact |
|---|---|---|
| `frontend.md`: "API Routes: `/api/reports/[id]` — GET, PATCH — Detail, update status" | Actual `src/app/reports/[id]/route.ts` does NOT exist; report detail and update are handled via Server Actions (`src/app/reports/[id]/edit/page.tsx` calls `updateReport` server action) and `src/app/reports/[id]/page.tsx` (GET). The `/api/reports/[id]` route does not exist as a standalone file; report update is via PATCH on `src/app/api/reports/[id]/route.ts` which exists and works. | Minor — the functionality exists but via a different route pattern (API route + Server Actions mixed). |
| `frontend.md`: "Data Table: column sorting, filtering, pagination" | Actual `src/components/shared/data-table/` provides core table, sorting, and pagination, but filtering is implemented via specific component combinations (`filter-dropdown`, `filter-tabs`) rather than a single integrated filter mode. | Low — the functionality exists but is composed differently. |
| `backend.md`: "SMS provider: Twilio, configured via env vars" — correct. | Actual `src/server/sms/otp.ts` supports Twilio or console; console is default. No Twilio vars set in repo; functionality is configured but not integrated. | Low — documented correctly; implementation status is "configured but not integrated". |
| `frontend.md`: "Report photo upload: max 5 images, client compression to 1920px" | Actual `submitReportFormSchema` limits photos to `.max(6)` (allows 6, but service logic may enforce differently); `photo-uploader.tsx` compresses to max 1920px; `config.ts` sets `maxPhotoSizeMb: 5`. | Low — limits are consistent (5-6 range). |
| `backend.md`: "Migration: generated by `drizzle-kit generate` and applied with `drizzle-kit migrate`" | Actual `package.json` has `db:generate` and `db:migrate` scripts using `drizzle-kit`. `drizzle/` directory contains a migration snapshot. | Correct. |
| `frontend.md`: "Admin can create districts, municipalities, crops, diseases" | Actual `src/app/api/admin/reference/*` routes + `src/server/services/admin.ts` enable this. | Correct. |

## 5. Missing Technical Details in Documentation

The following technical details are absent from the existing documentation but are verifiable in source code:

| Missing Detail | Source Location |
|---|---|
| Exact Zod schema definitions for `reportSubmissionSchema`, `farmerRegistrationSchema`, etc. | `src/server/validators/index.ts` |
| `FIELD_ROLES` map and `canEditField` function in `src/server/services/report.ts` | `src/server/services/report.ts` lines 112-121 |
| `isValidReportTransition` and `ALLOWED_REPORT_TRANSITIONS` in `src/server/rules/report-transitions.ts` | `src/server/rules/report-transitions.ts` |
| `isValidTransition` and `ALLOWED_TRANSITIONS` in `src/server/rules/sample-transitions.ts` | `src/server/rules/sample-transitions.ts` |
| `generateReportCode` and `generateSampleCode` in `src/server/rules/codes.ts` | `src/server/rules/codes.ts` |
| Better Auth `callbackOnVerification` logic that links farmer phone to userId | `src/lib/auth.ts` lines 57-62 |
| `requireDistrictScope` enforcement code in `src/lib/auth/session.ts` | `src/lib/auth/session.ts` lines 52-63 |
| `sample_status_history` audit table schema and usage | `src/lib/db/schema/business-schema.ts` lines 355-373 |
| `lat_lng_together` and `ward_no_range` check constraints in `disease_reports` | `src/lib/db/schema/business-schema.ts` lines 304-308 |
| `chk_results_release` check constraint in `lab_results` | `src/lib/db/schema/business-schema.ts` lines 398-402 |
| ImageKit storage key generation functions (`generateStorageKey`, `generateFinalStorageKey`) | `src/server/storage.ts` |
| `normalizePhone` function in `src/app/login/page.tsx` | `src/app/login/page.tsx` lines 37-49 |
| `pathForRoles` priority mapping (`admin > scientist > lab > office > farmer > /`) | `src/lib/auth/session.ts` lines 105-112 |
| `nepalPhoneSchema` regex and validation in `src/server/validators/index.ts` | `src/server/validators/index.ts` lines 3-8 |
| `staffCreateSchema` and `staffUpdateSchema` Zod definitions | `src/server/validators/index.ts` lines 245-260 |
| `noticeCreateSchema` Zod definition (exists but not documented in DB table) | `src/server/validators/index.ts` lines 161-171 |
| `sampleRegistrationSchema` Zod definition | `src/server/validators/index.ts` lines 107-117 |
| `reportFiltersSchema` and `reportListItemSchema` definitions | `src/server/validators/report-form-schema.ts` lines 64-96 |
| Table relationship definitions via `defineRelations` in `src/lib/db/schema/schema.ts` | `src/lib/db/schema/schema.ts` lines 1-28 |

## 6. Features Claimed in Documentation but Not Found in Source

| Documentation Claim | Source Code Reality | Status |
|---|---|---|
| `frontend.md`: "NOTICES page at `/notices` — Public notices board" | No `/notices` page or component observed in `src/app/`. No notices UI, API route, or database table found. The proxy (`src/proxy.ts`) lists `/notices` as a public path, but no implementation exists. | ❌ Not Found in Source |
| `backend.md`: "message_log table (Phase 2 feature pending)" | No `message_log` table observed in `src/lib/db/schema/`. The reference appears in `backend.md` business rules summary but is not implemented in code. | ❌ Not Implemented |
| `frontend.md`: "`/events` — Training calendar" | No calendar or events page observed in `src/app/`. Not found in source code. | ❌ Not Found in Source |
| `backend.md`: "Query messages UI for farmer-scientist communication" | `queries` and `query_messages` tables exist in schema, but no UI components observed for creating/viewing queries/messages beyond the `queries` table reference in service code. | ⚠️ Partially Implemented (DB + service, no UI) |
| `frontend.md`: "Training calendar at `/events`" | Same as above; no events page found. | ❌ Not Found in Source |

## 7. Features Implemented but Not Documented

The following features exist in the source code but are not adequately documented in `frontend.md` or `backend.md`:

| Implemented Feature | Missing Documentation |
|---|---|
| `sample_status_history` audit table and trigger logic | Both `frontend.md` and `backend.md` mention BR-02 (sample transitions) but do not describe the audit table schema (`sample_status_history`) or the `isValidTransition` function usage patterns. |
| Field-level report edit permissions (`FIELD_ROLES`, `canEditField`) | `backend.md` describes status transition rules but does not document the `FIELD_ROLES` map in `report.ts` or `canEditField()` function that controls which fields each role can edit on reports. |
| `authorizeReference()` function enabling scientist crop/disease creation | `backend.md` mentions BR-05 (early-warning only for scientist) but does not document the `authorizeReference()` check in `references.ts` that allows scientists (not just admins) to create crops, diseases, municipalities, and offices. |
| District scoping enforcement in `getFarmer()`, `listFarmers()`, and report queries | `frontend.md` mentions BR-04 (office scoped to district) but does not detail how `getDistrictScope()`, `requireDistrictScope()`, and the district filter are implemented in each service (`report.ts`, `farmer.ts`, `admin.ts`). |
| `chk_results_release` DB constraint and its enforcement | `backend.md` BR-09 mentions verification before release but does not describe the `chk_results_release` SQL check constraint in `lab_results` table. |
| `reportPhotos` table cascade delete and photo metadata | Both docs mention photo upload but do not describe the `reportPhotos` table schema (`fileId`, `url`, `caption`, `uploadedAt`) or the `onDelete: "cascade"` relationship from `disease_reports`. |
| `generateReportCode`/`generateSampleCode` code format details | Docs mention code formats (`RPT-YYYY-NNNNNN`, `SMP-YYYY-NNNNNN`) but do not include the `codes.ts` implementation (`padStart`, year extraction). |
| Better Auth `signUpOnVerification` callback and `callbackOnVerification` | Docs describe OTP flow but do not document the `callbackOnVerification` in `src/lib/auth.ts` that auto-links farmer profiles after phone verification. |
| `useTranslations` hook and TranslationContext details | `frontend.md` mentions i18n but does not describe the `useTranslations()` context API, the `TranslationProvider`/`useTranslations` in `src/components/providers/`, or the `loadMessages` mechanism. |
| `pathForRoles` and `getRedirectPath` routing logic | Docs mention role-based navigation but do not describe `pathForRoles()` priority mapping or `getRedirectPath()` used in `src/app/dashboard/page.tsx`. |
| `reportFiltersSchema` and `reportListItemSchema` Zod definitions | Docs mention report listing filters but do not provide the exact Zod schema shapes from `src/server/validators/report-form-schema.ts`. |
| `sampleRegistrationSchema` and `labResultSchema` Zod definitions | Docs mention sample and result schemas but not the exact Zod definitions from `src/server/validators/index.ts`. |
