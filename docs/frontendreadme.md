# NPPRC-DRES Frontend Development Notes

This document tracks frontend work for the Disease Reporting and Early Warning System.

## Last Updated
`2026-11-20` - Step 2 completed, Step 3 in progress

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
│   │   └── layout.tsx      # Farmer-gated layout
│   ├── me/                 # Authenticated user area (any role)
│   │   └── layout.tsx      # Auth-gated layout
│   ├── office/             # Office staff area
│   ├── lab/                # Laboratory area
│   ├── scientist/          # Scientist area
│   ├── admin/              # Admin area
│   ├── farmer/             # Farmer management (for office users)
│   │   └── page.tsx        # Farmer list/detail (not yet implemented)
│   ├── api/                # API routes
│   └── [locale]/           # (removed - using simpler routing)
├── components/
│   ├── ui/                 # shadcn components (installed)
│   ├── shared/             # Shared component wrappers
│   └── providers/          # ThemeProvider
├── lib/
│   ├── constants.ts        # Locales, default locale
│   ├── i18n.ts             # Message loading
│   ├── utils.ts            # cn utility
│   └── db/                 # Drizzle client & schemas
├── hooks/
│   └── use-translations.ts # Translation hook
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

## Build Status
- ✅ Tests: **132 passing**
- ⚠️ TypeScript: Backend files need updates (`session.ts` exports, `services/admin.ts`, `services/farmer.ts`)
- ⚠️ Lint: Minor formatting issues, unused locale variable in admin layout

## Recent Changes (Steps 1-2)

### Authentication & Authorization
- Fixed import patterns: `requireAuth` → `requireAuthAndRoles`
- Added helper functions in actions: `requireAdmin()`, `requireFarmer()`, `requireOfficeOrAdmin()`
- All layouts now properly guard routes with role checks

### Role-Based Layouts
- `/my` - Farmer-gated layout (personal profile/settings)
- `/me` - Any authenticated user
- `/office` - Office staff only
- `/lab` - Laboratory staff only
- `/scientist` - Scientist only
- `/admin` - Admin only

### API Routes Updated
- All admin routes now use `getSession()` + `getRoles()` pattern
- All farmer routes support office + admin roles
- Server actions return data directly (not Response) for server components

### Directory Structure Update
- **`/complete-profile` REMOVED** - Redundant with phone sign-up flow
- **`/my`** - Now personal info (farmer profile, settings)
- **`/farmer`** - Farmer directory/list (for office users, not yet implemented)

## Frontend Skill Reference
See `docs/FRONTENDSKIL.md` for development guidelines:
- Component architecture patterns
- shadcn/ui usage rules
- Design system guidelines
- Accessibility requirements