"""
One-time script to register the bot-handler as a Chatwoot AgentBot.

Prerequisites:
1. Create a Platform App in Chatwoot Super Admin console (/super_admin/platform_apps)
2. Copy the platform access_token
3. Set environment variables (see docker/.env.example)

Usage: python bot-handler/scripts/register_bot.py

Environment variables required:
- CHATWOOT_URL (default: https://chat.marea-capital.example)
- CHATWOOT_PLATFORM_TOKEN (from super admin)
- CHATWOOT_ACCOUNT_ID (default: 1)
- CHATWOOT_INBOX_ID (the website inbox ID)
- CHATWOOT_WA_INBOX_ID (optional, WhatsApp inbox ID for multi-channel bot)
"""
import httpx
import os
import sys


def register():
    url = os.environ.get("CHATWOOT_URL", "https://chat.marea-capital.example").rstrip("/")
    token = os.environ.get("CHATWOOT_PLATFORM_TOKEN")
    if not token:
        print("ERROR: CHATWOOT_PLATFORM_TOKEN not set. Create a Platform App at /super_admin/platform_apps")
        sys.exit(1)

    account_id = int(os.environ.get("CHATWOOT_ACCOUNT_ID", "1"))
    inbox_id = os.environ.get("CHATWOOT_INBOX_ID")
    if not inbox_id:
        print("ERROR: CHATWOOT_INBOX_ID not set. Check Chatwoot Admin -> Settings -> Inboxes")
        sys.exit(1)
    inbox_id = int(inbox_id)

    webhook_url = "http://bot-handler:8000/webhook"
    headers = {"api_access_token": token, "Content-Type": "application/json"}

    # Step 1: Create AgentBot via Platform API
    print(f"Creating AgentBot at {url}/platform/api/v1/agent_bots ...")
    resp = httpx.post(
        f"{url}/platform/api/v1/agent_bots",
        headers=headers,
        json={
            "name": "MAREA AI Concierge",
            "description": "Bilingual AI-powered real estate concierge for MAREA",
            "outgoing_url": webhook_url,
            "account_id": account_id,
        },
    )
    if resp.status_code != 200:
        print(f"ERROR creating AgentBot: {resp.status_code} {resp.text}")
        sys.exit(1)

    bot = resp.json()
    bot_id = bot["id"]
    bot_token = bot.get("access_token", "N/A")
    print(f"Created AgentBot: id={bot_id}, name={bot['name']}")
    print(f"Bot access_token: {bot_token}")
    print(f">>> Save this token as CHATWOOT_BOT_TOKEN in your .env file <<<")

    # Step 2: Assign bot to inbox via Application API
    print(f"\nAssigning bot {bot_id} to inbox {inbox_id} ...")
    resp2 = httpx.post(
        f"{url}/api/v1/accounts/{account_id}/inboxes/{inbox_id}/set_agent_bot",
        headers=headers,
        json={"agent_bot": bot_id},
    )
    if resp2.status_code not in (200, 204):
        print(f"WARNING: Could not assign bot to inbox: {resp2.status_code} {resp2.text}")
        print("You may need to assign manually in Chatwoot Admin -> Inboxes -> Settings")
    else:
        print(f"Assigned bot {bot_id} to inbox {inbox_id}")

    # Step 3: Optionally assign bot to WhatsApp inbox
    wa_inbox_id = os.environ.get("CHATWOOT_WA_INBOX_ID")
    if wa_inbox_id:
        wa_inbox_id = int(wa_inbox_id)
        print(f"\nAssigning bot {bot_id} to WhatsApp inbox {wa_inbox_id} ...")
        resp3 = httpx.post(
            f"{url}/api/v1/accounts/{account_id}/inboxes/{wa_inbox_id}/set_agent_bot",
            headers=headers,
            json={"agent_bot": bot_id},
        )
        if resp3.status_code not in (200, 204):
            print(f"WARNING: Could not assign bot to WA inbox: {resp3.status_code} {resp3.text}")
        else:
            print(f"Assigned bot {bot_id} to WhatsApp inbox {wa_inbox_id}")
    else:
        print("\nSkipping WhatsApp inbox assignment (CHATWOOT_WA_INBOX_ID not set)")

    print("\n--- SETUP COMPLETE ---")
    print(f"1. Add CHATWOOT_BOT_TOKEN={bot_token} to docker/.env")
    print(f"2. Restart bot-handler: docker compose up -d bot-handler")
    print(f"3. Test by sending a message on the website chat widget")
    print(f"4. If WhatsApp inbox set up: CHATWOOT_WA_INBOX_ID={wa_inbox_id or 'not set'}")


if __name__ == "__main__":
    register()
