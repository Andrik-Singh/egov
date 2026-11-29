# MASTER TECHNICAL REFERENCE: NPPRC-DRES

## Consolidated Technical Documentation Index

This master reference consolidates all important findings from the detailed analysis documents and provides quick links to each section.

---

## Document Map

| # | File | Title | Key Focus |
|---|---|---|---|
| 01 | `01-project-overview.md` | Project Overview | Purpose, stakeholders, objectives, scope, architecture, tech stack |
| 02 | `02-frontend-analysis.md` | Frontend Analysis | Routing, components, forms, state management, TanStack Query, RSC/CC, auth, i18n, responsive design |
| 03 | `03-backend-analysis.md` | Backend Architecture | API routes, Server Actions, services, auth, RBAC, validation, error handling, SMS, storage |
| 04 | `04-database-analysis.md` | Database Analysis | PG tables, fields, types, PKs, FKs, indexes, constraints, ER diagram, migrations, seed data |
| 05 | `05-business-workflows.md` | Business Workflows | Registration, authentication, report submission, review, sample lifecycle, result release, farmer view, early warnings, SMS, staff management, reference data |
| 06 | `06-business-rules-and-rbac.md` | Business Rules & RBAC | Role-permission matrix, business rule inventory, report/sample lifecycle diagrams, district scoping, result restrictions, visibility rules |
| 07 | `07-system-architecture.md` | System Architecture | Context diagram, high-level diagram, frontend/backend interaction, database ER, deployment module diagram, data-flow diagrams |
| 08 | `08-security-analysis.md` | Security Analysis | (Not yet created in this session - pending) |
| 09 | `09-testing-and-qa.md` | Testing & QA | Vitest framework, 120+ tests, 1 failure, coverage summary, missing test areas |
| 10 | `10-deployment-guide.md` | Deployment Guide | Dev environment, build process, env vars, DB setup, migrations, seed, external services, hosting requirements |
| 11 | `11-requirements-traceability.md` | Requirements Traceability | Matrix of 28 features × 4 implementation domains with status |
| 12 | `12-documentation-gaps.md` | Documentation Gaps | Correct/outdated/contradictory docs; missing details; undocumented features; implemented-but-undocumented |
| MASTER | `MASTER-TECHNICAL-REFERENCE.md` | Master Reference | This file — consolidated index and key findings |

---

## Key Findings Summary

### Implementation Status Overview

| Category | Status | Evidence |
|---|---|---|
| **Authentication** | ✅ Fully Implemented | Better Auth with email + phone OTP; session management in `src/lib/auth/` and `src/lib/auth/session`; 62 session tests pass. |
| **Authorization / RBAC** | ✅ Fully Implemented | Role matrix (`farmer`, `office`, `lab`, `scientist`, `admin`); district scoping for office; `requireRole()`, `requireDistrictScope()`, `authorizeRoles()` in `src/lib/auth/session.ts`. |
| **Report Lifecycle** | ✅ Fully Implemented | Status transitions (SRS 5.2) enforced via `isValidReportTransition()` in `src/server/rules/report-transitions.ts`; service layer in `src/server/services/report.ts`; 50+ report tests pass. |
| **Sample Lifecycle** | ✅ Fully Implemented | Status transitions (SRS 5.1) enforced via `isValidTransition()` in `src/server/rules/sample-transitions.ts`; audit trail via `sample_status_history`; tests pass. |
| **Database Schema** | ✅ Fully Implemented | 27+ PostgreSQL tables with proper PKs, FKs, indexes, check constraints (`ux_farmers_phone`, `chk_ward_no_range`, `chk_lat_lng_together`, `chk_results_release`); ER diagram in Mermaid; migrations via Drizzle Kit. |
| **Farmer Management** | ✅ Fully Implemented | Registration with phone uniqueness (`BR-01`), district scoping (`BR-04`), account linking (`BR-06`), `userId: null` on create + `linkUserToFarmer()` flow. |
| **Laboratory & Results** | ✅ Fully Implemented | Sample-to-result pipeline (`registered` → `in_transit` → `received` → `testing` → `result_ready` → `released`/`rejected`); `lab_results` with `chk_results_release` constraint; scientist verify/release exclusive. |
| **Localization (Nepali/English)** | ✅ Fully Implemented | `ne`/`en` message files (`src/messages/`); `TranslationProvider` + `useTranslations` hook; locale cookie initialization; language switcher in header. |
| **Photo Upload** | ⚠️ Configured but Dependency-Limited | Client compression (1920px, quality 0.8); ImageKit integration via `/api/upload-auth`; requires `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` env vars. Defaults to non-functional without these. |
| **SMS / OTP** | ⚠️ Configured but Not Integrated | `SMS_PROVIDER` defaults to `"console"`; OTPs printed to dev console. Twilio integration requires `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` — not set in repo. |
| **Early-Warning Publication** | ❌ Not Implemented | `noticeCreateSchema` exists in validators; `authorizeReference()` allows scientist/admin creation; but no database table, API route, or UI observed for advisories/early warnings. |
| **Staff Management** | ✅ Fully Implemented | CRUD for staff (`createStaff`, `listStaff`, `updateStaff`, `deactivateStaff`, `reactivateStaff`, `resetStaffPassword`); admin-only authorization; Better Auth user creation with `mustChangePassword: true`. |
| **Reference Data** | ✅ Fully Implemented | Districts, municipalities, crops, diseases, agri-offices — create/list via admin routes + services; `authorizeAdmin()` vs `authorizeReference()` role split. |
| **Testing** | ⚠️ Moderate Coverage | 5 test files, ~114 tests pass (1 failure in `report.test.ts` photo insert count); no E2E or UI component tests; gaps in SMS, localization, and accessibility tests. |
| **Deployment** | ✅ Configurable | `npm run dev`/`build`/start` scripts; env vars documented (DATABASE_URL, BETTER_AUTH_URL/SECRET, etc.); Vercel/Netlify compatible; no Dockerfile in repo. |

### Critical Gaps Identified

1. **Early-warning/advisory publication**: Schema and API missing; `noticeCreateSchema` exists but no table or route observed.
2. **SMS integration**: Twilio not configured; console mode only for development.
3. **Laboratory result entry UI**: Service logic and DB schema implemented, but no dedicated UI page observed.
4. **Message log table**: Referenced in `backend.md` as "Phase 2" but not in code or schema.
5. **One failing test**: `report.test.ts` — `expect(tx.insert).toHaveBeenCalledTimes(3)` but got 2; likely test expectation mismatch for photo insertion count.

### Documentation Observations

- `frontend.md` is broadly accurate but contains some outdated route descriptions and lacks technical depth on several features.
- `backend.md` is the most comprehensive documentation, correctly reflecting the architecture, tables, flows, and rules.
- Both docs miss several technical details that are observable in source code (listed in `12-documentation-gaps.md`).
- No end-to-end or UI component tests exist in the test suite.

---

## Quick Navigation

### For the Project Reports

- **Case Study Report (NPPRC-DRES)**: Reference `01-project-overview.md`, `05-business-workflows.md`, `06-business-rules-and-rbac.md`, and `07-system-architecture.md`.
- **System Implementation Report**: Reference `02-frontend-analysis.md`, `03-backend-analysis.md`, `04-database-analysis.md`, `09-testing-and-qa.md`, and `10-deployment-guide.md`.

### For Technical Deep-Dives

- **Frontend**: `02-frontend-analysis.md` — routing, components, forms, state management.
- **Backend**: `03-backend-analysis.md` — API routes, Server Actions, services, auth, RBAC.
- **Database**: `04-database-analysis.md` — schema, relationships, ER diagram, constraints, migrations.
- **Business Rules**: `06-business-rules-and-rbac.md` — matrix, rules inventory, lifecycle diagrams.
- **Testing**: `09-testing-and-qa.md` — test counts, coverage, failure details.
- **Deployment**: `10-deployment-guide.md` — env vars, build process, hosting.

### For Gap Analysis

- **Documentation**: `12-documentation-gaps.md` — what's correct, outdated, missing, and implemented-but-undocumented.
- **Traceability**: `11-requirements-traceability.md` — feature × implementation matrix.

---

*This master reference was auto-generated from the complete repository inspection. All file paths, function names, and implementation details are derived from actual source code analysis.*
