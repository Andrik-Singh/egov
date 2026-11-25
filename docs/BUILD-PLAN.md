# NPPRC-DRES MVP Build Plan

Goal: the core loop works end to end.
**Office registers a farmer, submits a report, lab registers a sample, status moves to testing, scientist verifies and releases, farmer sees the result.**

Rules: follow AGENTS.md execution loop. Commit after every step.

Spec references: PRD = `docs/PRD.md`, SRS = `docs/SRS.md`, DB = `docs/DB.md`, PS = `docs/PROJECTSTRUCTURE.md`.

---

## Step 1. Foundation (auth, roles, database)
Read: PS build order and layout, DB, SRS FR-01, NFR-06/07/08.
- [ ] Next.js app, TypeScript, npm, lint, vitest
- [ ] Drizzle config, schema from DB, first migration applied
- [ ] Better Auth with email/password and phone-number plugin; generate `auth-schema.ts` with the CLI
- [ ] Roles in `user_roles` table: farmer, office, lab, scientist, info, admin (stored lower case)
- [ ] The roles should be done in db level and no farmer can switch to other roles and vice versa
- [ ] `requireRole()` helper and route protection (implemented via `src/lib/session.ts` helpers: `getRoles`, `requireAuthAndRoles`, `requireDistrictScope`)
- [ ] `scripts/seed.ts`: first admin, districts, municipalities, crops (tomato, potato first), a few diseases
- [ ] SMS provider interface with a `console` driver (prints OTP and messages)
- [ ] `messages/ne.json` and `messages/en.json`, Nepali default, language toggle
Done when: you can sign up, log in, see a role-based home page, and tests pass.

## Step 2. Farmers and offices (M1, M7)
Read: SRS FR-01, BR-04, BR-06, UC-05.
- [ ] Profile page (name, phone, district, municipality, ward, language, SMS opt-in)
- [ ] OFFICE registers a farmer without login (stores registering user)
- [ ] District scoping: OFFICE sees only farmers in their district
- [ ] Office directory (read-only list)
- [ ] Tests: duplicate phone rejected, OFFICE cannot act outside district
Done when: an office user can register a farmer and a second office cannot see them.

## Step 3. Disease reports (M2)
Read: SRS FR-02, UC-01, report status model 5.2.
- [ ] New report form: crop, symptoms, optional photos, location (district, municipality, ward, optional GPS)
- [ ] Photo upload with client-side compression and server size limit; storage driver **ImageKit** (local driver in dev)
- [ ] Report code `RPT-YYYY-NNNNNN`
- [ ] Self-service and office-assisted (channel field) submission
- [ ] My reports list and detail with status
- [ ] Scientist report list with filters (crop, district, status)
- [ ] Tests: validation, ownership, assisted channel
Done when: a farmer and an office user can both submit a report and the scientist can see it.

## Step 4. Samples and results (M4), the core loop
Read: SRS FR-03, FR-06, BR-01/02/03, UC-02, section 5.1.
- [ ] Scientist requests a sample from a report (report moves to `sample_requested`)
- [ ] LAB registers sample, links to report, assigns sample code
- [ ] Status moves use the transitions table, each in a transaction with a history row
- [ ] LAB enters result (`result_ready`); SCIENTIST verifies and releases (`released`, sets `released_at`)
- [ ] Requester sees status timeline always, result only after release
- [ ] Rejection requires a reason
- [ ] Overdue samples view for lab staff
- [ ] Audit log row for every release
- [ ] Tests: illegal transitions blocked, LAB cannot release, requester cannot read unreleased result
Done when: the full loop in the goal runs by hand in the browser and in an integration test.

## Step 5. Queries, notices, events (M3, M5, M6)
Read: SRS FR-04, FR-05, FR-07, BR-05, UC-03, UC-04.
- [ ] Query threads (optionally linked to a report); scientist replies and closes
- [ ] Notices and advisories with crop and district filters and severity **(blocked: needs V2 table `notices`)**
- [ ] Early-warning type restricted to SCIENTIST; expiry date supported **(blocked: needs V2 table `notices`)**
- [ ] Board filtered to the user's crop and district **(blocked: needs V2 table `notices`)**
- [ ] Events calendar (can follow if time is short) **(blocked: needs V2 table `events`)**
- [ ] Tests: BR-05, filtering
Done when: a scientist publishes an alert and only matching users see it.

## Step 6. Notifications (M8, minimum)
Read: SRS FR-05, BR-07, NFR-16.
- [ ] In-app notification list for status changes, replies, alerts
- [ ] `message_log` rows written by services; `console` SMS driver sends them **(blocked: needs V2 table `message_log`)**
- [ ] BR-07: only `sms_opt_in` users are queued
- [ ] Real SMS provider: defer until the provider decision is made
Done when: a released result and a published alert create log entries for the right users only.

## Step 7. Hardening
Read: SRS section 3.3, NFR-01 to NFR-16.
- [ ] Rate limits on login, OTP, uploads, query creation
- [ ] Audit log for account and role changes **(blocked: needs V2 table `audit_log`)**
- [ ] Mobile pass at 360 px width, large touch targets, one task per screen
- [ ] Hide phone numbers and exact coordinates from non-authorised roles
- [ ] Admin screen for users and roles
- [ ] README with deploy steps, backup and restore notes
- [ ] End-to-end test of the core loop
Done when: the checklist above passes and a new person can deploy from the README.

---

## Deferred (do not build in the MVP)
Real SMS provider and delivery webhooks, cron aging job, CSV export, settings screens, GIS map, early-warning analytics, AI photo triage, Ministry integration, payments, native app.

## Open decisions to raise with NPPRC
SMS provider and who pays. Hosting and system owner. Photo size limits and retention. Which lab results are public to the requester. Pilot districts and crops. Relationship to GeoKrishi.