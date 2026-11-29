# 07 — System Design and Architecture: NPPRC-DRES

This document produces the system architecture diagrams and data-flow models for NPPRC-DRES based on source-code inspection.

## 1. System Context Diagram

```mermaid
context NPPRC-DRES
    actor Farmer as F
    actor Office_Staff as OS
    actor Lab_Staff as LS
    actor Scientist as Sci
    actor Administrator as Adm

    boundary System {
        interface Report_Submission "Disease Report (web/office)" 
        interface Farmer_Dashboard "Farmer Dashboard (/my)" 
        interface Office_Dashboard "Office Dashboard (/office)" 
        interface Lab_Dashboard "Lab Dashboard (/lab)" 
        interface Scientist_Workspace "Scientist Workspace (/scientist)" 
        interface Admin_Panel "Admin Panel (/admin)"
    }

    participant ImageKit "ImageKit CDN (photo storage)" 
    participant PostgreSQL "PostgreSQL (Neon) DB" 
    participant BetterAuth "Better Auth (auth/permissions)" 
    participant Twilio "Twilio SMS (optional)"

    F -->|submits disease report with photos| Report_Submission
    OS -->|assists farmer registration, district-scoped report review| Office_Dashboard
    LS -->|registers samples, updates status, enters lab results| Lab_Dashboard
    Sci -->|reviews reports, verifies/releases results, publishes advisories| Scientist_Workspace
    Adm -->|manages users, reference data, staff| Admin_Panel

    Report_Submission --> PostgreSQL
    Farmer_Dashboard --> PostgreSQL
    Office_Dashboard --> PostgreSQL
    Lab_Dashboard --> PostgreSQL
    Scientist_Workspace --> PostgreSQL
    Admin_Panel --> PostgreSQL

    PostgreSQL -->|stores/retrieves| ImageKit
    PostgreSQL <-- Better Auth (session management)
    PostgreSQL <-- Twilio (SMS queue, phone verification)

    %% Advisory/early warning broadcast
    Scientist_Workspace -->|publishes early warnings| Twilio
    Scientist_Workspace -->|publishes early warnings| Web_Portal (public reference)
```

---

## 2. High-Level Architecture Diagram

```mermaid
graph TD
    %% Layers
    subgraph Client ["Client Browser (React 19)"]
        direction LR
        RC["React Components"]:::client
        RSC["Server Components (default)"]:::server
        SC["Client Scripts"]:::client
    end

    subgraph Server ["Next.js 16 Server (App Router)"]
        direction LR
        LA["Layout.tsx + Providers"]:::server
        PA["API Routes (src/app/api/)"]:::server
        SA["Server Actions (src/server/actions/)"]:::server
        SV["Business Services (src/server/services/)"]:::server
        DB["Drizzle ORM → PostgreSQL"]:::server
    end

    subgraph Auth ["Authentication & Authorization"]
        direction LR
        BA["Better Auth (src/lib/auth/)"]:::auth
        SESSION["Session (src/lib/auth/session.ts)"]:::auth
        RBAC["Role Checks (requireRole, requireDistrictScope)"]:::auth
    end

    subgraph IO ["External Integrations"]
        direction LR
        IK["ImageKit CDN"]:::io
        TWILIO["Twilio SMS (optional)"]:::io
    end

    %% Connections
    RC -->|reads data| RSC
    RSC -->|fetches via| DB
    RSC -->|calls Server Actions| SA
    SA -->|calls Business Services| SV
    SV -->|queries DB via| DB
    PA -->|REST API calls| DB
    PA -->|validates via| Auth
    Auth -->|manages sessions| Better Auth
    Auth -->|enforces RBAC| RBAC
    SA -->|validates via| Zod schemas (src/server/validators/)
    IO -->|stores/retrieves| ImageKit
    IO -->|sends SMS| Twilio

    %% Styles
    classDef client fill:#e3f2fd,stroke:#1976d2,stroke-width:2px;
    classDef server fill:#fff3e0,stroke:#fb8c00,stroke-width:2px;
    classDef auth fill:#f3e5f5,stroke:#8e24aa,stroke-width:2px;
    classDef io fill:#e8f5e9,rgba:2e7d32,stroke-width:2px;
```

---

## 3. Frontend-Backend Interaction Diagram

```mermaid
sequenceDiagram
    participant U as User (Browser)
    participant FC as Frontend Components
    participant SC as Server Components
    participant SA as Server Actions
    participant SV as Services (DB)
    participant DB as PostgreSQL
    participant AA as Auth (Better Auth)

    U->>FC: UI interaction (form fill, navigation)
    FC->>SC: Render page; fetch data server-side
    SC->>DB: Drizzle SELECT queries (e.g., getReports, getFarmer)
    DB-->>SC: Return data (typed rows)
    SC-->>FC: Render UI with data
    
    alt Form Submission
        FC->>SA: Submit form → Server Action ("use server")
        SA->>SV: Call service function (e.g., submitReport)
        SV->>DB: INSERT INTO disease_reports, reportPhotos
        DB-->>SV: Return inserted rows/IDs
        SV->>SA: Return result (reportCode, reportId)
        SA->>FC: Return success/failure
        FC->>SC: revalidatePath("/reports")
        SC->>FC: Update UI (success toast, list refresh)
    end
    
    auth->>AA: Session cookie validation (on route change)
    AA-->>auth: User role & permissions
    
    note right of FC: TanStack Query caches data<br/>staleTime: 30s, refetchOnWindowFocus: false
```

---

## 4. Database Architecture Diagram

```mermaid
erDiagram
    USER ||--o{ SESSION : "has sessions"
    USER ||--o{ ACCOUNT : "has accounts"
    USER ||--o{ STAFF_PROFILES : "has staff profile"
    USER ||--o{ USER_ROLES : "has roles"
    USER ||--o{ FARMERS : "has farmer profile"
    USER ||--o{ QUERIES : "creates queries"
    USER ||--o{ QUERY_MESSAGES : "sends messages"
    USER ||--o{ LAB_RESULTS : "entered/verified/released by"
    USER ||--o{ SAMPLE_STATUS_HISTORY : "changes by"
    
    SESSION ||--|{ ACCOUNT : "linked via provider"
    
    DISTRICTS ||--o{ MUNICIPALITIES : "has municipalities"
    DISTRICTS ||--o{ AGRI_OFFICES : "has offices"
    DISTRICTS ||--o{ FARMERS : "in district"
    MUNICIPALITIES ||--o{ FARMERS : "in municipality"
    MUNICIPALITIES ||--o{ AGRI_OFFICES : "offices in mun."
    
    AGRI_OFFICES ||--o{ STAFF_PROFILES : "staff posted at"
    
    CROPS ||--o{ CROP_DISEASES : "linked to diseases"
    CROPS ||--o{ SAMPLES : "used for samples"
    CROPS ||--o{ REPORT_PHOTOS : "via reports"
    CROPS ||--o{ DISEASE_REPORTS : "crop in report"
    
    DISEASES ||--o{ CROP_DISEASES : "linked to crops"
    DISEASES ||--o{ SAMPLES : "causative agent"
    DISEASES ||--o{ DISEASE_REPORTS : "suspected disease"
    DISEASES ||--o{ LAB_RESULTS : "identified disease"
    
    CROP_DISEASES ||--o{ CROP_PHOTOS : "photos of crop-disease"
    CROP_DISEASES ||--o{ DISEASE_PHOTOS : "photos of crop-disease"
    
    FARMERS ||--o{ SAMPLES : "samples submitted"
    FARMERS ||--o{ QUERIES : "farmers raise queries"
    FARMERS ||--o{ SAMPLE_STATUS_HISTORY : "history entries"
    
    DISEASE_REPORTS ||--o{ REPORT_PHOTOS : "photos attached"
    DISEASE_REPORTS ||--o{ SAMPLES : "samples requested"
    DISEASE_REPORTS ||--o{ LAB_RESULTS : "final results"
    DISEASE_REPORTS ||--o{ SAMPLE_STATUS_HISTORY : "report-linked history"
    
    SAMPLES ||--o{ SAMPLE_STATUS_HISTORY : "status changes"
    SAMPLES ||--o{ LAB_RESULTS : "one result per sample"
    
    LAB_RESULTS }|..|{ SAMPLES : "one-to-one with chk_results_release"
    
    USER_ROLES { role "farmer|office|lab|scientist|admin" }o--|| USER : "user has role"
```

---

## 5. Deployment Architecture (Based on Verified Configuration)

The application is a **Next.js 16 monolith** that can be deployed on any Node.js hosting platform. Verified configuration from `package.json`, `next.config.ts`, and `drizzle.config.ts`:

```mermaid
graph LR
    subgraph Frontend ["Next.js Application"]
        direction LR
        NC["Next.js 16 with App Router"]:::deploy
        RC["React 19 + TypeScript"]:::deploy
        TC["Tailwind CSS v4"]:::deploy
    end

    subgraph Backend ["Node.js Runtime"]
        direction LR
        BC["Better Auth"]:::deploy
        DC["Drizzle ORM → PostgreSQL"]:::deploy
        SC["Server Actions & API Routes"]:::deploy
    end

    subgraph Infrastructure ["Hosting Platform"]
        direction LR
        HC["Vercel (recommended)"]:::infra
        NT["Netlify"]:::infra
        PL["Any Node.js host + PostgreSQL"]:::infra
    end

    NC -->|builds and| HC
    NC -->|builds and| NT
    NC -->|builds and| PL

    HC -->|provides| PostgreSQL (via Neon)
    NT -->|requires external| PostgreSQL setup
    PL -->|requires| PostgreSQL setup + env config

    %% Environment variables (names only, no values)
    style EnvVars fill:#fff3e0,stroke:#fb8c00,stroke-width:2px
    note EnvVars of Notecard "Required env vars:\n- DATABASE_URL\n- BETTER_AUTH_URL\n- BETTER_AUTH_SECRET\n- (optional) TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID\n- (optional) IMAGEKIT_PUBLIC_KEY, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT"
```

**Development Environment**: `npm run dev` (TurboPack with Tailwind)  
**Production Build**: `npm run build` → `npm run start`  
**Database Migrations**: `npm run db:generate` + `npm run db:migrate`  
**Seed Data**: `npm run seed` (script at `scripts/seed.ts`, referenced but not independently verified)

---

## 6. Module Component Diagram

```mermaid
graph TD
    subgraph App_Layer ["App Router Pages (src/app/)"]
        direction LR
        HOME["app/page.tsx (landing)"]:::page
        LOGIN["app/login/page.tsx"]:::page
        REPORTS["app/reports/page.tsx"]:::page
        REPORT_DETAIL["app/reports/[id]/page.tsx"]:::page
        REPORT_EDIT["app/reports/[id]/edit/page.tsx"]:::page
        FARMER["app/farmer/page.tsx"]:::page
        OFFICE["app/office/page.tsx"]:::page
        LAB["app/lab/page.tsx"]:::page
        SCIENTIST["app/scientist/page.tsx"]:::page
        ADMIN["app/admin/page.tsx"]:::page
    end

    subgraph Provider_Layer ["Providers (src/components/providers/)"]
        direction LR
        QP["QueryProvider (TanStack Query)"]:::provider
        TP["ThemeProvider (dark/light/system)"]:::provider
        TRANS["TranslationProvider (ne/en i18n)"]:::provider
        LI["LocaleInitializer (server locale detection)"]:::provider
    end

    subgraph UI_Layer ["Shared UI Components (src/components/)"]
        direction LR
        HB["Header (logo, language, theme, user menu)"]:::ui
        SB["Side Navigation / User Menu"]:::ui
        TB["Top Bar / Notifications"]:::ui
        FN["Form Components (newReportForm, etc.)"]:::ui
        DT["Data Table components"]:::ui
        ES ["Empty State components"]:::ui
        BW ["Status Badges"]:::ui
    end

    subgraph Feature_Layers ["Feature Modules"]
        direction LR
        RF ["Reports (CRUD, status transitions)"]:::feature
        FR ["Farmer Management (register, link, update)"]:::feature
        LB ["Laboratory (sample tracking, results)"]:::feature
        SC ["Scientist (review, release, advisories)"]:::feature
        AD ["Admin (users, reference data, staff)"]:::feature
        REF ["Reference Data (crops, districts, diseases, offices)"]:::feature
    end

    %% Cross-cutting connections
    App_Layer -->|uses providers| Provider_Layer
    App_Layer -->|uses UI components| UI_Layer
    App_Layer -->|interacts with| Feature_Layers
    Feature_Layers -->|calls| Server Actions
    Feature_Layers -->|validates| Zod schemas
    Feature_Layers -->|queries| Drizzle DB
```

---

## 7. Data-Flow Diagram: Disease Reporting

```mermaid
sequenceDiagram
    participant F as Farmer (or OS as Office Staff)
    participant UI as Frontend (Next.js App Router)
    participant SA as Server Action
    participant SV as Service Layer
    participant DB as PostgreSQL (Drizzle ORM)
    
    F->>UI: Navigates to /reports/new
    UI->>SA: Calls submitReportAction(formData)
    SA->>SV: submitReport(rawData, requesterId, channel)
    SV->>DB: INSERT INTO disease_reports
    SV->>DB: INSERT INTO reportPhotos (if photos)
    SV->>SV: generateReportCode(reportId) → RPT-YYYY-NNNNNN
    SV->>DB: UPDATE diseaseReports SET reportCode
    DB-->>SV: Return IDs
    SV->>SA: Return {reportId, reportCode}
    SA->>UI: Return result + revalidatePath
    UI->>F: Shows success; report appears in list
    
    note right of F: Farmer fills form with:\n- Crop type, symptoms, severity\n- GPS coordinates (lat/lng)\n- Up to 5 photos\n- District/municipality/ward
```

---

## 8. Data-Flow Diagram: Sample Processing

```mermaid
sequenceDiagram
    participant LS as Lab Staff
    participant UI as Frontend (Next.js App Router)
    participant SA as Server Action
    participant SV as Service Layer
    participant DB as PostgreSQL (Drizzle ORM)
    
    LS->>UI: Navigates to sample registration
    UI->>SA: Calls sample registration action
    SA->>SV: registerSample(rawData)
    SV->>DB: INSERT INTO samples (status: registered, sampleCode: SMP-YYYY-NNNNNN)
    SV->>DB: INSERT INTO lab_results (findingText, method, diseaseId, etc.) [optional, entered later]
    DB-->>SV: Return sampleId, sampleCode
    SV->>SA: Return sample details
    SA->>UI: Return success
    UI->>LS: Shows sample registered; status = registered
    
    LS->>UI: Updates sample status (e.g., registered → in_transit)
    UI->>SA: Calls status transition action
    SA->>SV: updateSampleStatus(sampleId, toStatus)
    SV->>DB: UPDATE samples SET status
    SV->>DB: INSERT INTO sample_status_history (oldStatus, newStatus, changedBy)
    DB-->>SV: Return updated sample
    SV->>SA: Return success
    UI->>LS: Status updated in UI; audit trail recorded
    
    note right of LS: Lab tracks sample through:\n- registered → in_transit → received → testing → result_ready → released/rejected\n- Each transition logged in sample_status_history
```
