"""Tests for LLM provider abstraction."""
import json

import httpx
import pytest
import respx


@pytest.mark.asyncio
async def test_gemini_provider_formats_request():
    """GeminiProvider builds correct request body with systemInstruction and contents."""
    from app.llm import GeminiProvider

    with respx.mock:
        route = respx.post(
            url__startswith="https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
        ).mock(return_value=httpx.Response(200, json={
            "candidates": [{"content": {"parts": [{"text": "Hola!"}]}}]
        }))

        async with httpx.AsyncClient() as client:
            provider = GeminiProvider(api_key="test-key", client=client)
            result = await provider.generate(
                system_prompt="You are helpful",
                messages=[{"role": "user", "content": "Hello"}],
                temperature=0.7,
                max_tokens=500,
            )

        assert route.called
        assert result == "Hola!"

        # Verify request format
        body = json.loads(route.calls[0].request.content)
        assert body["systemInstruction"]["parts"][0]["text"] == "You are helpful"
        assert body["generationConfig"]["temperature"] == 0.7
        assert body["generationConfig"]["maxOutputTokens"] == 500
        # Verify role mapping: "user" stays "user"
        assert body["contents"][0]["role"] == "user"
        assert body["contents"][0]["parts"][0]["text"] == "Hello"

        # Verify API key header
        assert route.calls[0].request.headers["x-goog-api-key"] == "test-key"


@pytest.mark.asyncio
async def test_claude_provider_formats_request():
    """ClaudeProvider builds correct request body with system string and messages."""
    from app.llm import ClaudeProvider

    with respx.mock:
        route = respx.post(
            "https://api.anthropic.com/v1/messages"
        ).mock(return_value=httpx.Response(200, json={
            "content": [{"text": "Bonjour!"}]
        }))

        async with httpx.AsyncClient() as client:
            provider = ClaudeProvider(api_key="test-key", client=client)
            result = await provider.generate(
                system_prompt="You are helpful",
                messages=[{"role": "user", "content": "Hello"}],
                temperature=0.7,
                max_tokens=500,
            )

        assert route.called
        assert result == "Bonjour!"

        # Verify request format
        body = json.loads(route.calls[0].request.content)
        assert body["system"] == "You are helpful"
        assert body["messages"] == [{"role": "user", "content": "Hello"}]
        assert body["max_tokens"] == 500
        assert body["temperature"] == 0.7  # regression: Claude must honor temperature

        # Verify headers
        headers = route.calls[0].request.headers
        assert headers["x-api-key"] == "test-key"
        assert headers["anthropic-version"] == "2023-06-01"


@pytest.mark.asyncio
async def test_openai_provider_formats_request():
    """OpenAIProvider builds correct request body with system role message."""
    from app.llm import OpenAIProvider

    with respx.mock:
        route = respx.post(
            "https://api.openai.com/v1/chat/completions"
        ).mock(return_value=httpx.Response(200, json={
            "choices": [{"message": {"content": "Hi there!"}}]
        }))

        async with httpx.AsyncClient() as client:
            provider = OpenAIProvider(api_key="test-key", client=client)
            result = await provider.generate(
                system_prompt="You are helpful",
                messages=[{"role": "user", "content": "Hello"}],
                temperature=0.7,
                max_tokens=500,
            )

        assert route.called
        assert result == "Hi there!"

        # Verify request format
        body = json.loads(route.calls[0].request.content)
        assert body["messages"][0] == {"role": "system", "content": "You are helpful"}
        assert body["messages"][1] == {"role": "user", "content": "Hello"}
        assert body["temperature"] == 0.7
        assert body["max_tokens"] == 500

        # Verify Authorization header
        assert route.calls[0].request.headers["authorization"] == "Bearer test-key"


def test_provider_selection_gemini():
    """get_provider('gemini') returns GeminiProvider."""
    from app.llm import GeminiProvider, get_provider

    provider = get_provider("gemini", api_key="key", client=httpx.AsyncClient())
    assert isinstance(provider, GeminiProvider)


def test_provider_selection_claude():
    """get_provider('claude') returns ClaudeProvider."""
    from app.llm import ClaudeProvider, get_provider

    provider = get_provider("claude", api_key="key", client=httpx.AsyncClient())
    assert isinstance(provider, ClaudeProvider)


def test_provider_selection_openai():
    """get_provider('openai') returns OpenAIProvider."""
    from app.llm import OpenAIProvider, get_provider

    provider = get_provider("openai", api_key="key", client=httpx.AsyncClient())
    assert isinstance(provider, OpenAIProvider)


def test_provider_raises_on_invalid():
    """get_provider('invalid') raises ValueError."""
    from app.llm import get_provider

    with pytest.raises(ValueError, match="Unknown LLM provider"):
        get_provider("invalid", api_key="key", client=httpx.AsyncClient())


@pytest.mark.asyncio
async def test_llm_error_raises_exception():
    """LLM HTTP error raises LLMError."""
    from app.llm import GeminiProvider, LLMError

    with respx.mock:
        respx.post(
            url__startswith="https://generativelanguage.googleapis.com"
        ).mock(return_value=httpx.Response(500, json={"error": "Internal"}))

        async with httpx.AsyncClient() as client:
            provider = GeminiProvider(api_key="test-key", client=client)
            with pytest.raises(LLMError):
                await provider.generate(
                    system_prompt="test",
                    messages=[{"role": "user", "content": "test"}],
                )
