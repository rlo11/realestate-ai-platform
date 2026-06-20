"""Tests for webhook handler and message processing pipeline."""
import json
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient


# ---------- Endpoint tests (sync via TestClient) ----------


def test_health_endpoint_returns_ok():
    """GET /health returns 200, response has 'status': 'ok'."""
    from app.main import app

    client = TestClient(app)
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "llm_provider" in data
    assert "uptime_seconds" in data


def test_webhook_filters_outgoing_messages(sample_webhook_outgoing):
    """POST /webhook with outgoing payload returns 'ignored'."""
    from app.main import app

    client = TestClient(app)
    response = client.post("/webhook", json=sample_webhook_outgoing)
    assert response.status_code == 200
    assert response.json()["status"] == "ignored"


def test_webhook_filters_non_pending(sample_webhook_non_pending):
    """POST /webhook with non-pending payload returns 'ignored'."""
    from app.main import app

    client = TestClient(app)
    response = client.post("/webhook", json=sample_webhook_non_pending)
    assert response.status_code == 200
    assert response.json()["status"] == "ignored"


def test_webhook_filters_human_assigned_via_meta(sample_webhook_assigned_meta):
    """POST /webhook with conversation.meta.assignee set returns 'human_assigned'."""
    from app.main import app

    client = TestClient(app)
    response = client.post("/webhook", json=sample_webhook_assigned_meta)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ignored"
    assert data["reason"] == "human_assigned"


def test_webhook_filters_human_assigned_via_direct(sample_webhook_assigned_direct):
    """POST /webhook with conversation.assignee_id set returns 'human_assigned'."""
    from app.main import app

    client = TestClient(app)
    response = client.post("/webhook", json=sample_webhook_assigned_direct)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ignored"
    assert data["reason"] == "human_assigned"


def test_webhook_accepts_incoming_pending(sample_webhook_payload):
    """POST /webhook with valid incoming+pending returns 'processing'."""
    from app.main import app

    client = TestClient(app)
    with patch("app.main.handle_message", new_callable=AsyncMock):
        response = client.post("/webhook", json=sample_webhook_payload)
    assert response.status_code == 200
    assert response.json()["status"] == "processing"


# ---------- Webhook authentication tests ----------


def test_webhook_rejects_unauthenticated_when_secret_set(sample_webhook_payload, monkeypatch):
    """With WEBHOOK_SECRET set, an unsigned request is rejected with 401."""
    import app.main as main

    monkeypatch.setattr(main.settings, "webhook_secret", "s3cret")
    client = TestClient(main.app)
    with patch("app.main.handle_message", new_callable=AsyncMock):
        response = client.post("/webhook", json=sample_webhook_payload)
    assert response.status_code == 401


def test_webhook_accepts_valid_hmac(sample_webhook_payload, monkeypatch):
    """A correct X-Chatwoot-Hmac over the raw body is accepted."""
    import hashlib
    import hmac as hmac_mod

    import app.main as main

    monkeypatch.setattr(main.settings, "webhook_secret", "s3cret")
    body = json.dumps(sample_webhook_payload).encode()
    sig = hmac_mod.new(b"s3cret", body, hashlib.sha256).hexdigest()

    client = TestClient(main.app)
    with patch("app.main.handle_message", new_callable=AsyncMock):
        response = client.post(
            "/webhook",
            content=body,
            headers={"content-type": "application/json", "x-chatwoot-hmac": sig},
        )
    assert response.status_code == 200
    assert response.json()["status"] == "processing"


def test_webhook_accepts_valid_token_query(sample_webhook_payload, monkeypatch):
    """A correct ?token= shared secret is accepted (AgentBot fallback)."""
    import app.main as main

    monkeypatch.setattr(main.settings, "webhook_secret", "s3cret")
    client = TestClient(main.app)
    with patch("app.main.handle_message", new_callable=AsyncMock):
        response = client.post("/webhook?token=s3cret", json=sample_webhook_payload)
    assert response.status_code == 200
    assert response.json()["status"] == "processing"


# ---------- Pure function tests ----------


def test_build_history_limits_to_10():
    """build_history with 15 messages returns max 10."""
    from app.main import build_history

    # Create 15 messages alternating user/bot
    messages = []
    for i in range(15):
        messages.append({
            "id": i,
            "content": f"Message {i}",
            "message_type": 0 if i % 2 == 0 else 1,
            "content_type": "text",
            "created_at": 1712000000 + i * 100,
        })

    result = build_history(messages, "current", max_messages=10)
    assert len(result) <= 10


def test_build_history_strips_html():
    """build_history strips <b>tags</b> from content."""
    from app.main import build_history

    messages = [
        {
            "id": 1,
            "content": "<b>Hello</b> <i>world</i>",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000100,
        },
    ]
    result = build_history(messages, "")
    assert result[0]["content"] == "Hello world"


def test_build_history_ensures_user_first():
    """First message in result has role 'user'."""
    from app.main import build_history

    # Start with an assistant message
    messages = [
        {
            "id": 1,
            "content": "Bot greeting",
            "message_type": 1,
            "content_type": "text",
            "created_at": 1712000100,
        },
        {
            "id": 2,
            "content": "User reply",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000200,
        },
    ]
    result = build_history(messages, "")
    assert result[0]["role"] == "user"


def test_extract_lead_data_parses_json(sample_handoff_response):
    """[LEAD_DATA]{...}[/LEAD_DATA] correctly parsed."""
    from app.main import extract_lead_data

    result = extract_lead_data(sample_handoff_response)
    assert result is not None
    assert result["name"] == "Juan Garcia"
    assert result["phone"] == "+52123456"
    assert result["development_interest"] == "marea-33"
    assert result["language"] == "es"


def test_extract_lead_data_returns_none_on_missing(sample_normal_response):
    """No markers returns None."""
    from app.main import extract_lead_data

    result = extract_lead_data(sample_normal_response)
    assert result is None


def test_clean_response_removes_markers(sample_handoff_response):
    """[HANDOFF] and [LEAD_DATA] blocks stripped from output."""
    from app.main import clean_response

    result = clean_response(sample_handoff_response)
    assert "[HANDOFF]" not in result
    assert "[LEAD_DATA]" not in result
    assert "[/LEAD_DATA]" not in result
    # The visitor-facing text should remain
    assert "Juan" in result
    assert "asesor" in result or "asesores" in result


def test_detect_language_spanish():
    """browser_language='es' -> 'es'."""
    from app.main import detect_language

    payload = {
        "conversation": {
            "additional_attributes": {"browser_language": "es"},
        },
    }
    assert detect_language(payload) == "es"


def test_detect_language_english():
    """browser_language='en-US' -> 'en'."""
    from app.main import detect_language

    payload = {
        "conversation": {
            "additional_attributes": {"browser_language": "en-US"},
        },
    }
    assert detect_language(payload) == "en"


def test_detect_language_default():
    """No browser_language -> 'es' (default)."""
    from app.main import detect_language

    payload = {
        "conversation": {
            "additional_attributes": {},
        },
    }
    assert detect_language(payload) == "es"


def test_format_lead_note_with_data():
    """lead_data dict -> formatted markdown note."""
    from app.main import format_lead_note

    lead_data = {
        "name": "Juan Garcia",
        "phone": "+52123456",
        "email": "juan@test.com",
        "development_interest": "marea-33",
        "budget": "200k_350k",
        "timeline": "3_months",
        "nationality": "mexican",
        "language": "es",
    }
    note = format_lead_note(lead_data)
    assert "**Lead Qualified by AI Bot**" in note
    assert "Juan Garcia" in note
    assert "+52123456" in note
    assert "juan@test.com" in note
    assert "marea-33" in note


def test_format_lead_note_without_data():
    """None -> fallback note text."""
    from app.main import format_lead_note

    note = format_lead_note(None)
    assert "**Lead Qualified by AI Bot**" in note
    assert "pending" in note.lower() or "check conversation" in note.lower()


# ---------- Pipeline integration tests ----------


@pytest.mark.asyncio
async def test_handle_message_sends_reply(sample_webhook_payload, sample_normal_response, mock_settings):
    """Full pipeline mock -> chatwoot send_message called."""
    from app.main import handle_message

    mock_chatwoot = AsyncMock()
    mock_chatwoot.get_messages.return_value = [
        {
            "id": 1,
            "content": "Hola",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000100,
        },
    ]

    mock_llm = AsyncMock()
    mock_llm.generate.return_value = sample_normal_response

    with patch("app.main.chatwoot_client", mock_chatwoot), \
         patch("app.main.llm_provider", mock_llm), \
         patch("app.main.settings", mock_settings):
        await handle_message(sample_webhook_payload)

    # LLM was called
    mock_llm.generate.assert_called_once()
    # Reply was sent to visitor
    mock_chatwoot.send_message.assert_called_once()
    # No handoff (no toggle_status)
    mock_chatwoot.toggle_status.assert_not_called()


@pytest.mark.asyncio
async def test_handle_message_handoff_flow(sample_webhook_payload, sample_handoff_response, mock_settings):
    """Handoff response -> private note + toggle_status called."""
    from app.main import handle_message

    mock_chatwoot = AsyncMock()
    mock_chatwoot.get_messages.return_value = [
        {
            "id": 1,
            "content": "Me llamo Juan, mi tel es +52123456, me interesa Marea 33",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000100,
        },
    ]

    mock_llm = AsyncMock()
    mock_llm.generate.return_value = sample_handoff_response

    with patch("app.main.chatwoot_client", mock_chatwoot), \
         patch("app.main.llm_provider", mock_llm), \
         patch("app.main.settings", mock_settings):
        await handle_message(sample_webhook_payload)

    # Should have 2 send_message calls: reply + private note
    assert mock_chatwoot.send_message.call_count == 2

    # First call: visitor reply (not private)
    first_call = mock_chatwoot.send_message.call_args_list[0]
    assert first_call.kwargs.get("private", False) is False or \
           (len(first_call.args) >= 4 and first_call.args[3] is False) or \
           (len(first_call.args) < 4 and "private" not in first_call.kwargs)

    # Second call: private note
    second_call = mock_chatwoot.send_message.call_args_list[1]
    assert second_call.kwargs.get("private") is True or \
           (len(second_call.args) >= 5 and second_call.args[4] is True)

    # Status toggled to open
    mock_chatwoot.toggle_status.assert_called_once()
    toggle_call = mock_chatwoot.toggle_status.call_args
    assert toggle_call.args[2] == "open" or toggle_call.kwargs.get("status") == "open"


@pytest.mark.asyncio
async def test_fallback_on_llm_error(sample_webhook_payload, mock_settings):
    """When LLM raises, fallback bilingual message is sent."""
    from app.llm import LLMError
    from app.main import handle_message

    mock_chatwoot = AsyncMock()
    mock_chatwoot.get_messages.return_value = [
        {
            "id": 1,
            "content": "Hola",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000100,
        },
    ]

    mock_llm = AsyncMock()
    mock_llm.generate.side_effect = LLMError("API error 500")

    with patch("app.main.chatwoot_client", mock_chatwoot), \
         patch("app.main.llm_provider", mock_llm), \
         patch("app.main.settings", mock_settings):
        await handle_message(sample_webhook_payload)

    # Fallback message was sent
    mock_chatwoot.send_message.assert_called_once()
    fallback_content = mock_chatwoot.send_message.call_args.args[2] if len(mock_chatwoot.send_message.call_args.args) > 2 else mock_chatwoot.send_message.call_args.kwargs["content"]
    assert "Gracias por contactarnos" in fallback_content
    assert "Thank you" in fallback_content
