# NPPRC-DRES

Disease Reporting and Early Warning System for the National Plant Pathology Research Centre (NPPRC), NARC, Nepal.

Stack: Next.js (App Router), Better Auth, Drizzle ORM, PostgreSQL, zod, vitest.

## Where to look
- `docs/PRD.md` product scope and phases
- `docs/SRS.md` testable requirements (FR-xx), business rules (BR-xx), status models (section 5)
- `docs/DB.md` source of truth for tables (PK: `integer GENERATED ALWAYS AS IDENTITY` for domain tables; FKs to `user.id`: `text`)
- `docs/PROJECTSTRUCTURE.md` folder layout, routes, API list, permissions, build order
- `docs/BUILD-PLAN.md` the step-by-step MVP plan. Work on one step at a time.

Read only the sections a task needs.

## Rules
1. Business rules live in `src/server/services`. Pages, server actions and API routes only call services.
2. Authorise on the server in every service function: role, and district scope for OFFICE users (BR-04).
4. Requesters see a result only when `released_at` is not null (BR-01). Only SCIENTIST can verify and release (BR-03). Only SCIENTIST can publish early-warning alerts (BR-05).
5. SMS goes only to users with `sms_opt_in` true (BR-07). Services write `message_log` rows; they never call the provider directly.
6. Never edit `src/db/auth-schema.ts`. Generate it with the Better Auth CLI.
7. All database changes go through drizzle-kit migrations. Never edit the database by hand.
8. Validate all input with zod schemas in `src/server/validators`, shared by actions and routes.
9. All user-facing text comes from `messages/ne.json` and `messages/en.json`. Nepali is the default. Use Unicode and a Devanagari font.
10. Reports, samples and results are never physically deleted. Use status fields.
11. Exact coordinates and phone numbers are visible only to authorised staff roles (NFR-09).
12. Parameterised queries only, through Drizzle. No raw string-built SQL.

## Working agreement
- Plan first, then implement. State which files you will create or change.
- Keep changes small. One build step per session.
- Before finishing: run `npm run typecheck`, `npm run lint`, `npm run test`. Report what you ran and the result.
- Next.js and Better Auth APIs change between versions. Read the installed version's docs instead of relying on memory.
- If a spec is unclear or two documents disagree, stop and ask. Do not guess.
- Do not add features marked Phase 2 or out of scope (GIS, AI triage, Ministry integration, payments, native app).
- Never commit secrets. Update `.env.example` when adding a variable.

## Schema rules (v1)
- **PK/FK types:** Domain tables use `integer GENERATED ALWAYS AS IDENTITY` primary keys. All FKs to Better Auth `user.id` use `text`. Never UUID for domain tables.
- **Role enforcement:** Roles live in `two categories one for staff and other for farmer` in db not better auth use our own roles see the schema.ts . Authorization is done in `src/lib/session.ts` by querying `user.role` and `staff_profiles.district_id` directly — do NOT use Better Auth's access-control feature.
- **Sample status history:** `sample_status_history` table is added manually for MVP (Step 2 migration).
- **SMS:** Twilio. **Object storage:** Cloudflare R2. **Package manager:** npm.
- Frontend sessions must not modify files under src/server, src/lib/session.ts, src/auth.ts, src/db or any *.test.ts file.
If a change there seems necessary, stop and write it under "Requests to backend".
Every session ends with npm run build and npm test passing. If a change breaks the build, undo it and report; never fix forward across many files.
Do not run git reset, git clean or git checkout -- ; I do the commits.
Do not start unless `git status` is clean. I commit before each session.
Never run git reset, git clean, git restore, git checkout -- or git stash.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
