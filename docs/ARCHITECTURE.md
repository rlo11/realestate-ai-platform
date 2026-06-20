# Architecture

A self-hosted, multi-service platform that turns inbound interest (web chat,
WhatsApp, contact form, inbound voice) into qualified, CRM-tracked leads with
human handoff — designed so that **no lead is ever lost**, even when a
downstream service is down.

## Components

| Component | Role |
|---|---|
| **Public site** (`web/`) | Bilingual marketing site (vanilla JS/CSS, no build step) hosted as static files. Embeds the chat widget and the contact form. |
| **Chatwoot** | Omnichannel inbox. Unifies web chat + WhatsApp into one conversation model and dispatches AgentBot webhooks. |
| **bot-handler** (`services/bot-handler/`) | FastAPI service: authenticates webhooks, generates bilingual LLM replies, qualifies, and hands off to humans. |
| **n8n** (`automation/`) | Async middleware. Receives events from the bot, the contact form, and (scaffolded) voice, and upserts into the CRM with idempotency, alerts, and a dead-letter safety net. |
| **CRM (Twenty)** | System of record for people + opportunities. Written to via REST over a private network interface. |
| **PocketBase** (`infrastructure/pocketbase/`) | Lightweight store for developments, units, and call logs; schema as code via migrations. |
| **Caddy** | Reverse proxy + automatic TLS in front of the self-hosted services. |

## Request → lead flow

1. A prospect messages on any channel; Chatwoot normalizes it and fires an
   AgentBot webhook to **bot-handler**.
2. bot-handler authenticates the webhook, returns `200` immediately, and
   processes in a background task (so Chatwoot never times out).
3. It fetches recent history, detects language, and calls the configured LLM
   provider with the system prompt + conversation.
4. On a buying signal the model emits a `[HANDOFF]` + `[LEAD_DATA]` block;
   bot-handler posts the visitor reply, a private lead note, flips the
   conversation to a human, and emits a typed `HandoffEnvelope` to n8n.
5. n8n normalizes the phone, upserts a CRM person + opportunity (idempotently),
   and pings the on-call agent — all behind HMAC-verified webhooks.

## Resilience

- **Respond-then-process** in the bot keeps webhook latency near zero.
- **Idempotency keys** (per conversation + last message) make retries safe.
- **Fail-open emit:** if n8n is unreachable, the human handoff still completes —
  the emit failure is logged, never raised.
- **Dead-letter queue:** any primary automation that errors routes to a
  dead-letter workflow that persists the failure and alerts an operator, so a
  transient fault never silently drops a lead.
- **Never silence:** any bot pipeline error sends the visitor a bilingual
  fallback message.

## Security posture

- Webhooks are authenticated (HMAC-SHA256 of the raw body, or a shared secret),
  compared in constant time.
- Secrets live only in environment files (`.env.example` documents them with
  generation commands); no secret values are committed.
- The CRM admin surface is bound to a private mesh interface, not the public
  internet; the proxy terminates TLS for everything public.
- Pinned image tags, per-service memory limits, and health checks across the
  stack.

> Hostnames, IPs, and the brand in this repository are fictional placeholders;
> see the root [README](../README.md).
