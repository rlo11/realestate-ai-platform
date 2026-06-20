# Chatwoot Configuration Guide — MAREA

## Access
- **URL**: https://chat.marea-capital.example
- **Super Admin**: https://chat.marea-capital.example/super_admin
- **Account ID**: 1

## What's Configured

### Website Inbox (ID: 1)
- **Name**: MAREA Website
- **Token**: P8hEBNGQu4RtvxCj3MQnVogd
- **Widget**: Embedded on all 5 public pages via `js/chatwoot.js`
- **Position**: Left side (WhatsApp float is on right)
- **Color**: Navy #0c1a3a
- **Auto-open**: After 10 seconds
- **Locale**: Syncs with site language (ES/EN)

### Labels
- `marea-33` — Interest in Marea 33
- `selva-36` — Interest in Selva 36
- `qualified` — Lead passed qualification
- `nuevo` — New lead
- `contacted` — Lead has been contacted

### Canned Responses (type / followed by shortcode)
- `/greeting_es` — Spanish welcome
- `/greeting_en` — English welcome
- `/pricing_marea` — Marea 33 pricing info
- `/pricing_selva` — Selva 36 pricing info
- `/schedule_visit` — Schedule property visit
- `/brochure` — Send brochure
- `/payment_plans` — Payment plan info
- `/fideicomiso` — Foreign ownership explanation

## Agent Bot (Phase 8, Plan 08-02)
The qualification chatbot will be connected via n8n webhook:
- **Webhook URL**: http://n8n:5678/webhook/chatwoot-bot
- **Bot name**: MAREA Concierge Bot
- **Flow**: Auto-greet → Language → Development interest → Budget → Contact info → Handoff

## WhatsApp Channel (Pending)
See `whatsapp-setup-guide.md` for Sales Lead's setup steps.
Requires Meta Business Verification (1-14 days).
