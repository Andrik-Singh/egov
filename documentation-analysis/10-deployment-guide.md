# 10 — Deployment Guide: NPPRC-DRES

This document provides deployment-related information based on verified configuration from the repository.

## 1. Development Environment

### Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Environment configuration
# Copy .env.example to .env and set required values:
cp .env.example .env
# Edit .env with actual values (see Environment Variables section below)

# 3. Start development server
npm run dev
# App runs at http://localhost:3000 (or with Turbopack if configured)

# 4. Database setup (see Database Setup section)
# Run migrations and seed

# 5. Run tests
npm run test

# 6. Lint code
npm run lint

# 7. Format code
npm run format
```

### Package Scripts (from `package.json`)

| Script | Purpose |
|---|---|
| `dev` | `next dev` — starts development server with Turbopack |
| `build` | `next build` — produces production build |
| `start` | `next start` — starts production server |
| `lint` | `biome check` — code linting |
| `format` | `biome format --write` — code formatting |
| `db:generate` | `drizzle-kit generate` — generate database migrations |
| `db:migrate` | `drizzle-kit migrate` — apply migrations to DB |
| `test` | `vitest run` — run all tests once |
| `test:watch` | `vitest` — watch mode for test development |

### Tool Versions

| Tool | Version |
|---|---|
| Next.js | `^16.4.6` (App Router, React Compiler enabled) |
| React | `19.3.0` |
| TypeScript | `^5` |
| Tailwind CSS | `^4` (with Turbopack integration) |
| Biome | `2.4.2` (lint + format) |
| Vitest | `^5.1.1` |
| Drizzle ORM | `^1.0.0-rc.5` |
| Drizzle Kit | `^1.0.0-rc.5` |
| Neon Serverless | `^1.2.1` |
| Better Auth | `^1.7.14` |
| Twilio SDK | `^6.3.1` |

---

## 2. Production Build Process

### Build Steps

1. **Set Environment Variables**: Ensure all required `.env` variables are set for production (see section 4).

2. **Generate Database Migrations** (if schema changed):
   ```bash
   npm run db:generate
   ```
   This reads `src/lib/db/schema/schema.ts` and outputs migration files to `drizzle/`.

3. **Apply Migrations**:
   ```bash
   npm run db:migrate
   ```
   This applies pending migrations to the production PostgreSQL database.

4. **Build the Application**:
   ```bash
   npm run build
   ```
   - This runs Next.js production build with React Compiler.
   - Output goes to `.next/` directory.
   - Analyze bundle with `next build --profile` if needed.

5. **Start Production Server**:
   ```bash
   npm run start
   ```
   - Serves the app on port 3000 (or configured port).
   - Designed for Vercel, Netlify, or any Node.js host.

### Build Optimization

- **React Compiler**: Enabled via `reactCompiler: true` in `next.config.ts` — optimizes React server components.
- **Turbopack**: Configured in `next.config.ts` for CSS handling during development.
- **Output**: Server-side rendering with App Router; static assets hosted by Vercel/Netlify.

---

## 3. Required Environment Variables

The following environment variables are required for the application to function. Names and purposes only — values must be set by the deployment administrator.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (Neon serverless format). Required for all data operations. |
| `BETTER_AUTH_URL` | ✅ | Base URL for Better Auth (e.g., `http://localhost:3000` or production domain). Used for session cookie validation and trusted origins. |
| `BETTER_AUTH_SECRET` | ✅ | Secret key for Better Auth session signing. Must be kept secret; used for cryptographic signing of sessions. |
| `NEXT_PUBLIC_APP_URL` | ✅ (implied) | Public URL of the application. Used by Better Auth for trusted origins and by the locale proxy for cookie setting. |
| `TWILIO_ACCOUNT_SID` | ⚠️ | Twilio account SID — required if `SMS_PROVIDER=twilio`. |
| `TWILIO_AUTH_TOKEN` | ⚠️ | Twilio auth token — required if `SMS_PROVIDER=twilio`. |
| `TWILIO_VERIFY_SERVICE_SID` | ⚠️ | Twilio Verify service SID — required if `SMS_PROVIDER=twilio`. |
| `IMAGEKIT_PUBLIC_KEY` | ⚠️ | ImageKit public key — required for photo upload functionality. |
| `IMAGEKIT_PRIVATE_KEY` | ⚠️ | ImageKit private key — required for photo upload functionality. |
| `IMAGEKIT_URL_ENDPOINT` | ⚠️ | ImageKit URL endpoint — required for photo upload functionality. |
| `SMS_PROVIDER` | optional | Set to `"twilio"` to use Twilio for OTP/SMS, or `"console"` (default) for development logging. Default: `"console"`. |

### Optional / Development Variables

- `NEXT_PUBLIC_APP_URL` — used for locale cookie setting and Better Auth trusted origins.
- Any `.env.example` values should be referenced for complete list.

### Security Note

- `BETTER_AUTH_SECRET` must be a strong, random string kept secret. Do not commit real values to version control.
- `DATABASE_URL` contains credentials; use secret management provided by hosting platform (Vercel/Netlify env vars).
- Twilio credentials should be stored in hosting platform secrets, not in client code.

---

## 4. Database Setup

### PostgreSQL (Neon Serverless)

1. **Create Neon Project**: Sign up at neon.tech and create a new PostgreSQL project.
2. **Connection String**: Copy the connection string from the Neon Dashboard (format: `postgresql://ep_name:password@aws-region.postgres.neon.tech/dbname`? or the `connectionString` format).
3. **Set Environment Variable**:
   ```bash
   export DATABASE_URL="postgresql://user:password@hostname/database?sslmode=..."
   ```
4. **Run Migrations**:
   ```bash
   npm run db:generate   # generate migration files
   npm run db:migrate    # apply migrations
   ```

### Schema Management

- **Source of Truth**: `src/lib/db/schema/schema.ts` (combines `auth-schema.ts` and `business-schema.ts`).
- **Migration Generation**: `npx drizzle-kit generate` reads the schema and outputs `.sql` migrations to `drizzle/`.
- **Migration Application**: `npx drizzle-kit migrate` applies pending migrations.
- **Rollback**: Drizzle Kit rc.5 may not support automatic rollbacks; manual SQL may be required.

### Seed Data

- **Seed Script**: `scripts/seed.ts` creates:
  - First admin user via Better Auth CLI.
  - Reference data: districts, municipalities, crops (potato, tomato), diseases.
- **Running Seed**: The script is referenced in `backend.md` but execution command not independently verified in this analysis. Likely run via `tsx scripts/seed.ts` or `npx tsx scripts/seed.ts`.

---

## 5. Migration Process

### Workflow

1. **Modify Schema**: Edit `src/lib/db/schema/` files as needed (add tables, fields, change constraints).

2. **Generate Migration**:
   ```bash
   npm run db:generate
   ```
   - Output: New migration file in `drizzle/` directory with timestamp prefix.
   - Example: `20261126122619_striped_ser_duncan/` (observed in repo).

3. **Review Migration**: Inspect the generated `.sql` (up/down) to ensure correctness.

4. **Apply Migration**:
   ```bash
   npm run db:migrate
   ```
   - Applies the new migration to the connected PostgreSQL database.

5. **Test**: Run `npm run test` to verify nothing is broken.

6. **Commit**: Commit schema changes + migration files to version control.

### Observed Migration State

- The repository contains one migration snapshot: `drizzle/20261126122619_striped_ser_duncan/` with associated `snapshot.json`.
- No observed `down.sql` files — Drizzle Kit rc.5 migrations may be irreversible.

---

## 6. Seed Process

### Seed Script (`scripts/seed.ts`)

Creates initial data for a fresh database setup:

1. **First Admin User**: Creates an admin account via Better Auth `auth.api.admin.createUser()`.
   - Email/password set during seed.
   - Role: `"admin"`.
   - Marked for password change on first login (`mustChangePassword: true`).

2. **Reference Data**: Populates lookup tables:
   - **Districts**: Nepal administrative districts (names in English and Nepali).
   - **Municipalities**: Under each district.
   - **Crops**: Potato, tomato, and other relevant crops for the e-governance context.
   - **Diseases**: Associated with the crops (pathogen types, symptoms, treatment notes).
   - **Agri-Offices**: NPRRC and district-level agricultural offices.

### Running the Seed

The seed script is referenced in documentation but its execution command was not independently verified during this analysis. It is likely run via:

```bash
npx tsx scripts/seed.ts
```

or

```bash
tsx scripts/seed.ts
```

The script uses Better Auth admin API and Drizzle INSERT operations to populate the database.

---

## 7. External Service Configuration

### ImageKit (Photo Storage)

- **Setup**: Create an account at imagekit.io.
- **Keys**: Obtain `PUBLIC_KEY`, `PRIVATE_KEY`, and `URL_ENDPOINT` from the ImageKit dashboard.
- **Configuration**: Set the three env vars:
  - `IMAGEKIT_PUBLIC_KEY`
  - `IMAGEKIT_PRIVATE_KEY`
  - `IMAGEKIT_URL_ENDPOINT`
- **CDN**: Images are served from the ImageKit CDN automatically.
- **Upload Flow**: Browsers upload directly to ImageKit using auth params generated by `/api/upload-auth`.

### Twilio SMS (Optional)

- **Setup**: Create a Twilio account and purchase a Verify service.
- **Services**: 
  - Obtain `ACCOUNT_SID`, `AUTH_TOKEN`, and create a `Verify Service` (SMS channel).
- **Configuration**: Set env vars:
  - `SMS_PROVIDER=twilio`
  - `TWILIO_ACCOUNT_SID`
  - `TWILIO_AUTH_TOKEN`
  - `TWILIO_VERIFY_SERVICE_SID`
- **Development Default**: `SMS_PROVIDER=console` (OTPs printed to console, no real SMS sent).

### Database (PostgreSQL/Neon)

- **Setup**: Neon.tech or any PostgreSQL-compatible hosting.
- **Connection**: `DATABASE_URL` env var must point to active database.
- **Connection Pooling**: Handled by `@neondatabase/serverless` and Drizzle ORM.

---

## 8. Hosting Requirements

### Verified Hosting Platforms

| Platform | Compatibility | Notes |
|---|---|---|
| **Vercel** | ✅ Recommended | Native Next.js support; environment vars via dashboard; PostgreSQL via Neon add-on or external. |
| **Netlify** | ✅ Supported | Requires `next build` + `next start`; environment vars in dashboard; external DB. |
| **Any Node.js Host** | ✅ Supported | `next build` + `next start`; environment vars as env vars; external PostgreSQL. |
| **Traditional VPS** | ✅ Supported | Install Node.js 18+; PM2 or systemd for process management; Nginx reverse proxy. |

### Client-Side Requirements

- **Browser**: Modern browser supporting React 19, ES2024, and Tailwind CSS v4.
- **Internet**: Required for ImageKit CDN, Twilio SMS (if configured), and Better Auth session validation.
- **GPS/Coordinates**: Optional; if used, browser must support geolocation API (user permission required).

### Node.js Version

- Engine: `>=18` (tested with Node.js 18+ and 20+).
- The project uses `^16.4.6` for Next.js and `^19.3.0` for React, requiring Node.js 18+ for compatibility.

---

## 9. Deployment Configuration

### Recommended Vercel Deployment

1. **Import Project**: Connect GitHub repo to Vercel.
2. **Environment Variables**: Set in Vercel Dashboard:
   - `DATABASE_URL`
   - `BETTER_AUTH_URL` (e.g., `https://npprc-dres.vercel.app`)
   - `BETTER_AUTH_SECRET` (random string)
   - `NEXT_PUBLIC_APP_URL` (e.g., `https://npprc-dres.vercel.app`)
   - `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT` (if using photo uploads)
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` (if using Twilio; otherwise set `SMS_PROVIDER=console`)
   - `SMS_PROVIDER` (set to `console` for dev/staging, `twilio` for production with Twilio)

3. **Framework Preset**: "Next.js" auto-detected.

4. **Build and Output Settings**: Keep defaults (`npm run build`, `.next` output).

5. **Preview**: Use Vercel Preview Deployments for each PR to verify changes.

### Netlify Deployment

1. **Deploy**: Connect Git repo to Netlify.
2. **Build Command**: `npm run build`
3. **Publish Directory**: `.next` (Next.js auto-detects) or leave blank for root.
4. **Environment Variables**: Same set as Vercel in Netlify Dashboard.
5. **Functions**: If using API Routes, Netlify Functions mode is automatic.

### Docker (Optional)

No Dockerfile observed in the repository. The app is designed for direct Node.js hosting. A Dockerfile could be created based on the `next start` command and env var configuration.

---

## 10. Known Deployment Limitations

### Configuration-Dependent Features

- **Photo Upload**: Only works if `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, and `IMAGEKIT_URL_ENDPOINT` are set. Otherwise, the photo uploader will fail.
- **SMS/OTP**: Only works if Twilio env vars are set (`SMS_PROVIDER=twilio`) or console mode is accepted (dev only). No SMS sent in console mode.
- **Twilio Fallback**: If Twilio vars are missing and `SMS_PROVIDER=twilio` is set, the app will throw an error at OTP verification time.

### Database Migrations

- Drizzle Kit rc.5 migrations are observed but may not support `down` migrations. Manual database changes may be required for rollbacks.
- Schema changes after initial setup require `db:generate` + `db:migrate` cycle.

### Environment Variable Sensitivity

- Missing `DATABASE_URL` → application will crash on startup (Drizzle cannot connect).
- Missing `BETTER_AUTH_URL` or `BETTER_AUTH_SECRET` → authentication will fail (sessions cannot be validated).
- Missing `IMAGEKIT_*` vars → photo upload features broken; UI may show errors or fall back to disabled state.

### No Official Docker Configuration

- The repository does not include a `Dockerfile` or `docker-compose.yml`. Deployment must use the `npm` scripts directly.

### Test Execution in Production

- `npm run test` can be run in production environment but is intended for development/ CI. Test results should not be exposed to end users.
