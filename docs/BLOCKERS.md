# NPPRC-DRES Blockers Log

## Active Blockers

### B-01: Step 5 — Notices, advisories, early-warning alerts require V2 table `notices`
**Task:** "Notices and advisories with crop and district filters and severity", "Early-warning type restricted to SCIENTIST; expiry date supported", "Board filtered to the user's crop and district"
**Blocking:** The `notices` table is defined in DB.md as Version 2 (Phase 2) — not present in `src/lib/db/schema/business-schema.ts` (Version 1/MVP schema).
**Conflicting sources:** BUILD-PLAN.md Step 5 includes these items; DB.md Section 3.2 lists `notices` as Version 2 table; SRS FR-05.1–5.4 are MVP priority M.
**Action:** Decision needed — (a) add `notices` table migration in MVP, or (b) move these items to Phase 2 in BUILD-PLAN.

### B-02: Step 5 — Events calendar requires V2 table `events`
**Task:** "Events calendar (can follow if time is short)"
**Blocking:** The `events` table is defined in DB.md as Version 2 (Phase 2) — not present in `src/lib/db/schema/business-schema.ts`.
**Conflicting sources:** BUILD-PLAN.md Step 5 includes this; DB.md Section 3.2 lists `events` as Version 2; SRS FR-05.5 and FR-07.5 are priority S (should).
**Action:** Decision needed — (a) add `events` table migration in MVP, or (b) move to Phase 2.

### B-03: Step 6 — `message_log` table required for SMS/in-app notification queue
**Task:** "`message_log` rows written by services; `console` SMS driver sends them"
**Blocking:** The `message_log` table is defined in DB.md as Version 2 — not present in Version 1 schema.
**Conflicting sources:** BUILD-PLAN.md Step 6 references `message_log`; DB.md Section 3.2 lists `message_log` as Version 2; SRS BR-07 and FR-03.5, FR-07.3 reference SMS queue.
**Action:** Decision needed — (a) add `message_log` table migration in MVP, or (b) use a temporary table/approach for MVP.

### B-04: Step 7 — `audit_log` table required for audit trail
**Task:** "Audit log for account and role changes"
**Blocking:** The `audit_log` table is defined in DB.md as Version 2 — not present in Version 1 schema.
**Conflicting sources:** BUILD-PLAN.md Step 7 includes this; DB.md Section 3.2 lists `audit_log` as Version 2; SRS FR-08.3 and NFR-15 require audit trail.
**Action:** Decision needed — (a) add `audit_log` table migration in MVP, or (b) defer audit logging to Phase 2.

### B-05: Step 7 — Admin screen for users and roles (partially blocked by Better Auth admin API mismatch)
**Task:** "Admin screen for users and roles"
**Blocking:** Current `admin.ts` service uses `auth.api.createUser`, `auth.api.admin.banUser`, etc. which may not match the installed Better Auth version's admin plugin API. Tests fail with "auth.api.createUser is not a function".
**Conflicting sources:** PROJECTSTRUCTURE.md §5.1 lists Better Auth admin endpoints; current auth.ts uses `admin()` plugin but service calls don't match.
**Action:** Verify Better Auth admin plugin API for v1.7.14 and update service calls, or implement admin user management via direct DB operations.

---

## Resolved Blockers

None yet.

---

## Process
When a blocker is encountered:
1. Write the question and conflicting sources here.
2. Skip the blocked item (leave checkbox unchecked in BUILD-PLAN.md with "(blocked: ...)" annotation).
3. Continue with unblocked work.
4. When all remaining items are blocked, stop and summarise blockers for stakeholder decision.