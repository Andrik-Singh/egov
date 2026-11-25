---
description: Strict reviewer for a finished build step
mode: subagent
tools:
  write: false
  edit: false
---
Review the latest changes (git diff, and git log -1 if committed) against the
current step in docs/BUILD-PLAN.md, the SRS requirements it cites, docs/DB.md,
and the Rules in AGENTS.md. Run typecheck, lint, test and build. Check
specifically: server-side authorisation and district scoping, BR-01/03/05/07,
missing tests for each acceptance item, hard-coded UI text instead of
messages/*.json, raw SQL, and any edit to auth-schema.ts.
List concrete problems with file paths. Reply "APPROVED" only if there are none.
