"""Configuration management using pydantic-settings."""
import functools
import logging
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger(__name__)


class Settings(BaseSettings):
    """Bot-handler configuration loaded from environment variables."""

    # LLM provider settings
    llm_provider: str = "gemini"  # gemini | claude | openai
    gemini_api_key: str = ""
    claude_api_key: str = ""
    openai_api_key: str = ""
    llm_temperature: float = 0.7
    llm_max_tokens: int = 500

    # Chatwoot settings
    chatwoot_url: str = "http://chatwoot-rails:3000"
    chatwoot_bot_token: str = ""
    chatwoot_user_token: str = ""  # User API token for reading messages (AgentBot token can't GET)
    chatwoot_account_id: int = 1
    # Webhook auth: HMAC-SHA256 of the raw body (X-Chatwoot-Hmac header) or a
    # shared secret in the `token` query param. Empty disables auth (local/dev only).
    webhook_secret: str = ""

    # n8n middleware
    n8n_webhook_url: str = ""  # e.g. http://n8n:5678/webhook/bot-handoff
    n8n_webhook_timeout_seconds: float = 5.0

    # Bot behavior
    system_prompt_path: str = "/app/system-prompt.md"
    max_history_messages: int = 10
    default_language: str = "es"

    # Logging
    log_level: str = "info"

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False)

    @functools.cached_property
    def system_prompt(self) -> str:
        """Load system prompt from file. Cached after first access."""
        prompt_path = Path(self.system_prompt_path)
        if not prompt_path.exists():
            raise RuntimeError(
                f"System prompt file not found: {self.system_prompt_path}. "
                "Ensure the file is mounted or the SYSTEM_PROMPT_PATH env var is correct."
            )
        content = prompt_path.read_text(encoding="utf-8")
        logger.info(
            "System prompt loaded",
            extra={"path": self.system_prompt_path, "length": len(content)},
        )
        return content
