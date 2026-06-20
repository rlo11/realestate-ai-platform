# n8n Import Runbook — Phase 15 Automation Workflows

**Owner:** Plan 15-02 (master runbook).
**Scope:** Step-by-step procedure for importing the five shared sub-workflows (and, in later plans, the four primary workflows) onto the live n8n instance on VPS-1.

Per-plan import sections (Plans 15-04 through 15-07) live under `automation/docs/n8n-import-runbook/` and are indexed from `automation/docs/n8n-import-runbook/INDEX.md`. Keeping the master separate from per-plan addenda prevents Wave 2/3 merge conflicts.

---

## 0. Prerequisites

### Tooling on your workstation
- `jq` — `sudo apt install jq` on Ubuntu/WSL, `brew install jq` on macOS. Required for the plan's automated verify blocks (Plans 15-02 onward). If you cannot install, the Python fallback works: `python3 -c "import json; json.load(open('file.json'))"` validates JSON and `python3 -c "import json; d=json.load(open('file.json')); print(len(d['nodes']))"` counts nodes.
- SSH access to VPS-1 (`ssh vps1` — note: alias has no `-1` suffix; `~/.ssh/config` defines `vps1` for VPS-1 and `vps2` for VPS-2/Twenty CRM).
- `curl` (for the CHATWOOT API calls below).

### n8n access
- Open https://auto.marea-capital.example in a browser.
- Log in with the existing n8n owner account (Ops).

### Environment files
- VPS-1 env lives at `/opt/marea/.env`. You need `CHATWOOT_USER_API_TOKEN` from there to provision the "Chatwoot User API" n8n credential.

---

## 1. Credentials on n8n

Phase 14 already pre-provisioned the Twenty CRM credential. Phase 15 adds one more (Chatwoot).

| Credential name       | Type                | Status after Phase 14 | Header name          | Header value source                 |
| --------------------- | ------------------- | --------------------- | -------------------- | ----------------------------------- |
| `Twenty CRM API`      | HTTP Header Auth    | Provisioned           | `Authorization`      | `Bearer <TWENTY_API_KEY>`           |
| `Chatwoot User API`   | HTTP Header Auth    | **To be created**     | `api_access_token`   | `<CHATWOOT_USER_API_TOKEN>`         |

### 1.1 Creating the Chatwoot User API credential (if missing)

1. In the n8n UI → **Credentials** → **+ New** → **HTTP Header Auth**.
2. Name: `Chatwoot User API` (spelled exactly as listed above — every Phase 15 sub-workflow references it by this name).
3. Header Name: `api_access_token`
4. Header Value: contents of `CHATWOOT_USER_API_TOKEN` from VPS-1's `/opt/marea/.env`. Fetch it with:
   ```bash
   ssh vps1 "grep CHATWOOT_USER_API_TOKEN /opt/marea/.env | cut -d= -f2"
   ```
5. Save. Verify by running `POST /api/v1/accounts/1/profile/availability` from a test HTTP Request node; expected `200` with `{"availability": "..."}`.

**Why user token, not AgentBot token (Pitfall 3):** Chatwoot filters AgentBot-authored mentions from the agent-notification dispatch path. Using the AgentBot token that bot-handler already uses would render the markdown correctly but NOT fire Sales Lead's mobile push. Only user-token-authored mentions notify.

---

## 2. Workflow Variables

Before activating `15-sub-chatwoot-mention` and `15-sub-chatwoot-mention-ops`, set the two user-ID variables via **Workflow Settings → Variables** (per-workflow) OR **Settings → Variables** (instance-wide — available on n8n cloud / self-hosted 1.x with the feature flag).

| Variable name       | Holds                                         | How to fetch                                                                                                                                                                  | Value (fill during import) |
| ------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `SALES_LEAD_USER_ID`     | Sales Lead's Chatwoot user `id` (integer)          | `ssh vps1 "curl -s http://chatwoot-rails:3000/api/v1/accounts/1/agents -H 'api_access_token: $(grep CHATWOOT_USER_API_TOKEN /opt/marea/.env \| cut -d= -f2)' \| jq '.[] \| select(.email==\"info@marea-capital.example\") \| .id'"` | _pending_                  |
| `OPS_USER_ID`   | Ops's Chatwoot user `id` (integer)        | Same command with `.email==\"dev@example.com\" or .email==\"dev@example.com\"`                                                                                           | _pending_                  |

If Sales Lead's Chatwoot profile is not yet provisioned under `info@marea-capital.example`, use Ops's ID in `SALES_LEAD_USER_ID` temporarily and re-wire once Sales Lead logs in — document the swap date below.

---

## 3. Importing the five shared sub-workflows

### 3.1 Import order (dependencies)

The sub-workflows have no inter-dependencies among themselves (no Execute Workflow between them), so any import order works. Recommended order optimizes smoke-test flow:

1. `15-sub-phone-normalize.json` — pure JS, zero external calls. Fastest smoke test.
2. `15-sub-twenty-upsert-person.json` — depends on `Twenty CRM API` credential + correct wire-keys for Person custom fields.
3. `15-sub-twenty-upsert-opportunity.json` — depends on a real Person ID from step 2 + confirmed stage wire-values.
4. `15-sub-chatwoot-mention.json` — depends on `Chatwoot User API` credential + `SALES_LEAD_USER_ID`.
5. `15-sub-chatwoot-mention-ops.json` — depends on `Chatwoot User API` credential + `OPS_USER_ID`.

### 3.2 Per-file import procedure

For each JSON file in `automation/n8n/shared/`:

1. In the n8n UI, click **+ Workflow** (top right) → **Import from File** → select the JSON.
2. **Before saving**, verify:
   - Every HTTP Request node shows a green "credentials mapped" indicator. If red, click the node → set the credential to the matching name from §1 above.
   - For `15-sub-chatwoot-mention` and the `-ops` variant: open **Workflow Settings → Variables** (or the instance Variables page) and confirm `SALES_LEAD_USER_ID` / `OPS_USER_ID` are set to the values from §2. Without these, the Code node's `throw new Error(...)` fires on first execute.
3. Click **Save**.
4. Copy the workflow ID from the URL (`/workflow/{id}`) and record it in the table in §4 below.
5. Toggle **Active** = ON (top right).

### 3.3 Error-workflow binding (`15-sub-twenty-upsert-person` only)

This sub-workflow's export ships with `settings.errorWorkflow = ""` (empty). After Plan 15-06 lands and `15-dead-letter` has a stable workflow ID, return here and:

1. Open `15-sub-twenty-upsert-person` → **Workflow Settings**.
2. Set **Error Workflow** = `15-dead-letter` (pick from dropdown).
3. Save and re-activate.

Leaving it unbound on first import is intentional — Plan 15-06 owns that workflow.

---

## 4. Live workflow IDs (fill in during import)

| Filename                                          | n8n Workflow ID    | Active? | Imported on (YYYY-MM-DD) | Notes                                                       |
| ------------------------------------------------- | ------------------ | ------- | ------------------------ | ----------------------------------------------------------- |
| `15-sub-phone-normalize.json`                     | as0mKJcfWDLkm8cI   | Yes     | 2026-05-29               | Smoke tests passed 2026-05-29                               |
| `15-sub-twenty-upsert-person.json`                | OjEBXptNcSyhiAqx   | Yes     | 2026-05-29               | Error workflow pending 15-06                                |
| `15-sub-twenty-upsert-opportunity.json`           | SUh1YQy9UhQf8iqv   | Yes     | 2026-05-29               |                                                             |
| `15-sub-chatwoot-mention.json`                    | MimLXB3dnXyIuUG5   | Yes     | 2026-05-29               | Requires `SALES_LEAD_USER_ID`                                    |
| `15-sub-chatwoot-mention-ops.json`            | 0r8UkIKXSxB0U1o4   | Yes     | 2026-05-29               | Requires `OPS_USER_ID`                                  |

Fill the `n8n Workflow ID` column from the URL after saving (e.g., `/workflow/abc123XYZ` → `abc123XYZ`). Plans 15-04..15-07 need these IDs to wire up their **Execute Workflow** nodes; without stable IDs the primary workflows can't be saved.

---

## 5. Smoke test (Plan 15-02 Task 3 checkpoint)

Execute each sub-workflow manually from the n8n UI (**Execute Workflow** button with a test payload). Expected results:

### 5.1 `15-sub-phone-normalize`

**Payload:**
```json
{ "phone": "9985550123" }
```
**Expect:** `{"phone_e164": "+529985550123"}`

Also test:
- `{"phone": "+1 (555) 123-4567"}` → `{"phone_e164": "+15551234567"}`
- `{"phone": ""}` → `{"phone_e164": ""}`
- `{"phone": "call me"}` → `{"phone_e164": ""}`

### 5.2 `15-sub-twenty-upsert-person`

**Payload:** (use UPPER_SNAKE wire-values per `automation/docs/webhook-contracts.md`; the fixture `bot-handler/tests/fixtures/envelope-web-chat.json` will be created by Plan 15-03)
```json
{
  "name": "Juan Pérez Test",
  "phone_e164": "+529843000001",
  "email": "juan.perez.test@example.com",
  "development_interest": ["MAREA_33"],
  "budget_range": "RANGE_250K_500K",
  "buyer_type": "INVESTOR",
  "nationality": "MEXICAN",
  "timeline": "NEAR_TERM",
  "lead_source": "OTHER",
  "qualification_summary": "Phase 15-02 Task 3 smoke test",
  "ai_conversation_append": ""
}
```
(For live smoke-test the `lead_source="OTHER"` avoids polluting a real channel bucket. The primary workflows in Plans 15-04..15-07 will set `WEB_CHAT` / `WHATSAPP` / `CONTACT_FORM` / `VOICE_CALL` based on channel.)

**Expect (first run):** HTTP 201 on the `POST /rest/people` node; output `{"person_id": "<uuid>", "created": true, "previous_fields": {}}`.
**Expect (second run with same payload):** dedup hit on phone; HTTP 200 on `PATCH /rest/people/{id}`; output `{"person_id": "<uuid-same-as-first>", "created": false, "previous_fields": {...}}`.

**If this fails:** capture the Twenty response body. `webhook-contracts.md` was captured via live GET 2026-04-23 — if wire-keys have since drifted, re-run the capture commands in its §"Capture commands" section and update both that file and this sub-workflow in the same commit.

### 5.3 `15-sub-twenty-upsert-opportunity`

**Payload:** (use UPPER_SNAKE wire-values; the `person_id` is from §5.2)
```json
{
  "person_id": "<uuid-from-5.2>",
  "development_interest": ["MAREA_33"],
  "budget_range": "RANGE_250K_500K",
  "name": "Juan Pérez Test"
}
```
**Expect (first run):** `{"opportunity_id": "<uuid>", "action": "created"}` + Twenty `POST /rest/opportunities` returning 201 with stage wire-value `NUEVO`.
**Expect (second run, same payload):** reuse path — `{"opportunity_id": "<same-uuid>", "action": "updated_open"}`.

**If the `stage[in]:[...]` filter returns 400:** swap the `OPEN_STAGES` handling in the "compute amount + opportunity_name" Code node to the compound form documented in `webhook-contracts.md §Returning-Opportunity reuse query` Variant B:
```javascript
const orTerms = OPEN_STAGES.map(s => `stage[eq]:${s}`).join(',');
const filter_open_stages = `and(pointOfContactId[eq]:"${$json.person_id}",or(${orTerms}))`;
```
Note: the `NEGOCIACION` wire-value has NO accent (Phase 14 enum-safety strip) even though the display label retains `Negociación`. Using the accented form in the filter will miss matches.

### 5.4 `15-sub-chatwoot-mention`

**Payload:**
```json
{ "account_id": 1, "conversation_id": 42, "summary_text": "Smoke test Phase 15-02" }
```
(substitute `conversation_id` with any real conversation on inbox 1 or inbox 2).

**Expect:** HTTP 200 on `POST /api/v1/accounts/1/conversations/42/messages` + Sales Lead's mobile buzzes within 30 seconds. Output `{"message_id": <int>, "mention_user_id": <SALES_LEAD_USER_ID>}`.

**If no push fires:** (a) confirm Sales Lead installed the Chatwoot mobile app and enabled notifications in Profile → Notifications → "New mention", (b) re-check the credential is the user-token variant not AgentBot, (c) confirm `SALES_LEAD_USER_ID` matches an active agent on account 1.

### 5.5 `15-sub-chatwoot-mention-ops`

Same payload as §5.4 with any valid `conversation_id`. **Expect:** Ops's mobile buzzes.

---

## 6. Acceptance

Plan 15-02 Task 3 is approved when:

- [ ] All 5 sub-workflows have workflow IDs filled in §4 and are toggled Active.
- [ ] `Twenty CRM API` credential exists and the two Twenty-calling sub-workflows use it.
- [ ] `Chatwoot User API` credential exists and the two Chatwoot-calling sub-workflows use it.
- [ ] `SALES_LEAD_USER_ID` and `OPS_USER_ID` workflow variables are set.
- [ ] All five smoke tests in §5 pass (or any failures are documented with corrective action in `webhook-contracts.md`).
- [ ] One line appended to `the planning notes`: `## Plan 15-02 checkpoint approved <ISO8601 datetime>`

The automated verify block in Plan 15-02 Task 3 greps for that line as its pass condition.

---

## Appendix A — Known Deviations Log (Plan 15-02 import)

| ID | Severity | Summary | Action |
|----|----------|---------|--------|
| D1 | COSMETIC | n8n version uses Publish (versioning) instead of Active toggle. "Published" (green) = Active. | Future imports: don't chase a missing Active toggle — look for Publish button. |
| D2 | TECH_DEBT | Instance Variables paywalled. SALES_LEAD_USER_ID=1 and OPS_USER_ID=1 hardcoded in live "build mention content" Code nodes of 15-sub-chatwoot-mention and -ops. Source JSONs still use $vars references. | Future re-imports of these 2 workflows require same hardcoding step. Consider per-workflow Variables (free) as polish task. |
| D3 | KNOWN_ISSUE | Imported workflows sometimes auto-bind to wrong credentials on URL import (Twenty POST node bound to Chatwoot credential — caught by Test 3 FORBIDDEN). | For Plans 15-04..15-07: explicitly verify EACH HTTP node's credential mapping before saving. Don't assume auto-bind is correct. |
