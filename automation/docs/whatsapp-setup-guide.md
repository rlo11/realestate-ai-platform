# WhatsApp Channel Setup Guide -- MAREA (WAHA Plus)

## Overview
Connect WhatsApp to Chatwoot via WAHA Plus self-hosted bridge. Messages to +52 998 555 0123 flow into the Chatwoot inbox and are served by the same AI concierge bot (Akna) as web chat.

**Architecture:** WhatsApp User -> WAHA Plus (NOWEB engine) -> Redis job queue -> Chatwoot API inbox -> AgentBot webhook -> bot-handler -> LLM -> Chatwoot reply -> WAHA -> WhatsApp User

## Prerequisites
- VPS-1 Docker stack running (all services from docker-compose.yml healthy)
- WAHA Plus Docker registry access (Patreon key -- docker login to private registry)
- Dedicated second phone with MAREA number (+52 998 555 0123) -- NOT Sales Lead's personal device
- SSH access to VPS-1 for tunnel to WAHA dashboard
- Chatwoot admin account access

## Step 1: Pull WAHA Plus Image
1. SSH into VPS-1
2. Authenticate with WAHA Plus Docker registry (see Patreon welcome page for credentials):
   ```bash
   docker login ghcr.io  # or registry URL from Patreon
   ```
3. Pull the image:
   ```bash
   docker compose pull waha waha-redis
   ```

## Step 2: Generate Environment Variables
1. Generate random strings for WAHA secrets:
   ```bash
   # WAHA API key
   openssl rand -hex 16
   # WAHA dashboard password
   openssl rand -hex 16
   ```
2. Add to VPS-1 `docker/.env`:
   ```
   WAHA_API_KEY=<generated-key>
   WAHA_DASHBOARD_USERNAME=admin
   WAHA_DASHBOARD_PASSWORD=<generated-password>
   ```

## Step 3: Create API Channel Inbox in Chatwoot
1. Go to https://chat.marea-capital.example
2. Settings -> Inboxes -> "Add Inbox"
3. Select "API" channel type (NOT WhatsApp -- WAHA bridges via API channel)
4. Name: "WhatsApp" or "WhatsApp MAREA"
5. Set webhook URL to: `http://waha:3000/webhooks/chatwoot/default/chatwoot-bridge` where:
   - `default` is the WAHA session name (matches Step 6 QR scan)
   - `chatwoot-bridge` is the app ID you'll assign when creating the WAHA Chatwoot App (Step 7)
   - NOT the Chatwoot inbox identifier — that's a different thing
6. Note the **Inbox ID** and **Inbox Identifier** from the created inbox
7. Add to VPS-1 `docker/.env`:
   ```
   CHATWOOT_WA_INBOX_ID=<inbox-id>
   CHATWOOT_WA_INBOX_IDENTIFIER=<inbox-identifier>
   ```

## Step 4: Get Chatwoot User API Token
1. In Chatwoot, click your profile avatar -> Profile Settings
2. Copy the **Access Token** (under "Access Token" section)
3. This is a USER API token -- different from the Platform App token used for AgentBot registration
4. Add to VPS-1 `docker/.env`:
   ```
   CHATWOOT_USER_API_TOKEN=<user-access-token>
   ```

## Step 5: Start WAHA Services
```bash
cd /opt/marea/docker  # or wherever docker-compose.yml lives on VPS
docker compose up -d waha-redis waha
docker compose ps  # verify both services are healthy
```

## Step 6: Authenticate WhatsApp (QR Scan)
1. Open SSH tunnel to WAHA dashboard:
   ```bash
   ssh -L 3001:localhost:3000 root@<VPS-1-IP> -N
   # Or if WAHA is not on port 3000 externally, use:
   # ssh -L 3001:waha:3000 root@<VPS-1-IP> -N
   ```
   Note: The above tunnel may need adjustment. If WAHA has no ports mapped, use:
   ```bash
   ssh root@<VPS-1-IP> "docker exec waha wget -qO- http://localhost:3000/api/sessions"
   ```
   to verify WAHA is running, then use the Docker network approach below.

2. Alternative: Forward port via Docker exec:
   ```bash
   ssh root@<VPS-1-IP>
   docker compose -f /opt/marea/docker/docker-compose.yml exec -it waha sh
   # Check sessions: wget -qO- http://localhost:3000/api/sessions
   ```

3. Access WAHA Dashboard at http://localhost:3001/dashboard
4. Login with WAHA_DASHBOARD_USERNAME / WAHA_DASHBOARD_PASSWORD
5. Start a new session named "default"
6. Scan the QR code with the dedicated MAREA phone (+52 998 555 0123)
7. Wait for session status to show "WORKING"

## Step 7: Configure WAHA Chatwoot App
After the WhatsApp session is authenticated, configure the Chatwoot bridge:

```bash
# Run from VPS-1 (or via SSH)
curl -X POST "http://localhost:3000/api/apps" \
  -H "X-Api-Key: ${WAHA_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "session": "default",
    "app": "chatwoot",
    "config": {
      "url": "http://chatwoot-rails:3000",
      "accountId": 1,
      "accountToken": "'${CHATWOOT_USER_API_TOKEN}'",
      "inboxId": '${CHATWOOT_WA_INBOX_ID}',
      "inboxIdentifier": "'${CHATWOOT_WA_INBOX_IDENTIFIER}'"
    }
  }'
```

Verify the app is configured:
```bash
curl -s -H "X-Api-Key: ${WAHA_API_KEY}" http://localhost:3000/api/apps | python3 -m json.tool
```

## Step 8: Attach AgentBot to WhatsApp Inbox
Run the registration script with CHATWOOT_WA_INBOX_ID set:
```bash
# If bot already registered (from Phase 12), you can manually attach:
# Use Chatwoot API directly or re-run register_bot.py
CHATWOOT_WA_INBOX_ID=<inbox-id> python bot-handler/scripts/register_bot.py
```

Or manually via API:
```bash
curl -X POST "https://chat.marea-capital.example/api/v1/accounts/1/inboxes/<INBOX_ID>/set_agent_bot" \
  -H "api_access_token: <PLATFORM_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"agent_bot": <BOT_ID>}'
```

## Step 9: Test
1. Send a WhatsApp message from developer's personal phone to +52 998 555 0123
2. Verify the message appears in Chatwoot WhatsApp inbox
3. Verify Akna (bot) responds with greeting
4. Test qualification flow: provide name, interest, budget
5. Verify handoff works: bot creates private note and sets status to "open"
6. Verify container restart persistence:
   ```bash
   docker compose restart waha
   # Wait 30 seconds
   docker compose ps  # waha should be healthy
   # Send another message -- should work without QR re-scan
   ```

## Troubleshooting

### WAHA unhealthy after restart
- Check logs: `docker compose logs waha --tail 50`
- If "Session not found": session volume may not be mounted. Check `docker volume ls | grep waha`
- If 401 on health check: verify `WAHA_API_KEY_EXCLUDE_PATH=/health,/ping` is set

### Messages not appearing in Chatwoot
- Check WAHA Chatwoot App config: `curl -s -H "X-Api-Key: $KEY" http://localhost:3000/api/apps`
- Verify inbox webhook URL is `http://waha:3000/api/chatwoot/webhook`
- Check Chatwoot logs: `docker compose logs chatwoot-rails --tail 50`

### Bot not responding to WhatsApp messages
- Check AgentBot is attached: `GET /api/v1/accounts/1/inboxes/<ID>/agent_bot`
- Check bot-handler logs: `docker compose logs bot-handler --tail 50`
- Verify bot-handler webhook fires (should see POST /webhook in logs)

### Session expired / QR needed again
1. SSH tunnel to WAHA dashboard
2. Delete old session, create new "default" session
3. Re-scan QR with dedicated MAREA phone
4. Re-configure Chatwoot App (Step 7)

## Important Notes
- WAHA dashboard is internal-only -- never expose via Caddy/public URL
- Developer (Ops) handles all QR scans -- Sales Lead does not need dashboard access
- If WAHA goes down, WhatsApp holds undelivered messages; they arrive when reconnected
- Session drops alert developer only (check WAHA logs), not Sales Lead
- Bot name is Akna -- same AI concierge on both web chat and WhatsApp
