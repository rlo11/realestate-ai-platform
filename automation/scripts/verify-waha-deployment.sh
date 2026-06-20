#!/usr/bin/env bash
# verify-waha-deployment.sh -- Run on VPS-1 after completing WAHA Plus deployment
# Validates all Phase 13 Plan 02 Task 1 acceptance criteria
#
# Usage: bash verify-waha-deployment.sh
# Expects to be run from /opt/marea/docker (or wherever docker-compose.yml lives)

set -euo pipefail

COMPOSE_DIR="${COMPOSE_DIR:-/opt/marea/docker}"
ENV_FILE="${COMPOSE_DIR}/.env"
PASS=0
FAIL=0
WARN=0

green() { printf "\033[32m%s\033[0m\n" "$1"; }
red()   { printf "\033[31m%s\033[0m\n" "$1"; }
yellow(){ printf "\033[33m%s\033[0m\n" "$1"; }

check() {
  local label="$1"
  local result="$2"
  if [ "$result" = "ok" ]; then
    green "[PASS] $label"
    PASS=$((PASS + 1))
  elif [ "$result" = "warn" ]; then
    yellow "[WARN] $label"
    WARN=$((WARN + 1))
  else
    red "[FAIL] $label"
    FAIL=$((FAIL + 1))
  fi
}

echo "============================================="
echo "  WAHA Plus Deployment Verification"
echo "  Phase 13 Plan 02 -- MAREA"
echo "============================================="
echo ""

# --- Check 1: .env has all WAHA variables ---
echo "--- Environment Variables ---"
REQUIRED_VARS="WAHA_API_KEY WAHA_DASHBOARD_PASSWORD CHATWOOT_USER_API_TOKEN CHATWOOT_WA_INBOX_ID CHATWOOT_WA_INBOX_IDENTIFIER"
for var in $REQUIRED_VARS; do
  val=$(grep "^${var}=" "$ENV_FILE" 2>/dev/null | cut -d= -f2-)
  if [ -n "$val" ] && [[ "$val" != change-me* ]]; then
    check "$var is set" "ok"
  else
    check "$var is set (missing or placeholder)" "fail"
  fi
done
echo ""

# --- Check 2: waha-redis healthy ---
echo "--- Container Health ---"
cd "$COMPOSE_DIR"

WAHA_REDIS_STATUS=$(docker compose ps --format '{{.Name}} {{.Status}}' 2>/dev/null | grep waha-redis || echo "")
if echo "$WAHA_REDIS_STATUS" | grep -qi "healthy"; then
  check "waha-redis is healthy" "ok"
elif [ -n "$WAHA_REDIS_STATUS" ]; then
  check "waha-redis running but not healthy: $WAHA_REDIS_STATUS" "fail"
else
  check "waha-redis container not found" "fail"
fi

WAHA_STATUS=$(docker compose ps --format '{{.Name}} {{.Status}}' 2>/dev/null | grep -E '\bwaha\b' | grep -v redis || echo "")
if echo "$WAHA_STATUS" | grep -qi "healthy"; then
  check "waha is healthy" "ok"
elif [ -n "$WAHA_STATUS" ]; then
  check "waha running but not healthy: $WAHA_STATUS" "fail"
else
  check "waha container not found" "fail"
fi
echo ""

# --- Check 3: WAHA health endpoint ---
echo "--- WAHA API ---"
HEALTH=$(docker exec waha wget -qO- http://localhost:3000/health 2>/dev/null || echo "UNREACHABLE")
if echo "$HEALTH" | grep -qi "ok\|true\|healthy"; then
  check "WAHA /health endpoint" "ok"
else
  check "WAHA /health endpoint: $HEALTH" "fail"
fi

# Load WAHA_API_KEY from .env
WAHA_API_KEY=$(grep "^WAHA_API_KEY=" "$ENV_FILE" 2>/dev/null | cut -d= -f2-)

# --- Check 4: WAHA session status ---
SESSIONS=$(docker exec waha wget -qO- --header="X-Api-Key: ${WAHA_API_KEY}" http://localhost:3000/api/sessions 2>/dev/null || echo "UNREACHABLE")
if echo "$SESSIONS" | grep -qi '"WORKING"'; then
  check "WAHA session status is WORKING" "ok"
elif echo "$SESSIONS" | grep -qi '"SCAN_QR"'; then
  check "WAHA session needs QR scan (status: SCAN_QR)" "fail"
else
  check "WAHA session status: $SESSIONS" "fail"
fi

# --- Check 5: WAHA Chatwoot App configured ---
APPS=$(docker exec waha wget -qO- --header="X-Api-Key: ${WAHA_API_KEY}" http://localhost:3000/api/apps 2>/dev/null || echo "UNREACHABLE")
if echo "$APPS" | grep -qi '"chatwoot"'; then
  check "WAHA Chatwoot App configured" "ok"
  # Verify correct inboxId
  INBOX_ID=$(grep "^CHATWOOT_WA_INBOX_ID=" "$ENV_FILE" 2>/dev/null | cut -d= -f2-)
  if echo "$APPS" | grep -q "\"inboxId\":${INBOX_ID}\|\"inboxId\": ${INBOX_ID}"; then
    check "Chatwoot App has correct inboxId ($INBOX_ID)" "ok"
  else
    check "Chatwoot App inboxId may not match .env ($INBOX_ID)" "warn"
  fi
else
  check "WAHA Chatwoot App not configured: $APPS" "fail"
fi
echo ""

# --- Check 6: AgentBot attached to WhatsApp inbox ---
echo "--- Chatwoot AgentBot ---"
CHATWOOT_PLATFORM_TOKEN=$(grep "^CHATWOOT_PLATFORM_TOKEN=" "$ENV_FILE" 2>/dev/null | cut -d= -f2-)
CHATWOOT_WA_INBOX_ID=$(grep "^CHATWOOT_WA_INBOX_ID=" "$ENV_FILE" 2>/dev/null | cut -d= -f2-)

if [ -n "$CHATWOOT_PLATFORM_TOKEN" ] && [ -n "$CHATWOOT_WA_INBOX_ID" ]; then
  BOT_CHECK=$(curl -sf -H "api_access_token: ${CHATWOOT_PLATFORM_TOKEN}" \
    "https://chat.marea-capital.example/api/v1/accounts/1/inboxes/${CHATWOOT_WA_INBOX_ID}/agent_bot" 2>/dev/null || echo "UNREACHABLE")
  if echo "$BOT_CHECK" | grep -qi '"id"'; then
    check "AgentBot attached to WhatsApp inbox ($CHATWOOT_WA_INBOX_ID)" "ok"
  elif echo "$BOT_CHECK" | grep -qi "UNREACHABLE"; then
    check "Could not reach Chatwoot API to verify AgentBot" "warn"
  else
    check "AgentBot NOT attached to WhatsApp inbox" "fail"
  fi
else
  check "Cannot verify AgentBot (missing CHATWOOT_PLATFORM_TOKEN or CHATWOOT_WA_INBOX_ID)" "warn"
fi
echo ""

# --- Summary ---
echo "============================================="
echo "  Results: $PASS passed, $FAIL failed, $WARN warnings"
echo "============================================="
if [ "$FAIL" -eq 0 ]; then
  green "All critical checks passed! Ready for end-to-end testing (Task 2)."
  exit 0
else
  red "$FAIL check(s) failed. Review and fix before proceeding."
  exit 1
fi
