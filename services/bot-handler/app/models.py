"""Pydantic v2 models for Chatwoot webhook payloads and lead data."""
from pydantic import BaseModel, ConfigDict


class WebhookSender(BaseModel):
    """Sender information from Chatwoot webhook."""

    id: int
    name: str = "Visitor"
    type: str = "contact"


class WebhookAccount(BaseModel):
    """Account information from Chatwoot webhook."""

    id: int


class ConversationAttributes(BaseModel):
    """Additional attributes on a Chatwoot conversation."""

    browser_language: str = ""

    model_config = ConfigDict(extra="allow")


class WebhookConversation(BaseModel):
    """Conversation data from Chatwoot webhook."""

    display_id: int
    status: str
    additional_attributes: ConversationAttributes = ConversationAttributes()


class WebhookPayload(BaseModel):
    """Complete Chatwoot AgentBot webhook payload."""

    event: str = "message_created"
    content: str = ""
    message_type: str | int = "incoming"
    sender: WebhookSender | None = None
    account: WebhookAccount
    conversation: WebhookConversation
    inbox: dict = {}


class LeadData(BaseModel):
    """Extracted lead qualification data from LLM response."""

    name: str | None = None
    phone: str | None = None
    email: str | None = None
    development_interest: str | None = None
    budget: str | None = None
    timeline: str | None = None
    nationality: str | None = None
    language: str | None = None


class HandoffEnvelope(BaseModel):
    """Primary-path envelope POSTed from bot-handler to n8n after handoff.

    Consumed by n8n workflow 15-auto-01-chat-to-lead (Twenty Person + Opportunity
    upsert) and 15-auto-02-handoff-alert (Chatwoot @Sales Lead mention).

    Shape locked in automation/docs/webhook-contracts.md -- "Primary-path envelope".
    """

    lead_data: LeadData
    conversation_id: int
    account_id: int
    inbox_id: int | None = None
    source_language: str
    private_note_text: str
    idempotency_key: str
    occurred_at: str  # ISO8601 UTC -- "2026-05-01T18:30:00Z"
