# Real-Estate AI Sales Platform

An AI-driven lead-generation and sales platform for a boutique real-estate
developer — a bilingual (ES/EN) AI concierge that answers prospects across web
chat, WhatsApp, a contact form, and (scaffolded) inbound voice, qualifies them,
and syncs every lead into a CRM with instant agent notifications and a
fault-tolerant automation layer.

> **About this repository.** This is a curated, **anonymized** showcase of a
> production system I designed and built for a real client. The client's name,
> contact details, domains, server addresses, and project names have been
> replaced with fictional placeholders ("Marea Capital", `marea-capital.example`,
> reserved-range IPs, etc.). The engineering — architecture, code, tests, and
> automation — is the real work.

---

## What it does

A visitor messages on any channel → an AI concierge ("Akna") replies instantly
in their language, answers property questions, and naturally qualifies them
(budget, timeline, interest, nationality) → on a buying signal it hands off to a
human agent with a structured summary → the lead lands in the CRM and the team
is pinged in under a minute. If anything fails, a dead-letter layer captures it
so **no lead is ever lost**.

```
                         ┌──────────────────────────────────────────┐
   Web chat ─┐           │            bot-handler (FastAPI)          │
   WhatsApp ─┼─► Chatwoot├─► webhook ─► filter ─► LLM ─► reply       │
   Voice ────┘  (inbox)  │                         │                 │
                         │                         └─► handoff ──┐   │
                         └─────────────────────────────────────│───┘
                                                                ▼
   Contact form ───────────────────────────────► n8n automation (middleware)
                                                   • HMAC-verified webhooks
                                                   • idempotent upserts
                                                   • dead-letter + alerts
                                                                │
                                          ┌─────────────────────┼───────────────┐
                                          ▼                     ▼               ▼
                                     CRM (Twenty)        PocketBase        Agent alert
                                   people + deals        call logs        (Chatwoot @)
```

A fuller, plain-language walkthrough of the flow lives in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Repository layout

| Path | What's inside |
|------|---------------|
| [`services/bot-handler/`](services/bot-handler/) | **The core service.** FastAPI AI concierge — multi-provider LLM abstraction, Chatwoot integration, handoff pipeline, 44 tests. |
| [`automation/`](automation/) | n8n workflow exports (chat/voice/form → CRM), the dead-letter + idempotency design, and operator runbooks. |
| [`infrastructure/`](infrastructure/) | Self-hosted stack: Docker Compose, Caddy reverse-proxy config, and the PocketBase schema (migrations + Dockerfile). |
| [`web/`](web/) | The public marketing site's hand-written front-end (vanilla JS + CSS) — no framework, no build step. |
| [`docs/`](docs/) | Architecture overview and engineering notes. |

---

## Highlights for reviewers

If you only have a few minutes, these show the bar:

- **`services/bot-handler/`** — clean module boundaries (`config` / `models` /
  `llm` / `chatwoot` / `main`), modern type hints, and a deliberately senior async
  design: respond-`200`-immediately + `BackgroundTasks` to beat Chatwoot's 5-second
  webhook timeout, a shared `httpx.AsyncClient` via lifespan, an `LLMProvider` ABC +
  factory (Gemini / Claude / OpenAI), fail-open n8n emit, per-handoff idempotency
  keys, HMAC-authenticated webhooks, and a bilingual fallback so a visitor is
  never left in silence.
- **`services/bot-handler/tests/`** — 44 `respx`-mocked tests asserting exact
  request bodies/headers for all three LLM providers, the Chatwoot client, webhook
  authentication, and the full handoff/fallback pipeline (including
  n8n-unreachable and misconfigured cases).
- **`automation/n8n/workflows/`** — the voice-to-lead workflow does HMAC-SHA256
  signature verification (constant-time, 5-minute skew window, fail-closed) plus a
  real **dead-letter queue**, TTL/FIFO idempotency dedup, and an origin-locked,
  honeypot-protected contact webhook.
- **`infrastructure/`** — version-pinned core app images, per-service memory
  budgets, health checks, named volumes, and an admin surface bound to a private
  network interface rather than the public internet.

---

## Tech stack

**Backend:** Python 3.12, FastAPI, Pydantic v2, httpx, pytest + respx
**Automation:** n8n (self-hosted), webhook HMAC, dead-letter pattern
**Data:** PocketBase (SQLite-backed) + Twenty CRM
**Infra:** Docker Compose, Caddy, Cloudflare Pages, Tailscale (private mesh)
**Front-end:** vanilla HTML/CSS/JS (no build step), bilingual ES/EN, dark/light
**LLM:** provider-agnostic (Gemini / Claude / OpenAI)

---

## Quickstart — the bot-handler

```bash
cd services/bot-handler
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pytest -q            # 44 passing tests, no network required (respx-mocked)
```

Run it locally (see [`services/bot-handler/README.md`](services/bot-handler/README.md)
for the full env-var table):

```bash
uvicorn app.main:app --reload --port 8000
curl localhost:8000/health
```

---

## Notes

- **Anonymized:** all client-identifying and infrastructure values are fictional
  placeholders. Nothing here resolves to a real host, account, or person.
- **Work in progress:** this reflects a real, evolving project — some phases
  (e.g. the voice channel) are scaffolded rather than fully live. That's noted
  where relevant.

## License

[MIT](LICENSE)
