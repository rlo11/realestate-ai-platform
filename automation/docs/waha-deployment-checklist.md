# WAHA Plus Deployment Checklist -- VPS-1

Quick-reference checklist for Phase 13 Plan 02 Task 1.
Full details: `automation/docs/whatsapp-setup-guide.md`

## Pre-flight

- [ ] WAHA Plus Patreon key available (Docker registry credentials)
- [ ] SSH access to VPS-1 working
- [ ] Dedicated MAREA phone (+52 998 555 0123) physically available for QR scan
- [ ] Latest code on VPS-1: `cd /opt/marea && git pull`

## Deployment Steps

### 1. Docker registry login
```bash
ssh root@<VPS-1-IP>
docker login ghcr.io  # Use WAHA Plus Patreon credentials
```

### 2. Pull images
```bash
cd /opt/marea/docker
docker compose pull waha waha-redis
```

### 3. Generate secrets and add to .env
```bash
# Generate keys
echo "WAHA_API_KEY=$(openssl rand -hex 16)"
echo "WAHA_DASHBOARD_PASSWORD=$(openssl rand -hex 16)"

# Edit .env -- add the generated values
nano /opt/marea/docker/.env
```
- [ ] WAHA_API_KEY set
- [ ] WAHA_DASHBOARD_PASSWORD set

### 4. Create Chatwoot API inbox
1. Go to https://chat.marea-capital.example
2. Settings -> Inboxes -> Add Inbox -> **API** (not WhatsApp)
3. Name: "WhatsApp" or "WhatsApp MAREA"
4. Webhook URL: `http://waha:3000/api/chatwoot/webhook`
5. Note the Inbox ID and Inbox Identifier
6. Add to .env:
   - [ ] CHATWOOT_WA_INBOX_ID=<id>
   - [ ] CHATWOOT_WA_INBOX_IDENTIFIER=<identifier>

### 5. Get Chatwoot User API token
1. In Chatwoot, click profile avatar -> Profile Settings
2. Copy Access Token (NOT Platform App token)
3. Add to .env:
   - [ ] CHATWOOT_USER_API_TOKEN=<token>

### 6. Start WAHA services
```bash
cd /opt/marea/docker
docker compose up -d waha-redis waha
docker compose ps  # Both should show "healthy" within 30-60s
```
- [ ] waha-redis healthy
- [ ] waha healthy

### 7. Authenticate WhatsApp (QR scan)
```bash
# Option A: SSH tunnel to WAHA dashboard
ssh -L 3001:localhost:3000 root@<VPS-1-IP> -N
# Then open http://localhost:3001/dashboard in browser

# Option B: If WAHA has no exposed port, use docker exec
ssh root@<VPS-1-IP>
# Temporarily expose for QR: edit docker-compose to add ports: ["3001:3000"] to waha, then:
docker compose up -d waha
# Open http://<VPS-IP>:3001/dashboard (remove port mapping after scan)
```
1. Login: admin / <WAHA_DASHBOARD_PASSWORD>
2. Start session named "default"
3. Scan QR with MAREA phone
4. Wait for status: **WORKING**

- [ ] WhatsApp session status is WORKING

### 8. Configure WAHA Chatwoot App
```bash
# Run on VPS-1 (source .env first)
source /opt/marea/docker/.env

curl -X POST "http://localhost:3000/api/apps" \
  -H "X-Api-Key: ${WAHA_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "session": "default",
    "app": "chatwoot",
    "config": {
      "url": "http://chatwoot-rails:3000",
      "accountId": 1,
      "accountToken": "'"${CHATWOOT_USER_API_TOKEN}"'",
      "inboxId": '"${CHATWOOT_WA_INBOX_ID}"',
      "inboxIdentifier": "'"${CHATWOOT_WA_INBOX_IDENTIFIER}"'"
    }
  }'
```

Verify:
```bash
curl -s -H "X-Api-Key: ${WAHA_API_KEY}" http://localhost:3000/api/apps | python3 -m json.tool
```
- [ ] Chatwoot App shows app=chatwoot with correct inboxId

### 9. Attach AgentBot to WhatsApp inbox
```bash
# Option A: Re-run register_bot.py with WA inbox
source /opt/marea/docker/.env
CHATWOOT_WA_INBOX_ID=${CHATWOOT_WA_INBOX_ID} python3 /opt/marea/bot-handler/scripts/register_bot.py

# Option B: If bot already registered, attach manually
# First find the bot ID:
curl -s -H "api_access_token: ${CHATWOOT_PLATFORM_TOKEN}" \
  https://chat.marea-capital.example/platform/api/v1/agent_bots | python3 -m json.tool

# Then attach (replace <BOT_ID>):
curl -X POST "https://chat.marea-capital.example/api/v1/accounts/1/inboxes/${CHATWOOT_WA_INBOX_ID}/set_agent_bot" \
  -H "api_access_token: ${CHATWOOT_PLATFORM_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{"agent_bot": <BOT_ID>}'
```
- [ ] AgentBot attached to WhatsApp inbox

### 10. Run verification script
```bash
bash /opt/marea/automation/scripts/verify-waha-deployment.sh
```
- [ ] All checks pass

## Pitfalls

| Issue | Fix |
|-------|-----|
| Health check 401 | Ensure WAHA_API_KEY_EXCLUDE_PATH=/health,/ping in docker-compose.yml (already set) |
| Wrong token type for WAHA App | Must use User API token from Profile Settings, NOT Platform App token |
| Messages not reaching Chatwoot | Verify inbox webhook URL is `http://waha:3000/api/chatwoot/webhook` |
| Cannot pull waha-plus image | Docker login to correct registry (check Patreon welcome page) |
| QR code expires | Re-start session in WAHA dashboard, scan again within 30s |
