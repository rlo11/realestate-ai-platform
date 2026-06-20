#!/bin/bash
# Phase 11 validation -- memory limits, health checks, swap, Tailscale
set -euo pipefail
PASS=0
FAIL=0

check() {
  local label="$1"
  local result="$2"
  if [ "$result" = "PASS" ]; then
    echo "  [PASS] $label"
    PASS=$((PASS + 1))
  else
    echo "  [FAIL] $label"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== Phase 11 Validation ==="
echo ""

# INFRA-01: Sidekiq memory limit
echo "1. Memory limits (INFRA-01):"
SIDEKIQ_MEM=$(docker inspect docker-chatwoot-sidekiq-1 --format='{{.HostConfig.Memory}}' 2>/dev/null || echo "0")
# 768MB = 805306368 bytes
check "Sidekiq at 768MB (805306368 bytes)" "$([ "$SIDEKIQ_MEM" = "805306368" ] && echo PASS || echo FAIL)"

# All services have memory limits (non-zero)
for SVC in docker-caddy-1 docker-pocketbase-1 docker-n8n-1 docker-chatwoot-postgres-1 docker-chatwoot-redis-1 docker-chatwoot-rails-1 docker-chatwoot-sidekiq-1; do
  MEM=$(docker inspect "$SVC" --format='{{.HostConfig.Memory}}' 2>/dev/null || echo "0")
  check "$SVC has memory limit (got $MEM bytes)" "$([ "$MEM" != "0" ] && echo PASS || echo FAIL)"
done

echo ""
echo "2. Health checks:"
for SVC in docker-chatwoot-postgres-1 docker-chatwoot-redis-1 docker-pocketbase-1; do
  STATUS=$(docker inspect --format='{{.State.Health.Status}}' "$SVC" 2>/dev/null || echo "none")
  check "$SVC health status: $STATUS" "$([ "$STATUS" = "healthy" ] && echo PASS || echo FAIL)"
done

echo ""
echo "3. Swap:"
SWAP_TOTAL=$(swapon --show --noheadings --bytes 2>/dev/null | awk '{sum+=$3} END {print sum+0}')
check "Swap configured (got ${SWAP_TOTAL} bytes)" "$([ "$SWAP_TOTAL" -gt 0 ] && echo PASS || echo FAIL)"

SWAPPINESS=$(cat /proc/sys/vm/swappiness 2>/dev/null || echo "unknown")
check "Swappiness is 10 (got $SWAPPINESS)" "$([ "$SWAPPINESS" = "10" ] && echo PASS || echo FAIL)"

echo ""
echo "4. OOM check:"
OOM_COUNT=$(docker inspect --format='{{.State.OOMKilled}}' $(docker ps -aq) 2>/dev/null | grep -c true || true)
check "No OOM kills (found $OOM_COUNT)" "$([ "$OOM_COUNT" = "0" ] && echo PASS || echo FAIL)"

echo ""
echo "5. Tailscale tunnel (INFRA-05):"
if command -v tailscale &>/dev/null; then
  TS_STATUS=$(tailscale status --json 2>/dev/null | grep -c "Online" || echo "0")
  check "Tailscale running" "$([ "$TS_STATUS" -gt 0 ] && echo PASS || echo FAIL)"

  VPS2_IP=$(tailscale status --json 2>/dev/null | grep -oP '"100\.\d+\.\d+\.\d+"' | grep -v "$(tailscale ip -4 2>/dev/null)" | head -1 | tr -d '"' || echo "")
  if [ -n "$VPS2_IP" ]; then
    HEALTH=$(curl -s --max-time 5 "http://${VPS2_IP}:8080/healthz" 2>/dev/null || echo "UNREACHABLE")
    check "VPS-2 healthz endpoint: $HEALTH" "$([ "$HEALTH" = "OK" ] && echo PASS || echo FAIL)"
  else
    check "VPS-2 Tailscale IP reachable" "FAIL"
  fi
else
  check "Tailscale installed" "FAIL"
fi

echo ""
echo "6. Monitoring cron:"
CRON_EXISTS=$(crontab -l 2>/dev/null | grep -c "monitor-memory" || true)
check "Monitor-memory cron active" "$([ "$CRON_EXISTS" -gt 0 ] && echo PASS || echo FAIL)"

echo ""
echo "=== Results: $PASS passed, $FAIL failed ==="
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
