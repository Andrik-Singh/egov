# NPPRC-DRES Frontend Development Notes

This document tracks frontend work for the Disease Reporting and Early Warning System.

## Last Updated
`2026-11-20` - Step 1A: UI Foundation completed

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
│   ├── api/                # API routes
│   └── [locale]/           # Locale routes (removed - using simpler routing)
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
- ✅ TypeScript: passes with no errors
- ✅ Lint: passes (pre-existing issues fixed)
- ✅ Build: compiles successfully
- ✅ Tests: 129 tests passing

## Frontend Skill Reference
See `docs/FRONTENDSKIL.md` for development guidelines:
- Component architecture patterns
- shadcn/ui usage rules
- Design system guidelines
- Accessibility requirements