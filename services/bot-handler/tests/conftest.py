"""Shared test fixtures for bot-handler tests."""
import tempfile
from pathlib import Path

import pytest


@pytest.fixture
def sample_webhook_payload():
    """Complete Chatwoot AgentBot webhook payload for an incoming pending message."""
    return {
        "event": "message_created",
        "content": "Hola, me interesa Marea 33",
        "message_type": "incoming",
        "sender": {
            "id": 1,
            "name": "Visitor",
            "type": "contact",
        },
        "account": {"id": 1},
        "conversation": {
            "display_id": 42,
            "status": "pending",
            "additional_attributes": {
                "browser_language": "es",
            },
        },
        "inbox": {"id": 1},
    }


@pytest.fixture
def sample_webhook_outgoing():
    """Chatwoot webhook payload for an outgoing message (should be filtered)."""
    return {
        "event": "message_created",
        "content": "Welcome to MAREA!",
        "message_type": "outgoing",
        "sender": {
            "id": 100,
            "name": "Bot",
            "type": "agent_bot",
        },
        "account": {"id": 1},
        "conversation": {
            "display_id": 42,
            "status": "pending",
            "additional_attributes": {
                "browser_language": "es",
            },
        },
        "inbox": {"id": 1},
    }


@pytest.fixture
def sample_webhook_non_pending():
    """Chatwoot webhook payload for a non-pending conversation (should be filtered)."""
    return {
        "event": "message_created",
        "content": "Hola, tengo otra pregunta",
        "message_type": "incoming",
        "sender": {
            "id": 1,
            "name": "Visitor",
            "type": "contact",
        },
        "account": {"id": 1},
        "conversation": {
            "display_id": 42,
            "status": "open",
            "additional_attributes": {
                "browser_language": "es",
            },
        },
        "inbox": {"id": 1},
    }


@pytest.fixture
def sample_webhook_assigned_meta():
    """Pending conversation with a human assignee under conversation.meta.assignee."""
    return {
        "event": "message_created",
        "content": "Hola, tengo una pregunta",
        "message_type": "incoming",
        "sender": {"id": 1, "name": "Visitor", "type": "contact"},
        "account": {"id": 1},
        "conversation": {
            "display_id": 42,
            "status": "pending",
            "meta": {
                "assignee": {"id": 7, "name": "Sales Lead", "type": "user"},
            },
            "additional_attributes": {"browser_language": "es"},
        },
        "inbox": {"id": 1},
    }


@pytest.fixture
def sample_webhook_assigned_direct():
    """Pending conversation with a human assignee under conversation.assignee_id."""
    return {
        "event": "message_created",
        "content": "Hola, tengo una pregunta",
        "message_type": "incoming",
        "sender": {"id": 1, "name": "Visitor", "type": "contact"},
        "account": {"id": 1},
        "conversation": {
            "display_id": 42,
            "status": "pending",
            "assignee_id": 7,
            "additional_attributes": {"browser_language": "es"},
        },
        "inbox": {"id": 1},
    }


@pytest.fixture
def sample_messages_history():
    """Simulated Chatwoot GET messages response with 5 alternating messages about Marea 33."""
    return [
        {
            "id": 1,
            "content": "Hola, me interesa Marea 33",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000100,
        },
        {
            "id": 2,
            "content": "Bienvenido! Marea 33 es un desarrollo de 48 lofts de lujo en the Mexican Caribbean.",
            "message_type": 1,
            "content_type": "text",
            "created_at": 1712000200,
        },
        {
            "id": 3,
            "content": "Cuanto cuestan los estudios?",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000300,
        },
        {
            "id": 4,
            "content": "Los estudios de 48 m2 empiezan desde $225,000 USD. Le gustaria conocer los planes de pago?",
            "message_type": 1,
            "content_type": "text",
            "created_at": 1712000400,
        },
        {
            "id": 5,
            "content": "Si, me interesan. Mi nombre es Juan Garcia.",
            "message_type": 0,
            "content_type": "text",
            "created_at": 1712000500,
        },
    ]


@pytest.fixture
def sample_handoff_response():
    """LLM response containing visitor reply, HANDOFF marker, and LEAD_DATA block."""
    return (
        "Excelente, Juan! Le voy a conectar con uno de nuestros asesores de "
        "inversion que podra asistirle personalmente. Estaran con usted en breve!\n\n"
        "[HANDOFF]\n"
        '[LEAD_DATA]{"name": "Juan Garcia", "phone": "+52123456", '
        '"development_interest": "marea-33", "language": "es"}[/LEAD_DATA]'
    )


@pytest.fixture
def sample_normal_response():
    """LLM response with just a normal conversational reply (no markers)."""
    return (
        "Marea 33 ofrece estudios de 48 m2 y lofts de una recamara de 53 m2, "
        "ambos con acabados naturales de chukum y marmol Maya Beige. "
        "Le gustaria conocer la disponibilidad actual?"
    )


@pytest.fixture
def mock_settings():
    """Settings instance with test values and a temporary system prompt file."""
    from app.config import Settings

    # Create a temp file with test system prompt content
    tmp = tempfile.NamedTemporaryFile(
        mode="w", suffix=".md", delete=False, encoding="utf-8"
    )
    tmp.write("Test system prompt")
    tmp.close()

    settings = Settings(
        system_prompt_path=tmp.name,
        chatwoot_bot_token="test-token",
        gemini_api_key="test-gemini-key",
    )
    yield settings

    # Cleanup
    Path(tmp.name).unlink(missing_ok=True)
