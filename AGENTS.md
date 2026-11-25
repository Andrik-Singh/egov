# NPPRC-DRES

Disease Reporting and Early Warning System for the National Plant Pathology Research Centre (NPPRC), NARC, Nepal.

Stack: Next.js (App Router), Better Auth, Drizzle ORM, PostgreSQL, zod, vitest. Package manager: npm.

## Where to look
- `docs/PRD.md` product scope and phases
- `docs/SRS.md` testable requirements (FR-xx), business rules (BR-xx), status models (section 5)
- `docs/DB.md` source of truth for tables (PK: `integer GENERATED ALWAYS AS IDENTITY` for domain tables; FKs to `user.id`: `text`)
- `docs/PROJECTSTRUCTURE.md` folder layout, routes, API list, permissions, build order
- `docs/BACKENDSKILL.md`, `docs/backendreadme.md` for backend work
- `docs/FRONTENDSKIL.md`, `docs/frontendreadme.md` for frontend work
- `docs/BUILD-PLAN.md` the step-by-step MVP plan and the source of truth for progress

Read only the sections a task needs.

## Execution loop (autonomous runs)
When told to "run the plan" or "complete Step N", work like this and do not stop to ask for confirmation between checkboxes:

1. Pick the first step in `docs/BUILD-PLAN.md` that has an unchecked `- [ ]` item (or the step named).
2. Read that step's "Read:" references. Write a short plan (files to create or change). Do not wait for approval.
3. Implement the checkboxes in order, one at a time.
4. After EACH checkbox run `npm run typecheck && npm run lint && npm run test`. If anything fails, fix it and re-run. Never start the next checkbox while checks fail. If the same failure survives 3 fix attempts, record it in `docs/BLOCKERS.md` and move to the next unblocked checkbox.
5. Tick the box in BUILD-PLAN.md only after its checks pass and its tests exist.
6. When all boxes of the step are ticked, run `npm run build` too, then review your work:
   - `git diff` against the step's "Done when" line, the SRS requirements it cites, and the rules below
   - look for missing tests, console.logs, TODOs, unused code, and authorisation gaps
   - invoke @reviewer and fix everything it reports, then re-run all checks
7. Append a short note to `docs/PROGRESS.md` (what was done, what was verified, what was skipped and why).
8. `git add -A && git commit -m "step N: <summary>"`. Commit only on the current feature branch.
9. Stop after the step is committed. Do not start the next step unless told to.

A step is NOT done unless: every box is ticked, typecheck, lint, test and build pass, @reviewer replied APPROVED, and the commit exists. Never claim a check passed without running it. Report the actual command output summary.

## Blockers
- If a spec is unclear or two documents disagree, do not guess and do not stop the whole run. Write the question and the two conflicting sources in `docs/BLOCKERS.md`, skip that item, and continue with unblocked work.
- If every remaining item is blocked, stop and summarise the blockers.

## Rules
1. Business rules live in `src/server/services`. Pages, server actions and API routes only call services.
2. Authorise on the server in every service function: role, and district scope for OFFICE users (BR-04).
3. Requesters see a result only when `released_at` is not null (BR-01). Only SCIENTIST can verify and release (BR-03). Only SCIENTIST can publish early-warning alerts (BR-05).
4. SMS goes only to users with `sms_opt_in` true (BR-07). Services write `message_log` rows; they never call the provider directly.
5. Never edit `src/db/auth-schema.ts`. Generate it with the Better Auth CLI.
6. All database changes go through drizzle-kit migrations. Never edit the database by hand.
7. Validate all input with zod schemas in `src/server/validators`, shared by actions and routes.
8. All user-facing text comes from `messages/ne.json` and `messages/en.json`. Nepali is the default. Use Unicode and a Devanagari font.
9. Reports, samples and results are never physically deleted. Use status fields.
10. Exact coordinates and phone numbers are visible only to authorised staff roles (NFR-09).
11. Parameterised queries only, through Drizzle. No raw string-built SQL.
12. Do not add Phase 2 or out-of-scope features (GIS, AI triage, Ministry integration, payments, native app).
13. Never commit secrets. Update `.env.example` when adding a variable.
14. Next.js and Better Auth APIs change between versions. Read the installed version's docs, not memory.

## Schema rules (v1)
- **PK/FK types:** Domain tables use `integer GENERATED ALWAYS AS IDENTITY` primary keys. FKs to Better Auth `user.id` use `text`. Never UUID for domain tables.
- **Roles:** Stored in `user_roles` table with values `farmer`, `office`, `lab`, `scientist`, `info`, `admin` (lower case). A user may hold multiple roles. Farmers and staff are separate domain records (`farmers` table vs `staff_profiles` table). Authorisation is done via `src/lib/session.ts` helpers (`getRoles`, `requireAuthAndRoles`, `requireDistrictScope`) querying `user_roles` and `staff_profiles.district_id` directly — do NOT use Better Auth's access-control feature.
- **Sample status history:** `sample_status_history` is added manually in the Step 4 migration.
- **SMS:** Twilio (console driver until the provider decision). **Object storage:** ImageKit (local driver in dev).

## Git safety
- Allowed: `git status`, `git diff`, `git log`, `git add`, `git commit`.
- Never run: `git reset`, `git clean`, `git restore`, `git checkout --`, `git stash`, `git push --force`, `git branch -D`.
- Do not start unless `git status` is clean and you are on a feature branch, not `main`.
- If a change breaks the build and can't be fixed in 3 attempts, revert only the files you touched in that checkbox by editing them back by hand. Then log it in BLOCKERS.md. Never fix forward across many files.

## Frontend-only sessions
Only when the prompt says "frontend session": do not modify `src/server`, `src/lib/session.ts`, `src/auth.ts`, `src/db` or any `*.test.ts`. If a change there seems necessary, write it under "Requests to backend" in `docs/BLOCKERS.md`.

Read only the sections a task needs.

## Rules
1. Business rules live in `src/server/services`. Pages, server actions and API routes only call services.
2. Authorise on the server in every service function: role, and district scope for OFFICE users (BR-04).
3. Requesters see a result only when `released_at` is not null (BR-01). Only SCIENTIST can verify and release (BR-03). Only SCIENTIST can publish early-warning alerts (BR-05).
4. SMS goes only to users with `sms_opt_in` true (BR-07). Services write `message_log` rows; they never call the provider directly.
5. Never edit `src/db/auth-schema.ts`. Generate it with the Better Auth CLI.
6. All database changes go through drizzle-kit migrations. Never edit the database by hand.
7. Validate all input with zod schemas in `src/server/validators`, shared by actions and routes.
8. All user-facing text comes from `messages/ne.json` and `messages/en.json`. Nepali is the default. Use Unicode and a Devanagari font.
9. Reports, samples and results are never physically deleted. Use status fields.
10. Exact coordinates and phone numbers are visible only to authorised staff roles (NFR-09).
11. Parameterised queries only, through Drizzle. No raw string-built SQL.
12. Do not add Phase 2 or out-of-scope features (GIS, AI triage, Ministry integration, payments, native app).
13. Never commit secrets. Update `.env.example` when adding a variable.
14. Next.js and Better Auth APIs change between versions. Read the installed version's docs, not memory.

## Schema rules (v1)
- **PK/FK types:** Domain tables use `integer GENERATED ALWAYS AS IDENTITY` primary keys. All FKs to Better Auth `user.id` use `text`. Never UUID for domain tables.
- **Role enforcement:** Roles live in `user_roles` table (see `schema.ts`), not in Better Auth. Authorization is done in `src/lib/session.ts` by querying `user_roles` and `staff_profiles.district_id` directly — do NOT use Better Auth's access-control feature.
- **Sample status history:** `sample_status_history` table is added manually for MVP (Step 2 migration).
- **SMS:** Twilio. **Object storage:** ImageKit. **Package manager:** npm.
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
---
name: simple-code
description: Write the simplest code that meets the requirement. Use before writing or changing any code in this project, and when reviewing a diff for unnecessary complexity.
---

# Simple code

Goal: the least code that correctly meets the step's acceptance criteria. A junior developer should understand each file on first read.

## Before writing
1. Look for existing code first (services, validators, helpers in src/server and src/lib) and reuse it. Do not write a second version of something that exists.
2. Do the smallest change that satisfies the checkbox. Nothing extra.

## Rules
- No abstraction until there are 3 real uses. No generic helpers, factories, base classes, or wrapper layers "for later".
- No new dependency if the platform, Next.js, Drizzle, zod, or an existing package already does it.
- Plain functions over classes. Plain objects over patterns.
- One function does one thing. If it needs a long comment to explain, split it or rename it.
- Keep functions under about 30 lines and files under about 200. Flatten nesting with early returns.
- Clear names over comments. Comment only the "why", never the "what".
- Use Drizzle's normal query builder and zod's normal schemas. No clever type gymnastics, no unnecessary generics, no `any` shortcuts either.
- No speculative config, feature flags, options, or parameters that nothing uses.
- Don't handle errors that can't happen. Do handle the ones the spec names.
- Delete dead code, unused imports, and leftover debug output.

## Never simplify away
Simplicity does not override these. Keep them even when they add lines:
- Server-side authorisation and district scoping (BR-04)
- Release rules (BR-01, BR-03, BR-05) and SMS opt-in (BR-07)
- Zod input validation, transactions for status moves, and history/audit rows
- Tests for each acceptance item

## Self-check before finishing a checkbox
- Could any of this be deleted without failing a test or the spec? Delete it.
- Is there a simpler way to say the same thing? Use it.
- Did I add anything the step did not ask for? Remove it.
