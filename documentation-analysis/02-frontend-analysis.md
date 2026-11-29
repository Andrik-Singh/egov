# 02 — Frontend Analysis: NPPRC-DRES

## 1. Application Routing and Page Hierarchy

### Public Routes (Unauthenticated)
| Route | Purpose | Auth |
|---|---|---|
| `/` | Landing page (`PlantCareHome`) | Optional |
| `/login` | Sign in (email/password or phone OTP) | None |
| `/forbidden` | 403 error page | N/A |
| `/api/auth/*` | Better Auth OAuth handler (GET/POST) | None |
| `/reference/*` | Reference data browse (crops, districts, municipalities, offices) | Optional |
| `/api/upload-auth` | ImageKit upload auth parameters | None |
| `/notices` | Public notices board | None |

### Authenticated Role-Gated Routes
| Route | Role(s) | Purpose |
|---|---|---|
| `/my` | farmer | Farmer own reports and dashboard |
| `/reports` | farmer, office, lab, scientist | Report list with filters |
| `/reports/new` | farmer, office | Submit new report |
| `/reports/[id]` | (see Report detail page) | Report detail view |
| `/reports/[id]/edit` | office, admin, scientist | Edit report status/fields |
| `/offices` | office | Agricultural office directory |
| `/farmers` | office | List farmers in district |
| `/farmers/[id]` | office, scientist, admin | Farmer detail |
| `/farmers/[id]/link-user` | office, admin | Link user to farmer |
| `/lab` | lab | Lab dashboard |
| `/scientist` | scientist | Scientist dashboard |
| `/admin` | admin | Admin panel |
| `/admin/users` | admin | User/Staff management |
| `/admin/users/new/farmer` | admin | Create new farmer |
| `/admin/users/staff/new` | admin | Create new staff |
| `/reference/*` | admin, scientist | Create reference data |
| `/api/me` | GET/PATCH own profile (authenticated) | None |

---

### Page Layout Hierarchy (from `src/app/layout.tsx`)
1. **Root Layout (`app/layout.tsx`)** — HTML root with global `globals.css`. Wraps entire app in:
   - `LocaleInitializerWrapper` (server initializer for locale selection)
   - `TranslationProvider` (Nepali/English)
   - `QueryProvider` (TanStack Query hydration)
   - Global Toaster notifications
2. **Role-Specific Layouts** — Each role layout wraps its page content with appropriate provider contexts (see below). No shared layout shell; role boundaries use separate layout components.

---

### Role-Specific Dashboards Layout Structure

| Role | Layout Component | Location | Key Content |
|---|---|---|---|
| Farmer | `src/app/farmer/page.tsx` | N/A (uses `/my` route) | My reports, farmer profile summary, new report CTA |
| Office | `src/app/office/page.tsx` | N/A (uses `/office` route) | Staff management, user management, district reports |
| Lab | `src/app/lab/page.tsx` | N/A (uses `/lab` route) | Incoming samples summary, overdue samples |
| Scientist | `src/app/scientist/page.tsx` | N/A (uses `/scientist` route) | Review queue, release queue |
| Admin | `src/app/admin/page.tsx` | N/A (uses `/admin` route) | Farmer management, staff management, quick actions, reference data |

---

### Layout Components (by hierarchy)
| Component | File Path | Role |
|---|---|---|
| Root Layout | `src/app/layout.tsx` | Global (all roles) |
| Admin Home | `src/app/admin/page.tsx` | Admin |
| Scientist Home | `src/app/scientist/page.tsx` | Scientist |
| Farmer Home | `src/app/farmer/page.tsx` | Farmer |
| Office Home | `src/app/office/page.tsx` | Office |
| Lab Home | `src/app/lab/page.tsx` | Lab |
| Report Detail | `src/app/reports/[id]/page.tsx` | Any role with view access |
| Edit Report | `src/app/reports/[id]/edit/page.tsx` | office/admin/scientist |

---

## 2. Public and Authenticated Routes

The authorization proxy (`src/proxy.ts`) intercepts all navigations to enforce login for **any non-public path** (`!isPublicPath`). Public paths are:
- `/login`, `/forgot-password`, `/reset-password`, `/forbidden`
- `/api/auth/*`
- `/reference` and `/api/reference/*` (reference data is considered public browseable content)

All other paths require authentication via `Better Auth` session cookie. If the user is not authenticated and navigates to a non-API path, they are redirected to `/login` with a `?next=` query parameter preserving the original destination.

## 3. Role-Specific Dashboards

### Farmer (`/my`)
- Displays their own disease reports filtered by status (`all`, `action`, `progress`, `resolved`).
- Shows recent reports, active crop reference, disease reference, and new report CTA.
- Hidden elements: farmer-specific actions require userId linking; farmer can only view their own reports.

### Office (`/office`)
- Dashboard with three management cards:
  1. **Staff Management:** Create new staff, manage existing staff list.
  2. **User Management:** Create new users, manage users list.
  3. **District Reports:** View reports within the office's district scope.
- Buttons link to `/office/staff/new`, `/office/users`, `/reports`.

### Lab (`/lab`)
- Summary cards: Incoming samples and Overdue samples.
- Uses EmptyState components.

### Scientist (`/scientist`)
- Two main overview cards:
  1. **Reports awaiting review:** Total count + paginated list of review items.
  2. **Results awaiting release:** Total count + paginated list of lab results awaiting final release.
- Below overview: Two work queues — Review queue + Release queue.
- Scientist can review reports, assign to scientists/lab, and release results after verification.

### Admin (`/admin`)
- Farmer management card + Staff management card + Quick actions panel.
- Quick actions: View reference data, view crops.
- Below: Admin manages reports, views reference data, manages users and staff.

---

## 4. Layout and Component Architecture

### Shared UI Components (`src/components/ui/`)
All 90+ shadcn/ui Radix primitives underpin the application:
- `button.tsx`, `input.tsx`, `textarea.tsx`, `checkbox.tsx`, `radio-group.tsx`, `switch.tsx`
- `form-field.tsx`, `form-error.tsx`
- `badge.tsx`, `alert.tsx`, `alert-dialog.tsx`, `progress.tsx`, `skeleton.tsx`, `spinner.tsx`
- `carousel.tsx`, `dialog.tsx`, `drawer.tsx`, `dropdown-menu.tsx`, `menubar.tsx`
- `pagination.tsx`, `popover.tsx`, `progress.tsx`, `radio-group.tsx`, `resizable.tsx`
- `scroll-area.tsx`, `select.tsx`, `separator.tsx`, `sheet.tsx`, `slider.tsx`
- `table.tsx`, `tabs.tsx`, `toggle.tsx`, `toggle-group.tsx`, `tooltip.tsx`
- `accordion.tsx`, `avatar.tsx`, `bubble.tsx`, `code-block.tsx`, `collapsible.tsx`
- `command.tsx`, `context-menu.tsx`, `kbd.tsx`, `label.tsx`, `marker.tsx`
- `menubar.tsx`, `native-select.tsx`, `input-otp.tsx`, `input-group.tsx`, `hover-card.tsx`

All components use `class-variance-authority` for variant composition and `cn` utility from `src/lib/utils` for class merging.

### Form Components (`src/components/shared/form/`)
| Component | Purpose |
|---|---|
| `newCropform.tsx` | Admin crop creation form |
| `newDiseasesForm.tsx` | Admin disease creation form |
| `newFarmerForm.tsx` | Office-assisted farmer registration |
| `newMunicipalityForm.tsx` | Admin municipality creation |
| `newOfficeForm.tsx` | Admin agricultural office creation |
| `newReportForm.tsx` | New disease report submission |
| `photo-uploader.tsx` | Image upload with client-side compression |
| `reportEditForm.tsx` | Report edit/status update form |

### Data Table Components (`src/components/shared/data-table/`)
- `data-table.tsx` — Core table with column headers, sorting.
- `filter-dropdown.tsx`, `filter-tabs.tsx`, `pagination.tsx`, `search-input.tsx`, `toggle-filter.tsx` — Interactive filters.

### Header / Navigation (`src/components/shared/header/`)
- `header.tsx` — Main app header with language switcher, theme toggle, user menu.
- `header-brand.tsx` — Logo component.
- `header-icon-button.tsx` — Icon button wrapper.
- `header-search.tsx` — Search field component.
- `language-switcher.tsx` — Locale toggle (ne/en) via locale cookies.
- `user-menu.tsx` — Dropdown with role-dependent links and logout.
- `notification-button.tsx` — Notification bell (likely alerts).

### Context Providers (`src/components/providers/`)
- `query-provider.tsx` — TanStack Query client setup (`staleTime: 30s`, `refetchOnWindowFocus: false`).
- `theme-provider.tsx` — (Not found in inventory but referenced; probably handles dark/light/system theme switching.)
- `translation-provider.tsx` — React Context for Nepali/English translation messages (loaded from `src/messages/ne.json`, `src/messages/en.json`).
- `locale-initializer.tsx` — Server action to detect locale from cookie/header on first load.

### Empty State Component
- `src/components/shared/empty-state.tsx` — Used across all role dashboards to indicate "no data found" states.

## 5. Forms and Validation

### Validation Architecture
- **Zod schemas** are the single source of truth for input validation (located in `src/server/validators/`).
- **Schema Index (`src/server/validators/index.ts`)** exports all schemas:
  - `nepalPhoneSchema` — Nepal mobile E.164 format (+9779[6-8] + 8 digits)
  - `localPhoneFormSchema` — Local 10-digit format
  - `emailSchema`, `passwordSchema`, `languageSchema`, `farmerStatusSchema`
  - `profileUpdateSchema` — Name, phone, districtId, municipalityId, wardNo, language, smsOptIn
  - `farmerRegistrationSchema` — Farmer form fields
  - `reportSubmissionSchema` — Report form fields (cropId, suspectedDiseaseId, symptomsText, severity, observedOn, districtId, municipalityId, wardNo, latitude, longitude, photos, channel)
  - `reportFiltersSchema`, `reportListItemSchema`, `reportDetailSchema`, `updateReportSchema`
  - `sampleRegistrationSchema` — Sample registration form
  - `sampleTransitionSchema` — Sample status transition
  - `labResultSchema` — Lab result entry schema
  - `queryCreateSchema`, `queryMessageSchema`
  - `noticeCreateSchema` — Notice/advisory/early_warning creation
  - `eventCreateSchema`
  - `districtCreateSchema`, `municipalityCreateSchema`, `cropCreateSchema`, `diseaseCreateSchema`
  - `officeCreateSchema`
  - `staffCreateSchema`, `staffUpdateSchema`, `staffPasswordResetSchema`
  - `completeFarmerProfileSchema`
  - `staffFiltersSchema`

- **Validation Flow:**
  1. Client-side: Form components call `handleSubmit` -> `z.safeParse` on raw form data.
  2. Server-side: Server Actions (`src/server/actions/*`) also apply `.safeParse()` or `.parse()` before passing data to business services.
  3. API Routes (`src/app/api/*/route.ts`) deserialize request body and pass to Zod-validated action calls.
  4. Better Auth plugin: Handles email OTP validation, Nepal mobile number format (`/^\\+9779[678]\\d{8}$/`).

### Report Submission Form (`src/app/reports/new/page.tsx`)
- Captures: crop selection, suspected disease, symptoms text (min 1, max 2000 chars), severity (low/moderate/high/unknown), observed date, district/municipality/ward, GPS coordinates (lat/lng, one required), photo uploads (max 5 images).
- Pre-fetches districts, municipalities, crops, and diseases from reference services.
- Uses `photo-uploader.tsx` for ImageKit auth params upload.

### Photo Uploader Component (`src/components/shared/form/photo-uploader.tsx`)
- Client-side file selection with image compression (max 1920px width, quality 0.8).
- Requests upload auth params via `GET /api/upload-auth` then uploads directly to ImageKit CDN.
- On success, returns `fileId` and URL that are stored in the `reportPhotos` table linked to the report ID.

### Farmer Registration Form (`src/app/admin/users/new/farmer` or `/office/users/new/farmer`)
- Fields: fullName, phone (Nepal E.164 format), district, municipality, wardNo, language, smsOptIn.
- Validated against `farmerRegistrationSchema` which enforces Nepal phone regex.
- Phone uniqueness check enforced at DB level (`ux_farmers_phone` index) and server-side via `PHONE_EXISTS` error.

### Profile Update Form (`src/app/api/me` PATCH)
- Edits user table name/phone and farmer profile district/municipality/ward/language/smsOptIn.
- Validation via `profileUpdateSchema`.

## 6. State Management

### TanStack Query (`src/components/providers/query-provider.tsx`)
- **Client Cache Key**: All data fetching uses `useQuery` with explicit `queryKey` arrays (e.g., `["farmers", search, locale]`).
- **Stale Time**: `30_000` ms (30 seconds) default across all queries.
- **Refetch Behavior**: `refetchOnWindowFocus: false` — prevents cache refresh on window focus.
- **Default Options**: Configured in `QueryProvider` — global `staleTime: 30_000`, `refetchOnWindowFocus: false`.

### React Context Providers
- **Translation Context (`TranslationProvider` + `useTranslations` hook):** Stores `locale` (`"ne"` or `"en"`) and `t(key)` function. Message dicts loaded from `src/messages/ne.json` and `src/messages/en.json`.
- **Query Client:** Injected as `QueryClientProvider` at root layout.

### Local Component State
- Form components use React `useState` for field values, loading indicators, and error messages.
- Login page uses state for email/password/phone/OTP/countdown/resend cooldown.

### Database-Driven State
- Report and farmer list pages rely on server-side data fetching (Server Components default). No local React state for pagination or filter state — it's all URL-encoded search params + TanStack Query.

## 7. TanStack Query Usage and Caching

### Global Configuration
```tsx
// src/components/providers/query-provider.tsx
export function QueryProvider({ children }) {
  const [queryClient] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: { staleTime: 30_000, refetchOnWindowFocus: false },
      },
    }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

### Usage Patterns

#### List Reports (e.g., `/reports`)
```tsx
// src/server/services/report.ts -> listReports()
// API: GET /api/reports?page=1&pageSize=12&status=submitted&cropId=3
// Query: useQuery(["reports", searchParams])
```

#### List Farmers (e.g., `/farmers`)
```tsx
// src/server/services/farmer.ts -> listFarmers()
// Query: useQuery(["farmers", search, districtId, status])
```

#### Individual Reports
```tsx
// Query: useQuery(["report", reportId]) — in ReportPage detail fetch
```

#### Reference Data
```tsx
// Crops: useQuery(["crops"])
// Districts: useQuery(["districts"])
// Diseases: useQuery(["diseases"])
```
All reference fetches (GET /api/reference/*) are typically performed once per page load and then revalidated on navigation. No explicit cache invalidation on update is observed in the code; stale entries persist until the 30s TTL expires.

### Caching Observations
- **Reports list**: Cached per page size and filters (status, cropId, districtId). Search params become part of the queryKey.
- **Farmers list**: Cached per role/district scope. Admin can bypass district scope; office is scoped.
- **Reference data**: Rarely changes; no explicit invalidation logic beyond initial hydration.

## 8. Server Components vs Client Components

### Default: Server Components (`default: "use server"`)
- **Purpose:** Fetch data directly in the component, reduce client JavaScript.
- **Examples:**
  - `src/app/reports/page.tsx` — fetches `getAllReports()`, `getCrops()`, `getServerLocaleMessage()` via server-side await.
  - `src/app/scientist/page.tsx` — fetches `getUnreviewedReport()`, `getResultsAwaitingRelease()`.
  - `src/app/farmer/page.tsx` — fetches `getYourReportList()`, `getCrops()`, `getDisease()`.
  - `src/app/admin/page.tsx` — fetches `getServerLocaleMessage()`.
  - `src/app/office/page.tsx` — fetches `getServerLocaleMessage()`.
  - `src/app/reports/[id]/page.tsx` — fetches `getReport(id)`.

### Client Components (`"use client"`)
- **Purpose:** Interactive UI, form handling, event handlers.
- **Examples:**
  - `src/app/login/page.tsx` — Full login form with OTP verification; all state handled client-side before calling Better Auth client.
  - `src/app/reports/[id]/edit/page.tsx` — Edit report form with `saveReport` server action.
  - `src/components/auth/login-form.tsx` — Login form (but main login is `src/app/login/page.tsx`).
  - `src/components/shared/form/*` — All new form pages.
  - `src/components/ui/*` — All shadcn/ui primitives are client components; they don't import db or perform async operations themselves.
  - `src/features/reports/hooks/use-report-photos.ts` — Client hook for photo handling.
  - `src/hooks/use-farmers.ts` — Client-side farmer data fetching hook.

### Hybrid Patterns
- Some pages use `Promise.all([...])` to fetch multiple server-side data in parallel (e.g., `src/app/farmer/page.tsx` fetches `searchParams`, `getServerLocaleMessage()`, `getYourReportList()`, `getCrops()`, `getDisease()`).
- API Routes (`src/app/api/*/route.ts`) serve as fallback REST endpoints for data that needs to be consumed by client components unable to perform Server Actions directly (e.g., the reports list API route).

## 9. Server Actions and API Communication

### Server Actions (`src/server/actions/`)
Defined with `"use server"` directive. They serve as the direct form submission and data mutation layer between client forms and backend services.

| File | Export | Purpose |
|---|---|---|
| `reports.ts` | `submitReportAction()`, `listReportsAction()` | Report CRUD via form data |
| `farmers.ts` | `registerFarmerAction()`, `listFarmersAction()`, `getFarmerAction()`, `updateFarmerAction()`, `linkUserToFarmerAction()` | Farmer registration, listing, updating, user linking |
| `admin.ts` | `listStaffAction()`, `createStaffAction()`, `updateStaffAction()`, `deactivateStaffAction()`, `reactivateStaffAction()`, `resetStaffPasswordAction()`, `createDistrictAction()` | Admin user/staff management, reference data CRUD |
| `references.ts` | `createCropAction()`, `createDiseaseAction()`, `createOfficeAction()`, `createMunicipalityAction()` | Reference data creation (admin only) |
| `http.ts` | `handleApiError()`, `createApiResponse()` | Standardized error/response formatting |

### API Routes (`src/app/api/*/route.ts`)
Act as REST endpoints for TanStack Query fetches or for operations not wired as Server Actions.

| Route | Methods | Purpose |
|---|---|---|
| `/api/reports` | GET, POST | List/create reports (authenticated only) |
| `/api/reports/[id]` | GET, PATCH | Report detail/update |
| `/api/farmers` | GET, POST | List/create farmers (office/admin only) |
| `/api/farmers/[id]` | GET, PATCH | Farmer detail/update |
| `/api/farmers/[id]/link-user` | POST | Link login user to farmer |
| `/api/me` | GET, PATCH | Current user profile update |
| `/api/auth/[...all]` | GET, POST | Better Auth session handling |
| `/api/upload-auth` | GET | ImageKit upload auth parameters |
| `/api/reference/*` | GET, POST | Reference data browse/create (admin/scientist) |
| `/api/admin/*` | GET, POST | Admin CRUD operations |

### Client Fetch Pattern (via TanStack Query)
```tsx
async function fetchReports(filters) {
  const params = new URLSearchParams(Object.entries(filters));
  const res = await fetch(`/api/reports?${params}`);
  return res.json();
}
```
Used in interactive client components where Server Action composition isn't needed or for legacy compatibility.

### Form Submission Pattern
1. Client form collects data into state.
2. On submit, `handleSubmit` calls a Server Action (e.g., `submitReportAction(formData)`).
3. Server Action validates via Zod schema (`submitReportFormSchema.safeParse()`).
4. Calls business service (`submitReport()` in `src/server/services/report.ts`).
5. On success, revalidates affected paths (`revalidatePath("/reports")`).
6. Returns result to client for UI update.

## 10. Authentication and Session Handling

### Authentication Provider: Better Auth (`src/lib/auth.ts`)
- **Enabled Features:**
  - `emailAndPassword: { enabled: true, minPasswordLength: 8 }`
  - `phoneNumber` plugin with 6-digit OTP, 300s expiry, 3 attempts.
  - Rate limiting: `/phone-number/send-otp` window 60s max 1 attempt; `/phone-number/verify` window 60s max 5 attempts; `/phone-number/request-password-reset` window 300s max 3 attempts.
  - `signUpOnVerification` callback: After phone verification, automatically creates/updates farmer profile with `userId` linkage.
  - `callbackOnVerification`: Updates `farmers` table `userId` where phone matches verified number.
- **Trusted Origins:** `process.env.NEXT_PUBLIC_APP_URL` (from env).
- **Plugins:** `admin()` for admin plugin, `phoneNumber()` for OTP flow.

### Client Auth Client (`src/lib/auth/auth-client.ts`)
```ts
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  plugins: [phoneNumberClient(), adminClient()],
});
```
Used exclusively in `src/app/login/page.tsx` for email/password sign-in and phone OTP flow.

### Session (`src/lib/auth/session.ts`)
- **`getSession()`:** Reads Better Auth session cookie via `auth.api.getSession({ headers })`. Cached with `React.cache()`.
- **`getYourRoles(userId)`:** Queries `user_roles` table directly; returns `AppRole[]` (`farmer`, `office`, `lab`, `scientist`, `admin`).
- **`getRoles(userId)`:** Alias for `getYourRoles`; used by services.
- **`getDistrictScope(userId)`:** Queries `staff_profiles` table; returns districtId or null. Only applicable to office users.
- **`requireDistrictScope(userId, targetDistrictId)`:** Throws `FORBIDDEN_DISTRICT` if user is office role and district scope doesn't match.
- **`requireRole(checkRole)`:** Throws redirect to `/login` if not authenticated, or to `/forbidden` if role missing.
- **`authorizeRoles(checkRole)`:** Returns `{ authorized: true/false, user, roles }` or `{ status: 401/403 }`.

### Session Persistence
- Better Auth stores session as an HTTP-only cookie (`next-auth` style). The proxy (`src/proxy.ts`) validates the session on every route change for non-public paths.

### Redirect Logic (`pathForRoles`)
Maps role priority to dashboard redirect path:
```ts
admin > scientist > lab > office > farmer > /
```
Used by `getRedirectPath()` in the `/dashboard` route which redirects every authenticated user to their role-specific dashboard.

## 11. Role-Based Navigation and Route Protection

### Authorization Functions (from `src/lib/auth/session.ts`)
- **`requireRole(role)`**: Redirects to `/login` (401) or `/forbidden` (403).
- **`authorizeRoles(role)`**: Returns structured `{ authorized, user, roles }` or `{ status: 401/403 }`.
- **`requireAdmin()`**: Convenience wrapper requiring `"admin"` role.
- **`requireDistrictScope(userId, targetDistrictId)`**: Enforces `office` district scope; non-office roles bypass.

### Route Protection in Code
Every API route and Server Action begins with auth check:
```ts
const session = await getSession();
if (!session?.user) throw new Error("UNAUTHORIZED");
```

Examples:
- `src/app/api/reports/route.ts` — `GET` and `POST` both check `session?.user`.
- `src/app/api/farmers/route.ts` — `POST` calls `requireOfficeOrAdmin()` which checks `roles.includes("office") || roles.includes("admin")`.
- `src/app/api/farmers/[id]/route.ts` — `GET` and `PATCH` both check auth and authorize.
- `src/app/api/admin/staff/route.ts` — All actions require `authorizeRoles('admin')`.

### UI-Level Protection
- Header user menu (`src/components/shared/header/user-menu.tsx`) and notification button show/hide items based on role.
- Language switcher and theme toggle are visible to all authenticated users.
- "New report" button visible only to farmer and office roles in farmer dashboard.

### Unauthenticated Access
- Proxy intercepts all non-public paths and redirects to `/login?next=<original>`.
- API routes return `handleApiError(new Error("UNAUTHORIZED"))` → JSON `{ error: { code: "UNAUTHORIZED", message: "Authentication required" } }` with HTTP 401.

### Open Redirect / IDOR Risk
- Route parameters are not inherently validated for ownership. For example:
  - `/reports/[id]` — any authenticated user with district/admin scope can view the report detail.
  - `/farmers/[id]` — checks ownership or district scope inside `getFarmer()` service function, not at route level.
  - `/api/me` — returns profile + farmer profile linked to the userId; no IDOR because it uses session.user.id.

## 12. Localization (Nepali and English)

### Message Files
| File | Language | Content |
|---|---|---|
| `src/messages/ne.json` | Nepali (default) | Full UI translations |
| `src/messages/en.json` | English | Full UI translations |

### i18n Initialization
1. **Server:** `src/locale-initializer.tsx` (`getLocaleData()`) reads `locale` cookie or defaults to `"ne"`.
2. **Provider:** `src/components/translation-provider.tsx` wraps the app with `TranslationContext`.
3. **Hook:** `src/hooks/use-translations.ts` (`useTranslations()`) returns `{ locale, t }` from context.
4. **Usage:** `<h1>{t("reports.title")}</h1>` — falls back to the key if not found.

### Locale Switching
- `setLocale(next)` action in `src/locale-initializer.tsx` sets a persistent cookie (`maxAge: 365 days`).
- Language toggle in header (`src/components/shared/header/language-switcher.tsx`) calls this action.

### Translation Loading
```ts
// src/lib/i18n.ts (not fully read but referenced)
loadMessages(locale) — loads JSON dict for the given locale.
```

### Known i18n Structure
- Keys follow feature-module convention: `auth.signIn`, `auth.phoneNumber`, `reports.title`, `dashboard.title`, etc.
- Missing keys fall back to the key string itself (e.g., `t("nonexistent_key")` returns `"nonexistent_key"`).

## 13. Responsive Design and Accessibility

### Responsive Patterns (Tailwind v4)
- Grid breakpoints: `md:grid-cols-2`, `lg:grid-cols-3`, `xl:grid-cols-4`.
- Flex utilities: `flex-col md:flex-row`, `col-span-1 md:col-span-2`.
- Max-width containers: `max-w-7xl`, `max-w-6xl`.
- Hidden/visible: `hidden lg:block`, `motion-reduce`.
- Aspect ratios: `aspect-square` used in crop photo displays.

### Accessibility Evidence (from UI component inspection)
- All shadcn/ui Radix primitives (dialog, tabs, menus) include appropriate ARIA attributes.
- `<Button>` components use semantic `<button>` elements.
- Input fields have associated `<Label>` components.
- Data tables include `role="img"` and `aria-label` on status rails.
- Focus ring applied consistently: `focus-visible:ring-2 focus-visible:ring-ring`.
- Image alt text provided for informative icons; decorative images use `alt=""`.

### Limitations (from source inspection)
- No verified WCAG contrast audits or ARIA-label completeness beyond what shadcn/ui provides out of the box.
- No keyboard navigation tests visible in code.
- Color contrast depends on the Tailwind theme; no custom accessibility testing found.

## 14. Error Handling and Loading States

### API Error Responses (from `src/server/actions/http.ts`)
| Error Code | HTTP Status | Response Body |
|---|---|---|
| `VALIDATION_ERROR` | 400 | `{ error: { code, message, fields } }` |
| `UNAUTHORIZED` | 401 | `{ error: { code, message } }` |
| `FORBIDDEN` | 403 | `{ error: { code, message } }` |
| `FORBIDDEN_DISTRICT` | 403 | `{ error: { code, message: "Access forbidden: not in your district" } }` |
| `NOT_FOUND` | 404 | `{ error: { code, message } }` |
| `PHONE_EXISTS` | 409 | `{ error: { code: "CONFLICT", message, fields } }` |
| `USER_ALREADY_LINKED` | 409 | `{ error: { code: "CONFLICT", message } }` |
| `FARMER_ALREADY_LINKED` | 409 | `{ error: { code: "CONFLICT", message } }` |
| `INVALID_ID` | 400 | `{ error: { code, message } }` |
| `INVALID_TRANSITION` | 409 | `{ error: { code, message } }` |
| `INTERNAL_ERROR` | 500 | `{ error: { code, message } }` |

### Loading States
- **Suspense fallbacks:** `<Suspense fallback={...}>` used on pages with async data (`/reports`, `/reports/new`, `/reports/[id]`, `/reports/[id]/edit`).
- **EmptyState** components show descriptive text + optional action links when no data found.
- **Toaster notifications** (`src/components/ui/sonner.tsx`) for user feedback on form submission success/failure.
- **Button loading:** `disabled={isLoading}` with spinner inside button text.

### Global Error Page
- `src/app/error.tsx` — Not read in full, but exists as Next.js convention for route-level errors.

## 15. Image Upload and Photo Compression

### Flow (from frontend documentation and code inspection)
1. **User selects photo** from file picker in the new report form.
2. **Client-side compression:** `photo-uploader.tsx` compresses image to max 1920px width, quality 0.8 (JPEG output).
3. **Request upload auth:** `POST /api/upload-auth` → returns `token`, `expire`, `signature`, `publicKey` from ImageKit.
4. **Direct browser upload:** Browser uploads compressed file directly to ImageKit CDN using the auth params.
5. **Save metadata:** After upload completes, form submits with `fileId` and `url` → Server Action `submitReportAction` stores in `reportPhotos` table linked to the report ID.

### Constraints
- Max 5 photos per report (Zod: `photos: z.array(reportPhotoSchema).max(6).default([])`).
- Max photo size 5 MB (configured in `src/lib/config.ts`: `maxPhotoSizeMb: 5`).

### Storage (from `src/server/storage.ts`)
- ImageKit client initialized with env vars `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`.
- Upload auth params generated via `getClient().getAuthenticationParameters()`.
- URL pattern: `{urlEndpoint}/...` — images served from ImageKit CDN.

### Photo Table Schema (`src/lib/db/schema/business-schema.ts`)
```ts
export const reportPhotos = pgTable("report_photos", {
  fileId: text("file_id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => diseaseReports.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  caption: text("caption"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
});
```

## 16. Reusable UI Components

### Form Field Wrapper (`src/components/shared/form-field.tsx`)
- Provides `<Label>` + `<Input>` combination with error state rendering.
- Accepts `label`, `error`, `required`, `disabled` props.

### Form Error Display (`src/components/shared/form-error.tsx`)
- Renders error message below form field in red destructive color.

### Status Badge (`src/components/shared/status-badge.tsx`)
- Visual status indicators using Tailwind color classes.
- Colors: submitted (gray), under_review (blue), sample_requested (amber), resolved (green), closed (slate).
- Used across report lists and detail pages.

### Data Table (`src/components/shared/data-table/`)
- Core table component with column definitions, sorting, filtering, and pagination.
- Filter dropdowns, search input, pagination controls.

### Page Header (`src/components/shared/page-header.tsx`)
- Displays page title + description.

### Empty State (`src/components/shared/empty-state.tsx`)
- Icon + title + description + optional action button.
- Used when list queries return zero results.

### App Shell (`src/components/shared/app-shell.tsx`)
- Flex layout: header + main content area + footer.
- Footer component at `src/components/shared/footer.tsx` (not fully read).

### Header & Navigation (`src/components/shared/header/`)
- Language switcher, theme toggle, user menu, notification bell.

### Page-Level Reusable Components
- `ReportCard` — Farmer home report list item.
- `DiseaseCard` — Farmer home disease reference card.
- `ReportFilters` — Filter component on reports page.
- `ReportsGroupedList` — Grouped report listing.
- `ReportsPagination` — Pagination controls.
- `ReportDetailView` — Edit form component.
- `ReportEditForm` — Nested form for editing report fields.
