# bot-handler — AI concierge service

A small, focused **FastAPI** service that powers the AI concierge ("Akna").
It receives Chatwoot webhooks, generates a bilingual reply via a pluggable LLM
provider, qualifies the visitor, and hands off to a human agent with a
structured lead summary — emitting a typed envelope to the automation layer.

## Message flow

```
Chatwoot webhook (incoming, pending, unassigned)
   │  authenticate (HMAC / shared secret)  ── 401 if invalid
   │  respond 200 immediately  ── beats Chatwoot's 5s timeout
   ▼
BackgroundTask:
   fetch history ─► detect language ─► LLM.generate()
        │
        ├─ normal reply ─────────────► send to visitor
        └─ [HANDOFF] detected ───────► send reply
                                       post private lead note
                                       toggle conversation → open
                                       emit HandoffEnvelope → n8n (fail-open)
   on any error ─────────────────────► bilingual fallback (never silence)
```

## Design notes

- **Respond-then-process.** The webhook returns `200` before doing any work, via
  `BackgroundTasks`, so Chatwoot never times out.
- **Provider-agnostic.** `LLMProvider` is an ABC with `GeminiProvider`,
  `ClaudeProvider`, and `OpenAIProvider` implementations behind a `get_provider()`
  factory — swap providers with one env var.
- **Authenticated webhooks.** `verify_webhook_auth()` accepts an HMAC-SHA256 of
  the raw body (`X-Chatwoot-Hmac`) or a shared-secret `?token=` (constant-time
  compared). Disabled only when `WEBHOOK_SECRET` is unset (warned at startup).
- **Fail-open automation emit.** A handoff is never blocked by n8n being down —
  the emit is wrapped and logged, not raised.
- **Never silence.** Any pipeline error sends a bilingual fallback to the visitor.

## Configuration

All via environment variables (Pydantic Settings). Key ones:

| Variable | Default | Purpose |
|---|---|---|
| `LLM_PROVIDER` | `gemini` | `gemini` \| `claude` \| `openai` |
| `GEMINI_API_KEY` / `CLAUDE_API_KEY` / `OPENAI_API_KEY` | — | provider key |
| `LLM_TEMPERATURE` | `0.7` | sampling temperature |
| `LLM_MAX_TOKENS` | `500` | response cap |
| `CHATWOOT_URL` | `http://chatwoot-rails:3000` | Chatwoot base URL |
| `CHATWOOT_BOT_TOKEN` | — | AgentBot token (posts replies) |
| `CHATWOOT_USER_TOKEN` | — | user token (reads message history) |
| `WEBHOOK_SECRET` | — | HMAC / shared secret; **set in production** |
| `N8N_WEBHOOK_URL` | — | handoff envelope target (optional) |
| `SYSTEM_PROMPT_PATH` | `/app/system-prompt.md` | mounted system prompt |
| `DEFAULT_LANGUAGE` | `es` | fallback language |

## Develop & test

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
pytest -q                      # 44 tests, fully mocked (respx) — no network
uvicorn app.main:app --reload  # local server on :8000
```

## Docker

```bash
docker build -t bot-handler .
docker run -p 8000:8000 --env-file .env bot-handler
```

## Layout

```
app/
  main.py        webhook endpoint, auth, pipeline, helpers
  config.py      Pydantic Settings
  models.py      typed Chatwoot payload + lead/envelope models
  llm.py         LLMProvider ABC + Gemini/Claude/OpenAI + factory
  chatwoot.py    Chatwoot API client (send, notes, status, history)
tests/           44 respx-mocked tests + fixtures
```
