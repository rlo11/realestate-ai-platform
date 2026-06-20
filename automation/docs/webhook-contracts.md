# Phase 15 Webhook Contracts

**Captured:** 2026-04-23T00:20:00Z
**Captured by:** Plan 15-01 executor (an earlier commit, live GET via Tailscale)
**Source-of-truth:** live GET against Twenty v2.0.0 via Tailscale `http://100.64.0.20:3000` from VPS-1.

> All Phase 15 n8n workflows use the wire-names documented here. If Twenty's schema changes, re-run the capture commands in §"Capture commands" and update this file in a new commit.

> **VERIFIED against live Twenty (Phase 14 deployment) on 2026-04-23.** All wire-keys and stage wire-values in this document were obtained by GET-ing live Twenty, not inferred from research.

---

## Twenty Person — custom field wire-keys

All custom fields use **camelCase** wire-keys (not the Phase 14 logical snake_case names). Select option values use **UPPER_SNAKE_CASE** (not display labels).

| Logical name (Phase 14) | Wire-key (live GET) | Type | Example value |
|-------------------------|---------------------|------|---------------|
| whatsapp_number | `whatsappNumber` | PHONES (composite) | `{ "primaryPhoneNumber": "9985550123", "primaryPhoneCountryCode": "MX", "primaryPhoneCallingCode": "+52", "additionalPhones": [] }` |
| development_interest | `developmentInterest` | MULTI_SELECT | `["MAREA_33","SELVA_36"]` |
| budget_range | `budgetRange` | SELECT | `"RANGE_250K_500K"` |
| buyer_type | `buyerType` | SELECT | `"INVESTOR"` |
| nationality | `nationality` | SELECT | `"MEXICAN"` |
| timeline | `timeline` | SELECT | `"NEAR_TERM"` |
| lead_source | `leadSource` | SELECT | `"WEB_CHAT"` |
| lead_score | `leadScore` | NUMBER | `0` |
| qualification_summary | `qualificationSummary` | RICH_TEXT (composite) | `{ "blocknote": null, "markdown": "**Lead Qualified...**" }` |
| ai_conversation_summary | `aiConversationSummary` | RICH_TEXT (composite) | `{ "blocknote": null, "markdown": "" }` |

### Select / multi-select option values (exact wire-values)

**developmentInterest (MULTI_SELECT):**
- `"MAREA_33"` (display "Marea 33")
- `"SELVA_36"` (display "Selva 36")

**budgetRange (SELECT):**
- `"UNDER_250K"` (display "Under $250K")
- `"RANGE_250K_500K"` (display "$250K–$500K")
- `"RANGE_500K_1M"` (display "$500K–$1M")
- `"OVER_1M"` (display "Over $1M")
- `"UNKNOWN"` (display "Unknown")

**buyerType (SELECT):**
- `"INVESTOR"` · `"PRIMARY_RESIDENCE"` · `"VACATION_HOME"` · `"UNKNOWN"`

**nationality (SELECT):**
- `"MEXICAN"` · `"US"` · `"CANADIAN"` · `"EUROPEAN"` · `"OTHER"` · `"UNKNOWN"`

**timeline (SELECT):**
- `"IMMEDIATE"` (display "Immediate (<3mo)")
- `"NEAR_TERM"` (display "Near-term (3–6mo)")
- `"MID_TERM"` (display "Mid-term (6–12mo)")
- `"LONG_TERM"` (display "Long-term (12mo+)")
- `"UNKNOWN"`

**leadSource (SELECT):**
- `"WEB_CHAT"` · `"WHATSAPP"` · `"VOICE_CALL"` · `"CONTACT_FORM"` · `"REFERRAL"` · `"HISTORICAL_IMPORT"` · `"OTHER"`

> **IMPORTANT for n8n workflows:** the `inbox_id → lead_source` mapping node must emit UPPER_SNAKE wire-values, not the Phase 14 display labels. `inbox_id=1 → "WEB_CHAT"`, `inbox_id=2 → "WHATSAPP"`. AUTO-03 → `"CONTACT_FORM"`. AUTO-04 → `"VOICE_CALL"`. Historical import → `"HISTORICAL_IMPORT"`.

---

## Twenty Opportunity — stage enum wire-values

| Display label (Spanish) | Wire-value (UPPER_SNAKE, live GET) | Option UUID (Twenty) |
|-------------------------|-----------------------------------|-----------------------|
| Nuevo | `NUEVO` | `20202020-8e01-4afd-9c39-d2063097587a` |
| Contactado | `CONTACTADO` | `20202020-e685-4671-ac32-26d304dacb6e` |
| Calificado | `CALIFICADO` | `20202020-dde9-4acc-b5ca-f6531a8ecb4a` |
| Visita Agendada | `VISITA_AGENDADA` | `20202020-696e-4f6b-91bc-f413e9b2f654` |
| Negociación | `NEGOCIACION` *(no accent in wire-value)* | `20202020-0bb5-4a6f-a8b2-774bbad21104` |
| Reservado | `RESERVADO` | `886e1993-7bca-4e7b-be29-f8d56d8d7e25` |
| Cerrado | `CERRADO` | `81003b44-987a-47d8-8fca-a82cdda869f3` |
| Perdido | `PERDIDO` | *(see metadata GET 3 for id)* |

> **Note:** Phase 14 bootstrap stored the wire-value for "Negociación" as `NEGOCIACION` (no accent) to stay within SQL/enum safety. The display label retains the accent.

---

## Opportunity amount — USD composite mapping

Twenty `amount` field is a composite `{ amountMicros, currencyCode }` where `amountMicros = USD * 1_000_000`.

| budget_range (wire) | amountMicros | currencyCode |
|---------------------|-------------:|--------------|
| `UNDER_250K` | `200000000000` | `USD` |
| `RANGE_250K_500K` | `375000000000` | `USD` |
| `RANGE_500K_1M` | `750000000000` | `USD` |
| `OVER_1M` | `1500000000000` | `USD` |
| `UNKNOWN` / null | `null` (field omitted or `{ amountMicros: null, currencyCode: "USD" }`) | — |

---

## Dedup filter DSL (single round-trip)

Twenty's filter DSL uses `filter=field[op]:value` syntax, NOT bracket notation (`filter[field][eq]=v` returns 400).

`whatsappNumber` is a PHONES composite — filtering requires addressing the `primaryPhoneNumber` sub-field:

```
GET /rest/people?filter=whatsappNumber.primaryPhoneNumber[eq]:"+5219985550123"&limit=1
```

Compound OR (phone + email in a single round-trip):

```
GET /rest/people?filter=or(whatsappNumber.primaryPhoneNumber[eq]:"+5219985550123",emails.primaryEmail[eq]:"juan@example.com")&limit=1
```

**Confirmed HTTP 200 via live GET on 2026-04-23.** Plain `whatsappNumber[eq]:...` (no sub-field) returns 400 `Sub field "eq" not found for composite type: PHONES`.

---

## Returning-Opportunity reuse query

Confirmed both `stage[in]:[...]` and compound `or(stage[eq]:...,...)` return 200:

```
GET /rest/opportunities?filter=and(pointOfContactId[eq]:"<personId>",stage[in]:[NUEVO,CONTACTADO,CALIFICADO,VISITA_AGENDADA,NEGOCIACION,RESERVADO])
```

**Variant B (fallback if `stage[in]:[...]` ever breaks under a Twenty minor upgrade):**
```
GET /rest/opportunities?filter=and(pointOfContactId[eq]:"<personId>",or(stage[eq]:NUEVO,stage[eq]:CONTACTADO,stage[eq]:CALIFICADO,stage[eq]:VISITA_AGENDADA,stage[eq]:NEGOCIACION,stage[eq]:RESERVADO))
```

Both forms verified HTTP 200 on 2026-04-23.

---

## Chatwoot mention markdown (AUTO-02, dead-letter, hot alerts)

Chatwoot notification dispatcher scans message content via regex `\(mention://user/(\d+)/(.+?)\)`. A bare `"@sales-lead"` does NOT notify. Messages MUST use the markdown mention-link form:

```
[@Sales Lead](mention://user/{SALES_LEAD_USER_ID}/Sales%20Lead) {summary}
```

`SALES_LEAD_USER_ID` — fetched via:

```
curl http://chatwoot-rails:3000/api/v1/accounts/1/agents -H "api_access_token: ${CHATWOOT_USER_API_TOKEN}"
```

Look up by `email == 'info@marea-capital.example'` and store the numeric `id` as an n8n workflow variable. Never embed in markdown; never commit to git.

**Token caveat (Pitfall 3):** post the `@mention` private note using a **user API token** (`CHATWOOT_USER_API_TOKEN` — the one bot-handler already uses for GET ops), NOT the AgentBot token. AgentBot-authored mentions may not fire the notifier.

---

## Primary-path envelope (bot-handler → n8n)

Canonical shape: `bot-handler/tests/fixtures/envelope-web-chat.json`.
Pydantic model: `bot-handler/app/models.py::HandoffEnvelope` (added in Plan 15-03).

Fields: `lead_data` (LeadData), `conversation_id`, `account_id`, `inbox_id`, `source_language`, `private_note_text`, `idempotency_key`, `occurred_at`.

Idempotency key format: `"handoff-{conversation_id}-{first_handoff_message_id}"`.

Inbox → lead_source mapping (n8n-side Function node, emits wire-values above):
```javascript
const map = { 1: "WEB_CHAT", 2: "WHATSAPP" };
const lead_source = map[$json.inbox_id] || "OTHER";
```

---

## Contact-form envelope (browser → n8n)

Canonical shape: `bot-handler/tests/fixtures/contact-form-submission.json`.

Development-slug → `developmentInterest` multi-select mapping (n8n-side, emits wire-values above):
```javascript
const slugMap = {
  "marea-33":  ["MAREA_33"],
  "selva": ["SELVA_36"],
  "both":    ["MAREA_33", "SELVA_36"],
  "":        []
};
```

`leadSource` is always `"CONTACT_FORM"`.

---

## Retell post-call envelope (Phase 17 activates)

Canonical shape: `bot-handler/tests/fixtures/retell-call-analyzed.json`.

Subscribe to `event == 'call_analyzed'` ONLY. `call_started` and `call_ended` → reject with HTTP 200 `{ "ignored": true }` (Pitfall 9 — prevents duplicate Twenty writes from the same `call_id`).

Signature: header `x-retell-signature: v=<ts_ms>,d=<hmac_sha256_hex>`; HMAC over `raw_body + ts_ms` using `RETELL_API_KEY`; 5-minute skew window. Idempotency key `"retell-{call_id}"` (Pitfall 10 — Retell retries on 5xx/timeout up to 3×).

---

## Chatwoot audit envelope (pending → open)

Canonical shape: `bot-handler/tests/fixtures/chatwoot-status-changed.json`.

First node filter in `15-chatwoot-status-audit`:
```
event === 'conversation_status_changed'
  && status === 'open'
  && changed_attributes[0].status[0] === 'pending'
  && changed_attributes[0].status[1] === 'open'
```

Short-circuit with HTTP 200 + `{ "ignored": true }` otherwise (Pitfall 11 — every status change fires this webhook).

Dedup against primary path via idempotency table lookup for any `handoff-{conversation_id}-*` key in the last 10 minutes.

---

## Capture commands (re-run to re-confirm)

```bash
# Read token from VPS-2 (.env chmod 600, root only). NEVER echo the variable to logs.
TOKEN=$(ssh root@vps2 "grep ^TWENTY_API_KEY /opt/marea/vps2/.env | cut -d= -f2-")

# GET 1: Person record (confirms custom-field wire-keys in response JSON)
ssh root@vps1 "curl -sG 'http://100.64.0.20:3000/rest/people' \
  -H \"Authorization: Bearer ${TOKEN}\" \
  --data-urlencode 'limit=1' --data-urlencode 'depth=1'" | jq '.data.people[0]'

# GET 2: Opportunity record (confirms stage enum wire-value in response)
ssh root@vps1 "curl -sG 'http://100.64.0.20:3000/rest/opportunities' \
  -H \"Authorization: Bearer ${TOKEN}\" \
  --data-urlencode 'limit=1' --data-urlencode 'depth=1'" | jq '.data.opportunities[0]'

# GET 3: Metadata — definitive stage enum + Person custom-field catalog
ssh root@vps1 "curl -s 'http://100.64.0.20:3000/rest/metadata/objects' \
  -H \"Authorization: Bearer ${TOKEN}\"" | jq '.data.objects[]
    | select(.nameSingular=="opportunity" or .nameSingular=="person")
    | { name: .nameSingular,
        fields: [.fields[] | select(.isCustom or .name=="stage") | { name, type, options: (.options // null) }] }'

# GET 4: Confirm filter DSL still works on composite PHONES sub-field
ssh root@vps1 "curl -sw '\n%{http_code}\n' -G 'http://100.64.0.20:3000/rest/people' \
  -H \"Authorization: Bearer ${TOKEN}\" \
  --data-urlencode 'filter=whatsappNumber.primaryPhoneNumber[eq]:\"+5219985550123\"'"
```

All four GETs returned HTTP 200 on 2026-04-23 from the VPS-1 → VPS-2 Tailscale path (`100.64.0.20:3000`).
