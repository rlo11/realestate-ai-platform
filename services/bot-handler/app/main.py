"""MAREA Bot Handler - FastAPI application with full message processing pipeline."""
import hashlib
import hmac
import json
import logging
import re
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import httpx
from fastapi import BackgroundTasks, FastAPI, HTTPException, Request
from pythonjsonlogger.json import JsonFormatter

from app.chatwoot import ChatwootClient
from app.config import Settings
from app.llm import get_provider
from app.models import HandoffEnvelope, LeadData

# Configure structured JSON logging
handler = logging.StreamHandler()
handler.setFormatter(JsonFormatter(
    fmt="%(asctime)s %(levelname)s %(name)s %(message)s",
    rename_fields={"asctime": "timestamp", "levelname": "level"},
))
root_logger = logging.getLogger()
root_logger.handlers.clear()
root_logger.addHandler(handler)

# Global settings and startup time
settings = Settings()
root_logger.setLevel(getattr(logging, settings.log_level.upper(), logging.INFO))

startup_time = time.time()
logger = logging.getLogger(__name__)

# Module-level clients (initialized in lifespan)
http_client: httpx.AsyncClient = None  # type: ignore[assignment]
chatwoot_client: ChatwootClient = None  # type: ignore[assignment]
llm_provider = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler for startup/shutdown events."""
    global http_client, chatwoot_client, llm_provider

    # Create shared HTTP client
    http_client = httpx.AsyncClient(timeout=30.0)

    # Initialize Chatwoot client
    chatwoot_client = ChatwootClient(
        base_url=settings.chatwoot_url,
        bot_token=settings.chatwoot_bot_token,
        client=http_client,
        user_token=settings.chatwoot_user_token,
    )

    # Initialize LLM provider based on settings
    api_keys = {
        "gemini": settings.gemini_api_key,
        "claude": settings.claude_api_key,
        "openai": settings.openai_api_key,
    }
    api_key = api_keys.get(settings.llm_provider, "")
    llm_provider = get_provider(
        provider_name=settings.llm_provider,
        api_key=api_key,
        client=http_client,
    )

    try:
        prompt_length = len(settings.system_prompt)
    except RuntimeError:
        prompt_length = 0
        logger.warning("System prompt file not found at startup")

    if not settings.webhook_secret:
        logger.warning("WEBHOOK_SECRET unset — /webhook authentication is DISABLED (set it in production)")

    logger.info(
        "Bot handler started",
        extra={
            "llm_provider": settings.llm_provider,
            "system_prompt_length": prompt_length,
        },
    )
    yield

    # Shutdown: close HTTP client
    await http_client.aclose()


app = FastAPI(title="MAREA Bot Handler", lifespan=lifespan)


@app.get("/health")
async def health():
    """Health check endpoint for monitoring (INFRA-06)."""
    return {
        "status": "ok",
        "llm_provider": settings.llm_provider,
        "uptime_seconds": round(time.time() - startup_time),
    }


def verify_webhook_auth(raw_body: bytes, request: Request) -> bool:
    """Authenticate an inbound Chatwoot webhook (constant-time).

    Chatwoot AgentBots cannot always HMAC-sign requests, so we accept either:
      - an HMAC-SHA256 of the raw body in the ``X-Chatwoot-Hmac`` header, or
      - a shared secret in the ``token`` query param (set on the bot webhook URL).
    If ``WEBHOOK_SECRET`` is unset, auth is disabled (warned at startup) so local
    and CI runs work without configuration.
    """
    secret = settings.webhook_secret
    if not secret:
        return True
    sent_hmac = request.headers.get("x-chatwoot-hmac", "")
    if sent_hmac:
        expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
        if hmac.compare_digest(sent_hmac, expected):
            return True
    token = request.query_params.get("token", "")
    if token and hmac.compare_digest(token, secret):
        return True
    return False


@app.post("/webhook")
async def webhook(request: Request, background_tasks: BackgroundTasks):
    """Receive a Chatwoot AgentBot webhook.

    Authenticates the caller, then returns 200 immediately to beat Chatwoot's
    5-second timeout. All processing happens in a background task.
    """
    raw_body = await request.body()
    if not verify_webhook_auth(raw_body, request):
        logger.warning("Webhook rejected: failed authentication")
        raise HTTPException(status_code=401, detail="invalid webhook signature")
    payload = json.loads(raw_body)

    logger.debug("Webhook received", extra={"payload_keys": list(payload.keys()), "conversation": payload.get("conversation", {})})

    # Filter: only process incoming messages
    message_type = payload.get("message_type")
    if message_type not in ("incoming", 0):
        logger.info("Filtered: not_incoming", extra={"message_type": message_type})
        return {"status": "ignored", "reason": "not_incoming"}

    # Safety check: only process pending conversations (BOT-09)
    conversation = payload.get("conversation", {})
    conv_status = conversation.get("status")
    if conv_status != "pending":
        logger.info("Filtered: not_pending", extra={"status": conv_status, "display_id": conversation.get("display_id")})
        return {"status": "ignored", "reason": "not_pending"}

    # Safety check: if a human agent is assigned, the bot steps back.
    # Chatwoot webhooks may expose assignee under conversation.meta.assignee
    # or conversation.assignee_id depending on version — support both.
    meta_assignee_id = (
        conversation.get("meta", {}).get("assignee", {}).get("id")
        if isinstance(conversation.get("meta", {}).get("assignee"), dict)
        else None
    )
    direct_assignee_id = conversation.get("assignee_id")
    if meta_assignee_id or direct_assignee_id:
        logger.info("Filtered: human_assigned", extra={"meta_assignee": meta_assignee_id, "direct_assignee": direct_assignee_id})
        return {"status": "ignored", "reason": "human_assigned"}

    # Respond immediately, process in background
    background_tasks.add_task(handle_message, payload)
    return {"status": "processing"}


# ---------- Helper functions ----------


def detect_language(payload: dict) -> str:
    """Detect visitor language from Chatwoot webhook payload.

    Checks browser_language in conversation additional_attributes.
    Returns "es" for Spanish-speaking, "en" for others, defaults to settings.default_language.
    """
    try:
        browser_lang = (
            payload.get("conversation", {})
            .get("additional_attributes", {})
            .get("browser_language", "")
        )
    except (AttributeError, TypeError):
        browser_lang = ""

    if not browser_lang:
        return settings.default_language

    if browser_lang.startswith("es"):
        return "es"

    return "en"


def build_history(
    messages: list[dict],
    current_content: str,
    max_messages: int = 10,
) -> list[dict]:
    """Build conversation history for LLM from Chatwoot messages.

    Replicates the n8n bot logic from the original n8n bot prototype:
    - Filter to text messages with content
    - Sort by created_at ascending
    - Take last max_messages
    - Map roles: incoming (0) -> "user", outgoing (1) -> "assistant"
    - Strip HTML tags
    - Ensure first message is "user" role
    - Ensure last message is "user" role
    """
    # Filter messages with content and text type
    filtered = [
        m for m in messages
        if m.get("content") and m.get("content_type") == "text"
    ]

    # Sort by created_at ascending
    filtered.sort(key=lambda m: m.get("created_at", 0))

    # Take last max_messages
    filtered = filtered[-max_messages:]

    # Map to role/content dicts, strip HTML
    history = []
    for msg in filtered:
        msg_type = msg.get("message_type")
        role = "user" if msg_type in (0, "incoming") else "assistant"
        content = re.sub(r"<[^>]*>", "", msg.get("content", "")).strip()
        if content:
            history.append({"role": role, "content": content})

    # Ensure first message has role "user" (pop if not)
    if history and history[0]["role"] != "user":
        history.pop(0)

    # Ensure last message has role "user"
    if not history or history[-1]["role"] != "user":
        text = re.sub(r"<[^>]*>", "", current_content).strip() if current_content else "Hola"
        history.append({"role": "user", "content": text})

    return history


def extract_lead_data(response: str) -> dict | None:
    """Extract [LEAD_DATA] JSON block from LLM response.

    Returns parsed dict or None if no markers found or JSON invalid.
    """
    match = re.search(r"\[LEAD_DATA\](.*?)\[/LEAD_DATA\]", response, re.DOTALL)
    if not match:
        return None
    try:
        return json.loads(match.group(1).strip())
    except (json.JSONDecodeError, ValueError):
        return None


def clean_response(response: str) -> str:
    """Remove [HANDOFF], [LEAD_DATA] blocks, and code fences from LLM response.

    Returns clean visitor-facing text.
    """
    # Remove [HANDOFF] markers
    cleaned = response.replace("[HANDOFF]", "")
    # Remove [LEAD_DATA]...[/LEAD_DATA] blocks
    cleaned = re.sub(r"\[LEAD_DATA\][\s\S]*?\[/LEAD_DATA\]", "", cleaned)
    # Remove triple-backtick json blocks
    cleaned = re.sub(r"```json\s*", "", cleaned)
    cleaned = re.sub(r"```\s*", "", cleaned)
    return cleaned.strip()


def format_lead_note(lead_data: dict | None) -> str:
    """Format lead qualification data as a private Chatwoot note.

    Returns markdown-formatted note for human agent review.
    """
    if lead_data is None:
        return (
            "**Lead Qualified by AI Bot**\n\n"
            "Lead data extraction pending -- check conversation"
        )

    return (
        "**Lead Qualified by AI Bot**\n\n"
        f"**Name:** {lead_data.get('name') or '---'}\n"
        f"**Phone:** {lead_data.get('phone') or '---'}\n"
        f"**Email:** {lead_data.get('email') or '---'}\n"
        f"**Development:** {lead_data.get('development_interest') or '---'}\n"
        f"**Budget:** {lead_data.get('budget') or '---'}\n"
        f"**Timeline:** {lead_data.get('timeline') or '---'}\n"
        f"**Nationality:** {lead_data.get('nationality') or '---'}\n"
        f"**Language:** {lead_data.get('language') or '---'}"
    )


# ---------- Core message processing pipeline ----------


async def handle_message(payload: dict) -> None:
    """Process an incoming webhook message through the full pipeline.

    1. Fetch conversation history from Chatwoot
    2. Detect visitor language
    3. Call LLM with system prompt + history
    4. Parse response for [HANDOFF] and [LEAD_DATA] markers
    5. Send clean reply to visitor
    6. If handoff: post private note + toggle status to open
    7. On error: send bilingual fallback (never silence - BOT-11)
    """
    account_id = payload["account"]["id"]
    conversation = payload["conversation"]
    conversation_id = conversation.get("display_id") or conversation.get("id")
    start = time.monotonic()

    try:
        # 1. Fetch conversation history from Chatwoot
        raw_messages = await chatwoot_client.get_messages(account_id, conversation_id)
        history = build_history(
            raw_messages,
            payload.get("content", ""),
            settings.max_history_messages,
        )

        # 2. Detect language
        language = detect_language(payload)

        # 3. Call LLM
        response = await llm_provider.generate(
            system_prompt=settings.system_prompt,
            messages=history,
            temperature=settings.llm_temperature,
            max_tokens=settings.llm_max_tokens,
        )

        # 4. Parse response
        has_handoff = "[HANDOFF]" in response
        lead_data = extract_lead_data(response)
        clean_text = clean_response(response)

        # 5. Send reply to visitor
        await chatwoot_client.send_message(account_id, conversation_id, clean_text)

        # 6. If handoff: post private note + toggle status
        if has_handoff:
            note = format_lead_note(lead_data)
            await chatwoot_client.send_message(
                account_id, conversation_id, note, private=True
            )
            await chatwoot_client.toggle_status(
                account_id, conversation_id, "open"
            )

            # 7. Emit structured envelope to n8n (fail-open -- never blocks handoff)
            if settings.n8n_webhook_url:
                try:
                    last_message_id = (
                        raw_messages[-1].get("id")
                        if raw_messages
                        else int(time.time())
                    )
                    envelope = HandoffEnvelope(
                        lead_data=LeadData(**(lead_data or {})),
                        conversation_id=conversation_id,
                        account_id=account_id,
                        inbox_id=(payload.get("inbox") or {}).get("id"),
                        source_language=language,
                        private_note_text=note,
                        idempotency_key=f"handoff-{conversation_id}-{last_message_id}",
                        occurred_at=datetime.now(timezone.utc).isoformat(),
                    )
                    await http_client.post(
                        settings.n8n_webhook_url,
                        json=envelope.model_dump(mode="json"),
                        timeout=settings.n8n_webhook_timeout_seconds,
                    )
                    logger.info(
                        "n8n handoff emitted",
                        extra={
                            "conversation_id": conversation_id,
                            "idempotency_key": envelope.idempotency_key,
                        },
                    )
                except Exception as emit_exc:  # noqa: BLE001 -- fail-open by design
                    logger.warning(
                        "n8n handoff emit failed (non-fatal)",
                        extra={
                            "conversation_id": conversation_id,
                            "error": str(emit_exc),
                        },
                    )

        elapsed = time.monotonic() - start
        logger.info(
            "Processed message",
            extra={
                "conversation_id": conversation_id,
                "has_handoff": has_handoff,
                "language": language,
                "llm_duration_ms": round(elapsed * 1000),
            },
        )

    except Exception as exc:
        logger.error(
            "Failed to process message",
            extra={
                "conversation_id": conversation_id,
                "error": str(exc),
            },
        )
        # Fallback: bilingual message so visitor is NEVER left in silence (BOT-11)
        try:
            fallback = (
                "Gracias por contactarnos. Un asesor le atendera en breve. "
                "/ Thank you for reaching out. An advisor will assist you shortly."
            )
            await chatwoot_client.send_message(
                account_id, conversation_id, fallback
            )
        except Exception:
            logger.error(
                "CRITICAL: Failed to send fallback",
                extra={"conversation_id": conversation_id},
            )
