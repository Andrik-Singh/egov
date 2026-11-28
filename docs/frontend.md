# NPPRC-DRES Frontend Documentation

## Overview

NPPRC Disease Reporting and Early Warning System (DRES) frontend is a **Next.js 16 App Router** application with **Better Auth** for authentication, **Shadcn/ui** for components, and **TanStack Query** for data fetching.

### Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Browser                            │
├─────────────────────────────────────────────────────────────────┤
│  React Components  │  Server Components  │  Server Actions     │
│  (RSC = default)   │  (async server)     │  ("use server")     │
├─────────────────────────────────────────────────────────────────┤
│              Next.js App Router (routes)                        │
├─────────────────────────────────────────────────────────────────┤
│        API Routes (REST) │ Better Auth Routes                    │
├─────────────────────────────────────────────────────────────────┤
│                   PostgreSQL via Drizzle ORM                     │
└─────────────────────────────────────────────────────────────────┘
```

## Tech Stack & Rationale

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 16.x | App Router, RSC, Server Actions |
| **React** | 19.x | UI library |
| **TypeScript** | 5.x | Type safety |
| **Tailwind CSS** | 4.x | Utility-first styling |
| **Shadcn/ui + Radix** | 1.9.0 | Accessible UI primitives |
| **Better Auth** | 1.7.14 | Authentication (email + phone OTP) |
| **Drizzle ORM** | 1.0.0-rc.5 | Database access with type safety |
| **TanStack Query** | 5.108.2 | Client-side caching & data fetching |
| **Zod** | latest | Input validation (shared schema) |
| **React Hook Form** | 7.92.0 | Form state management |
| **Lucide React** | latest | Icons |
| **Sonner** | 2.0.8 | Toast notifications |

## Project Structure

```text
src/
├── app/                           # Next.js App Router
│   ├── layout.tsx                 # Root layout (fonts, providers)
│   ├── page.tsx                   # Landing page
│   ├── error.tsx                  # Global error page
│   ├── not-found.tsx              # 404 page
│   ├── forbidden/                 # 403 page
│   ├── login/                     # Sign in page
│   ├── api/                       # API routes
│   │   ├── auth/[...all]/route.ts        # Better Auth handler
│   │   ├── reports/route.ts       # Reports CRUD
│   │   ├── farmers/route.ts       # Farmers CRUD
│   │   ├── me/route.ts            # User profile
│   │   └── reference/*/route.ts   # Reference data
│   ├── reports/                   # Disease reports pages
│   │   ├── page.tsx               # List with filters
│   │   ├── page.tsx               # New report form
│   │   └── [id]/page.tsx          # Report detail
│   ├── farmer/                    # Farmer dashboard
│   ├── office/                    # Office staff dashboard
│   ├── lab/                       # Lab staff dashboard
│   ├── scientist/                 # Scientist dashboard
│   └── admin/                     # Admin pages
│
├── components/                    # Shared components
│   ├── ui/                        # Shadcn UI components
│   ├── shared/                    # Reusable app components
│   │   ├── header/
│   │   ├── forms/
│   │   ├── data-table/
│   │   └── homepage/
│   └── providers/                 # Context providers
│       ├── query-provider.tsx     # TanStack Query provider
│       ├── theme-provider.tsx     # Theme (dark/light/system)
│       └── translation-provider.tsx # i18n context
│
├── features/                      # Feature-specific code
│   └── reports/
│       ├── hooks/use-reports.ts
│       └── hooks/use-report-photos.ts
│
├── hooks/                         # Custom React hooks
│   ├── use-translations.ts
│   ├── use-farmers.ts
│   ├── use-reports.ts
│   ├── use-districts.ts
│   ├── use-municipalities.ts
│   ├── use-crops.ts
│   └── use-mobile.ts
│
├── lib/                           # Library utilities
│   ├── auth/
│   │   ├── auth.ts                # Better Auth server config
│   │   ├── auth-client.ts         # Better Auth client
│   │   └── session.ts             # Session helpers (getSession, requireRole, getDistrictScope)
│   ├── db/                        # Drizzle client & schemas
│   ├── permissions.ts             # Role-capability matrix
│   ├── i18n.ts                    # Translation loader
│   ├── constants.ts               # Locales, default locale
│   └── utils.ts                   # Helper functions
│
├── server/                        # Server-side code
│   ├── services/                  # Business logic (calls DB)
│   ├── actions/                   # Server Actions (UI event handlers)
│   ├── validators/                # Zod schemas
│   ├── rules/                     # Business rules
│   └── sms/                       # SMS provider interface
│
├── messages/                      # Translations
│   ├── ne.json                    # Nepali (default)
│   └── en.json                    # English
│
└── types/                         # TypeScript types
    └── i18n.ts
```

## Routing & Page Hierarchy

### Public Routes
| Route | Purpose | Auth |
|-------|---------|------|
| `/` | Landing page with notices | Optional |
| `/notices` | Public notices board | None |
| `/offices` | Agricultural office directory | None |
| `/events` | Training calendar | None |
| `/login` | Sign in page | None |
| `/forbidden` | 403 error page | N/A |

### Authenticated Routes (Role-gated)
| Route | Roles | Purpose |
|-------|-------|---------|
| `/my` | farmer | Farmer own reports |
| `/reports` | farmer, office, lab, scientist | Report list |
| `/reports/new` | farmer, office | Submit report |
| `/lab` | lab | Lab dashboard |
| `/scientist` | scientist | Scientist dashboard |
| `/office` | office | Office dashboard |
| `/admin` | admin | Admin panel |

### Layout Structure
```text
Root Layout (app/layout.tsx)
│
├── TranslationProvider
│   └── QueryProvider
│       └── Page Content
│           └── Role-specific layouts
│               ├── /my (farmer)
│               ├── /office
│               ├── /lab
│               ├── /scientist
│               └── /admin
```

## State Management & Data Fetching

### Server Components (Default)
Server Components fetch data directly in the component:

```tsx
export default async function ReportsPage() {
  const reports = await getYourReportList();
  return <ReportList data={reports} />;
}
```

### TanStack Query (Client Components)
Client components use `useQuery` for interactive data:

```tsx
export function useFarmers(search: string = "") {
  const { locale } = useTranslations();
  return useQuery({
    queryKey: ["farmers", search, locale],
    queryFn: () => fetchFarmers({ search }),
    staleTime: 30_000,
  });
}
```

### QueryProvider Configuration
```tsx
export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() =>
    new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 30 * 1000,
          refetchOnWindowFocus: false,
        },
      },
    }),
  );
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

## Authentication Flow

### Better Auth Setup (`src/lib/auth.ts`)
```ts
export const auth = betterAuth({
  appName: "NPPRC-DRES",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema: authSchema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  plugins: [
    phoneNumber({
      otpLength: 6,
      sendOTP: sendOtp,
      signUpOnVerification: {
        getTempEmail: (phone) => `${phone}@phone.npprc.invalid`,
        getTempName: (phone) => phone,
      },
    }),
  ],
});
```

### Client Side (`src/lib/auth-client.ts`)
```ts
export const authClient = createClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
});
```

### Session Helpers (`src/lib/session.ts`)
- `getSession()` - Gets session from Better Auth cookie
- `getRoles(userId)` - Queries `user_roles` table directly
- `requireDistrictScope(userId, districtId)` - Checks office district scope (BR-04)
- `requireRole(role)` - Redirects to login or forbidden page

### Auth Flow Diagram
```
User → /login → Sign In (email/password or phone OTP)
       ↓
Better Auth → Creates session cookie
       ↓
Server → getSession() reads cookie
       ↓
getRoles(userId) → Checks user_roles table
       ↓
Route/component renders based on role
```

## API Communication

### Client-Facing API Routes (`src/app/api/`)
| Route | Methods | Purpose |
|-------|---------|---------|
| `/api/reports` | GET, POST | List, create reports |
| `/api/reports/[id]` | GET, PATCH | Detail, update status |
| `/api/farmers` | GET, POST | List, create farmers |
| `/api/farmers/[id]` | GET, PATCH | Detail, update farmer |
| `/api/farmers/[id]/link-user` | POST | Link login to farmer |
| `/api/me` | GET, PATCH | Current user profile |
| `/api/reference/*` | GET | Reference data (crops, districts, etc.) |

### API Error Responses
```json
// Validation Error (400)
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid request data", "fields": {...} } }

// Unauthorized (401)
{ "error": { "code": "UNAUTHORIZED", "message": "Authentication required" } }

// Forbidden (403)
{ "error": { "code": "FORBIDDEN", "message": "Access forbidden" } }

// Not Found (404)
{ "error": { "code": "NOT_FOUND", "message": "Resource not found" } }

// Conflict (409)
{ "error": { "code": "INVALID_TRANSITION", "message": "Invalid status transition" } }
```

### Fetch Patterns

#### Direct Server Fetch (RSC)
```tsx
const reports = await db.select().from(diseaseReports);
```

#### Client Fetch via fetch()
```tsx
async function fetchReports(filters: ReportFilters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => 
    params.set(k, v.toString())
  );
  const res = await fetch(`/api/reports?${params}`);
  if (!res.ok) throw new Error("Failed");
  return res.json();
}
```

## Key UI Components

### App Shell (`src/components/shared/app-shell.tsx`)
```tsx
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 w-full">{children}</main>
      <Footer />
    </div>
  );
}
```

### Header with Navigation (`src/components/shared/header/header.tsx`)
- Language toggle (ne/en)
- Theme toggle (dark/light/system)
- User menu with role-based navigation
- Mobile-friendly sheet menu

### Data Table (`src/components/shared/data-table/`)
- Filter tabs, search input, pagination
- Used across farmer and report lists

### Status Badge (`src/components/shared/status-badge.tsx`)
- Visual indicators for status values
- Colors: submitted (gray), under_review (blue), sample_requested (amber), resolved (green), closed (slate)

### Form Components
- `FormField` - Label + input wrapper
- `form-helper-components.tsx` - Field error display
- `photo-uploader.tsx` - Image upload with compression

## i18n & Localization

### Message Loading
```ts
export async function getLocaleData() {
  const cookieStore = await cookies();
  const locale = cookieStore.get("locale")?.value || "ne";
  const messages = await loadMessages(locale);
  return { locale, messages };
}
```

### Translation Hook (`src/hooks/use-translations.ts`)
```tsx
export function useTranslations() {
  const ctx = React.useContext(TranslationContext);
  return {
    locale: ctx?.locale || "ne",
    t: (key: string) => ctx?.t(key) || key,
  };
}
```

### Usage
```tsx
const t = useTranslations();
<h1>{t("reports.title")}</h1>
<button>{t("common.submit")}</button>
```

### Supported Locales
- **ne** (नेपाली) - Default
- **en** (English)

### Translation Files
- `src/messages/ne.json` - Nepali translations
- `src/messages/en.json` - English translations

## Build, Environment & Deployment

### Build Scripts
```bash
npm run dev      # Development server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Biome linting
npm run format   # Code formatting
npm run test     # Run tests
```

### Environment Variables
```bash
# Required
DATABASE_URL=postgresql://user:pass@host/db
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=your-secret-key

# Optional (Twilio SMS)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_VERIFY_SERVICE_SID=

# Optional (ImageKit storage)
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=
```

### Deployment
- Deployable to Vercel, Netlify, or any Node.js host
- Requires PostgreSQL database
- Environment variables must be set in the hosting platform

## Photo Upload Flow

```
User selects photo
       ↓
Client compresses (max 1920px, quality 0.8)
       ↓
POST /api/reports/[id]/photos/upload-url → Get ImageKit auth params
       ↓
Browser uploads directly to ImageKit
       ↓
POST /api/reports/[id]/photos → Save metadata (fileId, url)
```

## Role-Based Navigation

| Role | Dashboard | Key Pages |
|------|-----------|-----------|
| farmer | `/my` | My reports, New report |
| office | `/office` | Farmers, New report |
| lab | `/lab` | Samples |
| scientist | `/scientist` | Reports to review, Results |
| admin | `/admin` | Users, Reference data |

## Testing

```bash
npm run test              # Run all tests
npm run test:watch        # Watch mode
```

Tests cover: validation schemas, business rules, authorization, role permissions.