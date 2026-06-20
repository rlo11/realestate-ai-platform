"""TDD RED tests for Task 1: config, models, and health endpoint."""
import os
import tempfile

import pytest
from httpx import ASGITransport, AsyncClient


def test_settings_loads_defaults():
    """Settings loads defaults (llm_provider=gemini, chatwoot_account_id=1, default_language=es, max_history_messages=10)."""
    from app.config import Settings

    settings = Settings()
    assert settings.llm_provider == "gemini"
    assert settings.chatwoot_account_id == 1
    assert settings.default_language == "es"
    assert settings.max_history_messages == 10


def test_settings_reads_from_env_vars(monkeypatch):
    """Settings reads from env vars (set LLM_PROVIDER=claude, assert settings.llm_provider == 'claude')."""
    monkeypatch.setenv("LLM_PROVIDER", "claude")

    from app.config import Settings

    settings = Settings()
    assert settings.llm_provider == "claude"


def test_webhook_payload_validates_complete_payload():
    """WebhookPayload validates a complete Chatwoot webhook payload dict."""
    from app.models import WebhookPayload

    payload_dict = {
        "event": "message_created",
        "content": "Hola, me interesa Marea 33",
        "message_type": "incoming",
        "sender": {"id": 1, "name": "Visitor", "type": "contact"},
        "account": {"id": 1},
        "conversation": {
            "display_id": 42,
            "status": "pending",
            "additional_attributes": {"browser_language": "es"},
        },
        "inbox": {"id": 1},
    }
    payload = WebhookPayload(**payload_dict)
    assert payload.event == "message_created"
    assert payload.content == "Hola, me interesa Marea 33"
    assert payload.conversation.display_id == 42
    assert payload.sender.name == "Visitor"


def test_webhook_payload_rejects_missing_conversation():
    """WebhookPayload rejects payload missing required 'conversation' field."""
    from pydantic import ValidationError

    from app.models import WebhookPayload

    with pytest.raises(ValidationError):
        WebhookPayload(
            event="message_created",
            content="hello",
            message_type="incoming",
            account={"id": 1},
            # conversation is missing -- should raise
        )


@pytest.mark.asyncio
async def test_health_endpoint_returns_ok():
    """GET /health returns 200 with JSON containing 'status': 'ok', 'llm_provider', 'uptime_seconds'."""
    from app.main import app

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "llm_provider" in data
    assert "uptime_seconds" in data
