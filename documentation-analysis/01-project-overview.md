# 01 — Project Overview: NPPRC Disease Reporting and Early Warning System (NPPRC-DRES)

## 1. Project Purpose and Problem Statement
The **NPPRC Disease Reporting and Early Warning System (NPPRC-DRES)** is an e-governance platform designed for the **Nepal Plant Pathology Research Center (NPPRC)** and agricultural extension networks across Nepal. 

### Problem Statement
Traditional crop disease surveillance in Nepal relies heavily on manual, paper-based reporting, delayed postal or physical sample transfer to centralized laboratories in Lalitpur/Kathmandu, and telephone communication between farmers, local agricultural offices, and plant pathologists. This legacy approach suffers from:
- **Significant Reporting Latency:** Days or weeks pass before field observations reach specialized scientists.
- **Geographic Isolation:** Smallholder farmers in remote districts lack direct access to expert diagnostic guidance.
- **Inefficient Sample Tracking:** Physical samples (leaves, roots, stems) sent for molecular or conventional laboratory testing frequently lack traceable custody or metadata linkage back to the original field report.
- **Reactive Outbreak Management:** Without real-time geospatial aggregation and early warning dissemination, fungal, bacterial, and viral outbreaks spread across contiguous agricultural belts before mitigation notices can be broadcast.

NPPRC-DRES digitizes the entire lifecycle from farmer observation to laboratory diagnosis, scientific verification, and early-warning dissemination.

---

## 2. Target Users and Stakeholders
- **Farmers (`farmer` role):** Smallholder and commercial agriculturalists who observe crop anomalies, submit disease reports with photos, track report status, view laboratory findings once released, and receive SMS alerts/advisories.
- **District/Municipal Office Staff (`office` role):** Agricultural extension officers operating at district or municipal agricultural service centers who assist illiterate or digitally disconnected farmers (`office_assisted` channel), register farmers, and oversee district-scoped reports.
- **Laboratory Staff (`lab` role):** Pathologists and technicians responsible for registering physical samples, updating sample transit/testing status, and entering preliminary diagnostic findings.
- **Scientists (`scientist` role):** Senior plant pathologists who review submitted reports, request physical samples, verify laboratory test results, release final diagnoses, and publish early warnings and advisories.
- **System Administrators (`admin` role):** IT administrators managing staff accounts, district/crop/disease reference data, system configuration, and user roles.

---

## 3. Primary Objectives
1. **Digitize Surveillance:** Enable rapid reporting of crop disease symptoms with photo uploads, GPS coordinates, and severity ratings from web browsers or office-assisted entry points.
2. **Streamline Specimen Tracking:** Provide end-to-end sample custody tracking through strict state transitions (`registered` → `in_transit` → `received` → `testing` → `result_ready` → `released`/`rejected`).
3. **Expert Verification & Release:** Ensure scientific oversight by restricting final result release exclusively to authorized scientists (`scientist` role).
4. **Early Warning Dissemination:** Broadcast localized advisories and early warnings via web portals and Twilio/console SMS queues to opt-in farmers (`sms_opt_in: true`).
5. **Bilingual Governance:** Deliver full localization support in Nepali (`ne`, default) and English (`en`).

---

## 4. Main Features and Modules
- **Authentication & Authorization Module (`src/lib/auth/`, `src/lib/session.ts`):** Supports email/password login and mobile phone OTP authentication (via Twilio Verify or console logger) using Better Auth.
- **Disease Reporting Module (`src/app/reports/`, `src/server/services/report.ts`):** Multi-step and single-page reporting forms with photo compression, GPS coordinate capture, and unique human-readable code generation (`RPT-YYYY-NNNNNN`).
- **Farmer Management Module (`src/app/admin/users/`, `src/server/services/farmer.ts`):** Office-assisted farmer registration with phone uniqueness enforcement (`BR-01`), district scoping (`BR-04`), and user account linking.
- **Laboratory Sample & Result Module (`src/server/rules/sample-transitions.ts`, database `samples` and `lab_results` tables):** Full sample lifecycle management and diagnostic result entry.
- **Reference Data Administration (`src/app/reference/`, `src/app/admin/`):** Management of districts, municipalities, crops, diseases, crop-disease mappings, and agricultural offices (`agri_offices`).
- **Localization Module (`src/messages/ne.json`, `src/messages/en.json`, `src/hooks/use-translations.ts`):** Complete UI translation engine supporting Nepali and English.

---

## 5. User Roles and Responsibilities

| Role Key | Display Name | Primary Responsibilities & Scope |
|---|---|---|
| `farmer` | Farmer | Submit own reports, view own reports and released lab results, manage profile. Scoped to own records (`createdBy`). |
| `office` | Office Staff | Register farmers, assist in report submission, view and manage reports within assigned district scope (`districtId`). |
| `lab` | Laboratory Staff | Register physical samples, update sample transit/testing status, enter laboratory findings. |
| `scientist` | Scientist | Review submitted reports, assign reports, request samples, verify and release lab results, publish advisories. |
| `admin` | Administrator | Full system access: create staff accounts, manage reference data (crops, districts, diseases, offices), ban/unban users. |

---

## 6. Scope and Limitations

### In Scope (Fully Implemented)
- Email/password and phone OTP sign-in.
- Disease report creation with photo attachments (ImageKit integration).
- Report status tracking and transition validation (`submitted` → `under_review` → `sample_requested` → `resolved` → `closed`).
- Farmer registration and account linking.
- Reference data catalogs (districts, municipalities, crops, diseases, agri-offices).
- Bilingual UI switching (Nepali/English).
- Role-based route protection and district-scoped authorization.

### Out of Scope / Planned / Not Fully Implemented in UI
- Automated weather-based early warning triggers (weather station API integration is stubbed/unimplemented).
- Interactive GIS map visualization of outbreaks (leaflet/mapbox map components are absent; coordinates are stored as lat/lng and linked to OpenStreetMap via external URLs).
- Real-time WebSockets/chat (schema exists for `queries` and `query_messages`, but chat UI views are unverified/stubbed).

---

## 7. Overall System Architecture
NPPRC-DRES is built as a monolithic **Next.js 16 App Router** application embedding both server-side logic (API routes, Server Actions, Drizzle ORM service layer) and client-side React 19 components with TanStack Query caching. Persistent storage is managed via PostgreSQL (Neon serverless compatible) connected through Drizzle ORM. External integrations include **Twilio** for SMS/OTP and **ImageKit** for photo storage.

---

## 8. Technology Stack (from `package.json`)

| Layer / Concern | Technology | Version |
|---|---|---|
| **Framework** | Next.js (App Router) | `^16.4.6` |
| **UI Library** | React / React DOM | `19.3.0` |
| **Language** | TypeScript | `^5` |
| **Styling** | Tailwind CSS v4 | `^4` |
| **UI Primitives** | Shadcn/ui + Radix UI / Base UI | `@base-ui/react: ^1.9.0`, `@shadcn/react: ^0.3.1` |
| **Authentication** | Better Auth | `^1.7.14` |
| **Database ORM** | Drizzle ORM | `^1.0.0-rc.5` (Drizzle Kit `^1.0.0-rc.5`) |
| **Database** | PostgreSQL (Neon Serverless Pool) | `@neondatabase/serverless: ^1.2.1` |
| **State & Fetching** | TanStack React Query | `^5.108.2` |
| **Validation** | Zod + React Hook Form + Resolvers | `zod` (latest), `react-hook-form: ^7.92.0`, `@hookform/resolvers: ^7.0.8` |
| **SMS / OTP** | Twilio SDK | `^6.3.1` |
| **File Storage** | ImageKit SDK | `^6.0.0` (`@aws-sdk/*` also present in deps) |
| **Testing** | Vitest | `^5.1.1` |
| **Linting** | Biome | `@biomejs/biome: 2.4.2` |

---

## 9. Reasons for Technology Choices (Documented vs. Inferred)

| Technology | Documented Rationale | Technical Inference |
|---|---|---|
| **Next.js 16 App Router** | Server Components for reduced client bundle size and secure database access; Server Actions for direct form submissions without separate REST boilerplate. | Native React 19 support with React Compiler enabled (`reactCompiler: true` in `next.config.ts`). |
| **Better Auth** | Modern authentication framework supporting pluggable database adapters (Drizzle) and built-in phone OTP verification. | Provides seamless sign-up on phone verification (`signUpOnVerification`) matching NPPRC's mobile-first farmer onboarding model. |
| **Drizzle ORM** | Type-safe SQL queries with zero runtime overhead and excellent migration tooling (`drizzle-kit`). | Chosen over Prisma for lighter footprint and closer alignment with raw SQL semantics while maintaining strict TypeScript safety. |
| **TanStack Query** | Client-side caching, background refetching, and optimistic updates for responsive UI. | Complements Next.js Server Components by handling dynamic filter states on list pages (e.g., reports and farmer lists). |
| **Tailwind CSS v4** | Rapid utility-first styling with modern CSS configuration. | Leverages Turbopack integration (`@tailwindcss/turbopack`) for fast local development builds. |
