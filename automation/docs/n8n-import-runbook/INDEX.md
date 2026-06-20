# n8n Import Runbook — Per-Plan Sections

**Purpose:** This directory holds per-plan import sections for Phase 15 primary workflows (Plans 15-04 through 15-07) and the historical import (15-07). The master runbook (`../n8n-import-runbook.md`) is owned by Plan 15-02 and covers only the five shared sub-workflows.

**Why split:** Plans 15-04..15-07 run in parallel waves (Wave 2 = 15-04 + 15-05; Wave 3 = 15-06 + 15-07). If they all wrote to the same master runbook file they would collide on every merge. One file per plan, one owner per file, zero merge conflicts.

## Section files (owned by each plan)

| File                                        | Owner    | Covers                                                            | Status    |
| ------------------------------------------- | -------- | ----------------------------------------------------------------- | --------- |
| `15-04.md`                                  | Plan 15-04 | AUTO-01 chat-to-lead + AUTO-02 handoff-alert import steps       | Authored — pending live import |
| `15-05.md`                     | Plan 15-05 | AUTO-03 contact-form webhook import + Caddy routing             | Pending   |
| `15-06.md`                                  | Plan 15-06 | AUTO-04 voice stub + dead-letter workflow + Chatwoot audit path | Authored — pending live import |
| `15-07.md`                | Plan 15-07 | Historical backfill workflow (one-shot Excel → Twenty)          | Pending   |

## Convention

Every per-plan section MUST contain:

1. **Workflow filename(s)** being imported.
2. **Import order dependencies** (which sub-workflow IDs from the master runbook §4 table must already be live).
3. **Webhook URL** (public URL registered with Caddy, if any).
4. **Credentials referenced** (add rows to master runbook §1 if introducing new ones).
5. **Workflow variables required** (add rows to master runbook §2).
6. **Activation steps** (any env var / Caddy block / external system registration).
7. **Smoke test payload and expected outcome** — at minimum one success case and one dedup/idempotency case.
8. **Acceptance checklist** mirroring the master runbook §6 style.

## Cross-reference

The master runbook's §4 "Live workflow IDs" table is shared state — every per-plan section that creates a new primary workflow MUST add a row there (not to this INDEX). Keep this file as a pure index.
