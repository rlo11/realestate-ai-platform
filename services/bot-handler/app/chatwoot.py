"""Async Chatwoot API client for bot-handler."""
import logging

import httpx

logger = logging.getLogger(__name__)


class ChatwootClient:
    """Async client for Chatwoot REST API (messages, status).

    Uses two tokens: bot_token (AgentBot) for sending messages so they
    render in the widget, and user_token for reading messages since
    AgentBot tokens lack GET permissions on the conversations API.
    """

    def __init__(self, base_url: str, bot_token: str, client: httpx.AsyncClient, user_token: str = ""):
        self.base_url = base_url.rstrip("/")
        self.bot_headers = {
            "api_access_token": bot_token,
            "Content-Type": "application/json",
        }
        self.user_headers = {
            "api_access_token": user_token or bot_token,
            "Content-Type": "application/json",
        }
        self.client = client

    async def get_messages(self, account_id: int, conversation_id: int) -> list[dict]:
        """Fetch conversation messages from Chatwoot API.

        Returns the 'payload' list from the response JSON.
        Uses user_token since AgentBot tokens can't GET messages.
        """
        url = (
            f"{self.base_url}/api/v1/accounts/{account_id}"
            f"/conversations/{conversation_id}/messages"
        )
        response = await self.client.get(url, headers=self.user_headers)
        response.raise_for_status()
        return response.json().get("payload", [])

    async def send_message(
        self,
        account_id: int,
        conversation_id: int,
        content: str,
        private: bool = False,
    ) -> None:
        """Send a message (outgoing reply or private note) to a Chatwoot conversation."""
        url = (
            f"{self.base_url}/api/v1/accounts/{account_id}"
            f"/conversations/{conversation_id}/messages"
        )
        body = {
            "content": content,
            "message_type": "outgoing",
            "private": private,
        }
        response = await self.client.post(url, headers=self.bot_headers, json=body)
        response.raise_for_status()

    async def toggle_status(
        self,
        account_id: int,
        conversation_id: int,
        status: str = "open",
    ) -> None:
        """Toggle conversation status (e.g., pending -> open for handoff)."""
        url = (
            f"{self.base_url}/api/v1/accounts/{account_id}"
            f"/conversations/{conversation_id}/toggle_status"
        )
        body = {"status": status}
        response = await self.client.post(url, headers=self.bot_headers, json=body)
        response.raise_for_status()
