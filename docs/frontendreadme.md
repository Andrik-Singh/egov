# NPPRC-DRES Frontend Development Notes

This document tracks frontend work for the Disease Reporting and Early Warning System.

## Last Updated
`2026-11-21` - Step 3 completed

## Completed Work

### UI Components Installed (shadcn/ui)
All core shadcn components installed via CLI:
- ✅ button, input, label, textarea, select, field, form
- ✅ card, badge, dialog, sheet, dropdown-menu, table, tabs
- ✅ sonner, skeleton, separator, avatar
- ✅ form and sonner components

### Theme Configuration
- **Style**: `base-maia` with taupe baseColor (from components.json)
- **Primary color**: Green (`oklch(0.45 0.12 145)`) - semantic, no gradients/glow
- **Font**: Noto Sans Devanagari (supports Nepali text rendering)
- **Dark mode**: Supported with adapted colors
- **Icons**: Lucide React

### i18n Infrastructure
- ✅ Messages in `messages/` (ne.json, en.json)
- ✅ Nepali as default language
- ✅ Language toggle in Header
- ✅ `<html lang>` attribute correctly set per page
- ✅ No t() stubs - full translation files

### Shared Components Created
- ✅ `Header` - App header with navigation, language toggle, theme toggle, user menu
- ✅ `PageHeader` - Page titles with optional action buttons
- ✅ `EmptyState` - Empty content placeholders
- ✅ `StatusBadge` - Status indicators for reports/samples/queries
- ✅ `FormField`, `FormError` - Form field wrappers
- ✅ `ThemeProvider` - Theme provider for dark/light/system
- ✅ `ReportStatusBadge` - Report-specific status badge with EN/NE labels

### App Shell
- ✅ Root layout with Noto Sans Devanagari font
- ✅ Header with mobile-friendly navigation (sheet menu)
- ✅ Footer with app information
- ✅ Toaster provider for notifications

### Error Pages
- ✅ `error.tsx` - Application error page (client component)
- ✅ `not-found.tsx` - 404 page (server component)
- ✅ `forbidden/page.tsx` - 403 page (server component)
- ✅ `loading.tsx` - Loading state for locale routes

## Directory Structure
```
src/
├── app/
│   ├── layout.tsx          # Root layout with fonts, ThemeProvider
│   ├── page.tsx            # Home page (dashboard)
│   ├── globals.css         # Tailwind + theme tokens
│   ├── error.tsx           # Global error page
│   ├── not-found.tsx       # Global not-found page
│   ├── forbidden/          # 403 page
│   ├── login/              # Sign-in page
│   ├── my/                 # Personal info (farmer profile, settings)
│   │   ├── page.tsx        # Personal info dashboard
│   │   ├── layout.tsx      # Farmer-gated layout
│   │   └── reports/        # My reports (Step 3)
│   │       ├── page.tsx    # Reports list
│   │       ├── _components/
│   │       │   ├── reports-table.tsx
│   │       │   └── report-filters.tsx
│   │       └── [id]/       # Report detail
│   │           ├── page.tsx
│   │           └── _components/
│   │               └── report-detail.tsx
│   ├── me/                 # Authenticated user area (any role)
│   │   └── layout.tsx      # Auth-gated layout
│   ├── office/             # Office staff area
│   │   └── page.tsx        # Office dashboard
│   ├── lab/                # Laboratory area
│   ├── scientist/          # Scientist area
│   │   ├── page.tsx        # Scientist dashboard
│   │   └── reports/        # Scientist triage (Step 3)
│   │       ├── page.tsx
│   │       └── _components/
│   │           ├── scientist-reports-table.tsx
│   │           └── scientist-filters.tsx
│   ├── admin/              # Admin area
│   ├── farmer/             # Farmer management (for office users)
│   │   └── page.tsx        # Farmer list/detail
│   ├── reports/            # Disease reports (Step 3)
│   │   └── new/            # New report form
│   │       ├── page.tsx
│   │       └── _components/
│   │           ├── report-form.tsx
│   │           ├── photo-upload.tsx
│   │           ├── farmer-picker.tsx
│   │           └── location-fields.tsx
│   ├── api/                # API routes
│   └── [locale]/           # (removed - using simpler routing)
├── components/
│   ├── ui/                 # shadcn components (installed)
│   ├── shared/             # Shared component wrappers
│   └── providers/          # ThemeProvider
├── features/
│   └── reports/            # Report feature components (Step 3)
│       ├── components/
│       │   └── report-status-badge.tsx
│       ├── hooks/
│       │   ├── use-report-photos.ts
│       │   └── use-reports.ts
│       └── schemas/
│           └── report-form-schema.ts
├── hooks/
│   ├── use-translations.ts # Translation hook
│   ├── use-crops.ts        # Crops reference data (Step 3)
│   ├── use-districts.ts    # Districts reference data (Step 3)
│   ├── use-municipalities.ts # Municipalities reference data (Step 3)
│   └── use-farmers.ts      # Farmers search (Step 3)
├── lib/
│   ├── constants.ts        # Locales, default locale
│   ├── i18n.ts             # Message loading
│   ├── utils.ts            # cn utility
│   └── db/                 # Drizzle client & schemas
└── types/
    └── i18n.ts             # TypeScript types
```

## Available Translations
All translations are in `messages/`:
- `ne.json` - Nepali (default)
- `en.json` - English

Key translation paths used:
- `app.name`, `app.tagline` - App title and tagline
- `nav.*` - Navigation labels
- `auth.*` - Authentication labels
- `common.*` - Common UI text
- `errors.*` - Error messages
- `reports.*` - Disease report labels (Step 3)

## Build Status
- ✅ Tests: **136 passing**
- ✅ Lint: No errors in new code
- ✅ Dev server: Running successfully

## Recent Changes (Step 3 - Disease Reports)

### New Report Form (`/reports/new`)
- **Crop selection**: Dropdown with localized crop names
- **Symptoms**: Textarea with validation (max 5000 chars)
- **Severity**: Select (low, moderate, high, unknown)
- **Observed date**: Date picker (max today)
- **Location**: Cascading District → Municipality → Ward
- **GPS Capture**: Browser Geolocation API with manual fallback
- **Photos**: Drag-drop + file input, client-side compression (max 1920px, quality 0.8, JPEG)
- **Photo limits**: Max 5 photos, 5MB each, JPEG/PNG only
- **Office-assisted**: Farmer picker combobox (searchable, 50 result limit) for office users
- **Validation**: React Hook Form + Zod (mirrors backend schema)
- **Submission**: POST to `/api/reports`, redirects to detail page

### My Reports (`/my/reports`)
- **List page**: Server component with pagination, filters (crop, district, status, date range)
- **Table**: Report code, crop, observed date, status badge, view action
- **Detail page**: Full report info (code, status, channel, crop, symptoms, location, dates, photos, resolution note, status timeline)
- **Photos**: Grid with captions, click to view
- **Status timeline**: Visual progression from submitted to current status

### Scientist Triage (`/scientist/reports`)
- **List page**: All reports (not district-scoped), same filters as my reports
- **Table**: Inline status selector with valid transitions only (per SRS 5.2)
- **Status transitions**: 
  - submitted → under_review
  - under_review → sample_requested, resolved, closed
  - sample_requested → resolved, closed
  - resolved → closed
- **Actions**: PATCH to `/api/reports/[id]`, toast notifications

### Reference Data Hooks
- `useCrops()` - Active crops for dropdown
- `useDistricts()` - All districts for location cascade
- `useMunicipalities(districtId)` - Municipalities by district
- `useFarmers(search, page, pageSize)` - Searchable farmer picker (office only)

### Photo Upload Hook
- `useReportPhotos()` - Client-side compression via canvas, preview thumbnails, object URL cleanup
- Config: max 5 photos, 5MB, JPEG/PNG, 1920px max dimension, 0.8 quality

### User Menu Navigation
- Farmer: "My Reports", "New Report"
- Office: "Farmers", "New Report"
- Scientist: "Reports to Review"
- Admin: "Users", "Reference Data"
- Lab: "Lab"

### Translations Added (ne.json, en.json)
- Form labels, placeholders, validation messages
- GPS capture, photo upload, farmer picker
- Status labels, filter labels, action buttons
- Error messages for geolocation, file validation

## Step 3 API Endpoints Consumed (from backendreadme.md)
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/reports` | GET | List reports (scoped by role) |
| `/api/reports` | POST | Submit new report |
| `/api/reports/[id]` | GET | Report detail with photos |
| `/api/reports/[id]` | PATCH | Update report status (scientist) |
| `/api/reports/[id]/photos/upload-url` | POST | Get ImageKit auth params |
| `/api/reports/[id]/photos` | POST | Save photo metadata |
| `/api/reference/crops` | GET | Active crops dropdown |
| `/api/reference/districts` | GET | Districts dropdown |
| `/api/reference/municipalities?districtId=` | GET | Municipalities by district |
| `/api/farmers?search=&page=&pageSize=` | GET | Farmer picker (office) |

## Frontend Skill Reference
See `docs/FRONTENDSKIL.md` for development guidelines:
- Component architecture patterns
- shadcn/ui usage rules
- Design system guidelines
- Accessibility requirements