"""LLM provider abstraction with Gemini, Claude, and OpenAI implementations."""
import logging
from abc import ABC, abstractmethod

import httpx

logger = logging.getLogger(__name__)


class LLMError(Exception):
    """Raised when an LLM API call fails."""

    pass


class LLMProvider(ABC):
    """Abstract base class for LLM providers."""

    @abstractmethod
    async def generate(
        self,
        system_prompt: str,
        messages: list[dict],
        temperature: float = 0.7,
        max_tokens: int = 500,
    ) -> str:
        """Generate a response from the LLM.

        Args:
            system_prompt: System instruction for the LLM.
            messages: Conversation history as list of {"role": str, "content": str}.
            temperature: Sampling temperature (0.0 to 1.0).
            max_tokens: Maximum tokens in the response.

        Returns:
            The generated text response.

        Raises:
            LLMError: If the API call fails.
        """
        ...


class GeminiProvider(LLMProvider):
    """Google Gemini API provider (default: gemini-2.5-flash)."""

    def __init__(
        self,
        api_key: str,
        client: httpx.AsyncClient,
        model: str = "gemini-2.5-flash",
    ):
        self.api_key = api_key
        self.client = client
        self.model = model

    async def generate(
        self,
        system_prompt: str,
        messages: list[dict],
        temperature: float = 0.7,
        max_tokens: int = 500,
    ) -> str:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta"
            f"/models/{self.model}:generateContent"
        )

        # Map roles: "user" stays "user", "assistant" becomes "model"
        contents = []
        for msg in messages:
            role = "model" if msg["role"] == "assistant" else msg["role"]
            contents.append({"role": role, "parts": [{"text": msg["content"]}]})

        body = {
            "contents": contents,
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": max_tokens,
            },
        }

        headers = {"x-goog-api-key": self.api_key, "Content-Type": "application/json"}

        try:
            response = await self.client.post(url, headers=headers, json=body)
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise LLMError(
                f"Gemini API error {exc.response.status_code}: "
                f"{exc.response.text}"
            ) from exc

        data = response.json()
        try:
            return data["candidates"][0]["content"]["parts"][0]["text"]
        except (KeyError, IndexError) as exc:
            raise LLMError(
                f"Unexpected Gemini response format: {data}"
            ) from exc


class ClaudeProvider(LLMProvider):
    """Anthropic Claude API provider (default: claude-sonnet-4-20250514)."""

    def __init__(
        self,
        api_key: str,
        client: httpx.AsyncClient,
        model: str = "claude-sonnet-4-20250514",
    ):
        self.api_key = api_key
        self.client = client
        self.model = model

    async def generate(
        self,
        system_prompt: str,
        messages: list[dict],
        temperature: float = 0.7,
        max_tokens: int = 500,
    ) -> str:
        url = "https://api.anthropic.com/v1/messages"

        body = {
            "model": self.model,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "system": system_prompt,
            "messages": messages,
        }

        headers = {
            "x-api-key": self.api_key,
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }

        try:
            response = await self.client.post(url, headers=headers, json=body)
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise LLMError(
                f"Claude API error {exc.response.status_code}: "
                f"{exc.response.text}"
            ) from exc

        data = response.json()
        try:
            return data["content"][0]["text"]
        except (KeyError, IndexError) as exc:
            raise LLMError(
                f"Unexpected Claude response format: {data}"
            ) from exc


class OpenAIProvider(LLMProvider):
    """OpenAI API provider (default: gpt-4o-mini)."""

    def __init__(
        self,
        api_key: str,
        client: httpx.AsyncClient,
        model: str = "gpt-4o-mini",
    ):
        self.api_key = api_key
        self.client = client
        self.model = model

    async def generate(
        self,
        system_prompt: str,
        messages: list[dict],
        temperature: float = 0.7,
        max_tokens: int = 500,
    ) -> str:
        url = "https://api.openai.com/v1/chat/completions"

        body = {
            "model": self.model,
            "messages": [{"role": "system", "content": system_prompt}] + messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        try:
            response = await self.client.post(url, headers=headers, json=body)
            response.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise LLMError(
                f"OpenAI API error {exc.response.status_code}: "
                f"{exc.response.text}"
            ) from exc

        data = response.json()
        try:
            return data["choices"][0]["message"]["content"]
        except (KeyError, IndexError) as exc:
            raise LLMError(
                f"Unexpected OpenAI response format: {data}"
            ) from exc


def get_provider(
    provider_name: str,
    api_key: str,
    client: httpx.AsyncClient,
) -> LLMProvider:
    """Factory function to create an LLM provider by name.

    Args:
        provider_name: One of "gemini", "claude", "openai".
        api_key: API key for the provider.
        client: Shared httpx.AsyncClient for HTTP calls.

    Returns:
        An instance of the requested LLM provider.

    Raises:
        ValueError: If provider_name is not recognized.
    """
    providers = {
        "gemini": GeminiProvider,
        "claude": ClaudeProvider,
        "openai": OpenAIProvider,
    }
    if provider_name not in providers:
        raise ValueError(
            f"Unknown LLM provider: {provider_name}. "
            f"Must be one of: {list(providers.keys())}"
        )
    return providers[provider_name](api_key=api_key, client=client)
