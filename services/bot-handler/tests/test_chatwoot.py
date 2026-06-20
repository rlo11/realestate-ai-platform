"""Tests for Chatwoot API client."""
import httpx
import pytest
import respx


@pytest.mark.asyncio
async def test_get_messages_returns_list():
    """ChatwootClient.get_messages returns message list from payload key."""
    from app.chatwoot import ChatwootClient

    with respx.mock:
        route = respx.get(
            "http://chatwoot-test:3000/api/v1/accounts/1/conversations/42/messages"
        ).mock(return_value=httpx.Response(200, json={"payload": [{"id": 1, "content": "Hello"}]}))

        async with httpx.AsyncClient() as client:
            cw = ChatwootClient(
                base_url="http://chatwoot-test:3000",
                bot_token="test-token",
                client=client,
            )
            result = await cw.get_messages(account_id=1, conversation_id=42)

        assert route.called
        assert isinstance(result, list)
        assert len(result) == 1
        assert result[0]["content"] == "Hello"
        # Verify auth header was sent
        assert route.calls[0].request.headers["api_access_token"] == "test-token"


@pytest.mark.asyncio
async def test_send_message_posts_outgoing():
    """ChatwootClient.send_message sends correct body."""
    from app.chatwoot import ChatwootClient

    with respx.mock:
        route = respx.post(
            "http://chatwoot-test:3000/api/v1/accounts/1/conversations/42/messages"
        ).mock(return_value=httpx.Response(200, json={"id": 99}))

        async with httpx.AsyncClient() as client:
            cw = ChatwootClient(
                base_url="http://chatwoot-test:3000",
                bot_token="test-token",
                client=client,
            )
            await cw.send_message(account_id=1, conversation_id=42, content="Hello")

        assert route.called
        import json
        body = json.loads(route.calls[0].request.content)
        assert body["content"] == "Hello"
        assert body["message_type"] == "outgoing"
        assert body["private"] is False


@pytest.mark.asyncio
async def test_send_private_note():
    """ChatwootClient.send_message with private=True sets private flag."""
    from app.chatwoot import ChatwootClient

    with respx.mock:
        route = respx.post(
            "http://chatwoot-test:3000/api/v1/accounts/1/conversations/42/messages"
        ).mock(return_value=httpx.Response(200, json={"id": 100}))

        async with httpx.AsyncClient() as client:
            cw = ChatwootClient(
                base_url="http://chatwoot-test:3000",
                bot_token="test-token",
                client=client,
            )
            await cw.send_message(
                account_id=1, conversation_id=42, content="Lead note", private=True
            )

        assert route.called
        import json
        body = json.loads(route.calls[0].request.content)
        assert body["private"] is True


@pytest.mark.asyncio
async def test_toggle_status_to_open():
    """ChatwootClient.toggle_status sends {'status': 'open'}."""
    from app.chatwoot import ChatwootClient

    with respx.mock:
        route = respx.post(
            "http://chatwoot-test:3000/api/v1/accounts/1/conversations/42/toggle_status"
        ).mock(return_value=httpx.Response(200, json={"status": "open"}))

        async with httpx.AsyncClient() as client:
            cw = ChatwootClient(
                base_url="http://chatwoot-test:3000",
                bot_token="test-token",
                client=client,
            )
            await cw.toggle_status(account_id=1, conversation_id=42, status="open")

        assert route.called
        import json
        body = json.loads(route.calls[0].request.content)
        assert body["status"] == "open"
        assert route.calls[0].request.headers["api_access_token"] == "test-token"
