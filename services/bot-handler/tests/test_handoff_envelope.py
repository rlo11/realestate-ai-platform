"""Phase 15 handoff envelope tests.

Activated by Plan 15-03:
  Test 1 -- HandoffEnvelope model roundtrips envelope-web-chat.json fixture
  Test 2 -- handle_message POSTs envelope to N8N_WEBHOOK_URL on handoff
  Test 3 -- fail-open: n8n unreachable does not break handoff (toggle_status still called)
  Test 4 -- no emit when N8N_WEBHOOK_URL is unset (empty string)
"""
from __future__ import annotations

import json
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx
import pytest


FIXTURES = Path(__file__).parent / "fixtures"


_HANDOFF_LLM_RESPONSE = (
    "Gracias Juan, en breve un asesor se pondra en contacto.\n\n"
    "[HANDOFF]\n"
    '[LEAD_DATA]{"name": "Juan", "phone": "+5219985550123", '
    '"development_interest": "Marea 33", "language": "es"}[/LEAD_DATA]'
)


def _mock_messages_history() -> list[dict]:
    """Minimal messages list so raw_messages[-1].get('id') returns a known value."""
    return [
        {
            "id": 501,
            "content": "Me llamo Juan, mi tel es +5219985550123, me interesa Marea 33",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000100,
        },
    ]


def test_handoff_envelope_model_roundtrips():
    """Plan 15-03 Task 1: HandoffEnvelope model loads + roundtrips envelope-web-chat.json."""
    from app.models import HandoffEnvelope

    fixture = json.loads((FIXTURES / "envelope-web-chat.json").read_text())
    env = HandoffEnvelope.model_validate(fixture)

    assert env.lead_data.name == "Juan Pérez"
    assert env.lead_data.phone == "+5219985550123"
    assert env.conversation_id == 42
    assert env.inbox_id == 1
    assert env.source_language == "es"
    assert env.idempotency_key == "handoff-42-501"
    assert env.occurred_at == "2026-05-01T18:30:00Z"

    # Roundtrip: dump matches original shape (mode="json" for datetime/enum safety)
    dumped = env.model_dump(mode="json")
    assert dumped == fixture


@pytest.mark.asyncio
async def test_handoff_emits_n8n_envelope(sample_webhook_payload, mock_settings):
    """On handoff, POST envelope to N8N_WEBHOOK_URL with correct shape."""
    from app import main
    from app.models import HandoffEnvelope

    # Configure settings to enable emit
    mock_settings.n8n_webhook_url = "http://n8n-test:5678/webhook/bot-handoff"
    mock_settings.n8n_webhook_timeout_seconds = 5.0

    captured = {}

    async def fake_post(url, *, json=None, timeout=None, **kwargs):
        captured["url"] = url
        captured["body"] = json
        captured["timeout"] = timeout
        response = AsyncMock()
        response.status_code = 200
        return response

    mock_chatwoot = AsyncMock()
    mock_chatwoot.get_messages.return_value = _mock_messages_history()

    mock_llm = AsyncMock()
    mock_llm.generate.return_value = _HANDOFF_LLM_RESPONSE

    mock_http = AsyncMock()
    mock_http.post = fake_post

    with patch("app.main.chatwoot_client", mock_chatwoot), \
         patch("app.main.llm_provider", mock_llm), \
         patch("app.main.http_client", mock_http), \
         patch("app.main.settings", mock_settings):
        await main.handle_message(sample_webhook_payload)

    assert captured.get("url") == "http://n8n-test:5678/webhook/bot-handoff"
    assert captured["timeout"] == 5.0

    env = HandoffEnvelope.model_validate(captured["body"])
    assert env.lead_data.name == "Juan"
    assert env.lead_data.phone == "+5219985550123"
    assert env.conversation_id == 42  # from sample_webhook_payload display_id
    assert env.account_id == 1
    assert env.inbox_id == 1  # from sample_webhook_payload inbox.id
    assert env.source_language == "es"
    assert env.idempotency_key == "handoff-42-501"
    assert "Lead Qualified by AI Bot" in env.private_note_text

    # Handoff behavior preserved: toggle_status called before emit
    mock_chatwoot.toggle_status.assert_called_once()


@pytest.mark.asyncio
async def test_handoff_n8n_unreachable_does_not_raise(sample_webhook_payload, mock_settings):
    """If n8n POST raises, handoff still completes (toggle_status called, no exception propagates)."""
    from app import main

    mock_settings.n8n_webhook_url = "http://n8n-test:5678/webhook/bot-handoff"
    mock_settings.n8n_webhook_timeout_seconds = 5.0

    async def fake_post(*args, **kwargs):
        raise httpx.ConnectError("n8n down")

    mock_chatwoot = AsyncMock()
    mock_chatwoot.get_messages.return_value = _mock_messages_history()

    mock_llm = AsyncMock()
    mock_llm.generate.return_value = _HANDOFF_LLM_RESPONSE

    mock_http = AsyncMock()
    mock_http.post = fake_post

    with patch("app.main.chatwoot_client", mock_chatwoot), \
         patch("app.main.llm_provider", mock_llm), \
         patch("app.main.http_client", mock_http), \
         patch("app.main.settings", mock_settings):
        # MUST NOT raise
        await main.handle_message(sample_webhook_payload)

    # toggle_status must still have been called (handoff completed before emit)
    mock_chatwoot.toggle_status.assert_called_once()
    toggle_call = mock_chatwoot.toggle_status.call_args
    assert toggle_call.args[2] == "open" or toggle_call.kwargs.get("status") == "open"

    # send_message should have been called twice (visitor reply + private note)
    assert mock_chatwoot.send_message.call_count == 2


@pytest.mark.asyncio
async def test_handoff_no_emit_when_url_unset(sample_webhook_payload, mock_settings):
    """If N8N_WEBHOOK_URL is empty, http_client.post is never called."""
    from app import main

    mock_settings.n8n_webhook_url = ""
    mock_settings.n8n_webhook_timeout_seconds = 5.0

    post_count = {"n": 0}

    async def fake_post(*args, **kwargs):
        post_count["n"] += 1
        response = AsyncMock()
        response.status_code = 200
        return response

    mock_chatwoot = AsyncMock()
    mock_chatwoot.get_messages.return_value = _mock_messages_history()

    mock_llm = AsyncMock()
    mock_llm.generate.return_value = _HANDOFF_LLM_RESPONSE

    mock_http = AsyncMock()
    mock_http.post = fake_post

    with patch("app.main.chatwoot_client", mock_chatwoot), \
         patch("app.main.llm_provider", mock_llm), \
         patch("app.main.http_client", mock_http), \
         patch("app.main.settings", mock_settings):
        await main.handle_message(sample_webhook_payload)

    assert post_count["n"] == 0, "must not POST when n8n_webhook_url is empty"
    # Handoff still completes even with no emit
    mock_chatwoot.toggle_status.assert_called_once()
