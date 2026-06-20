#!/bin/bash
# Phase 5 validation — run on VPS after deployment
# Usage: bash /opt/marea/docker/scripts/validate-stack.sh
set -euo pipefail

echo "=== MAREA Stack Validation ==="
echo ""

echo "1. Container status:"
docker compose -f /opt/marea/docker/docker-compose.yml ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"

echo ""
echo "2. Memory usage per container:"
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}"

echo ""
echo "3. Total VPS memory:"
free -h

echo ""
echo "4. Swap status:"
swapon --show 2>/dev/null || echo "No swap configured"

echo ""
echo "5. OOM kill check:"
dmesg 2>/dev/null | grep -i oom | tail -5 || echo "No OOM kills found (or dmesg not available)"

echo ""
echo "6. Existing services health:"
echo -n "  PocketBase: "
curl -so /dev/null -w "%{http_code}" https://api.marea-capital.example/api/health 2>/dev/null || echo "UNREACHABLE"
echo ""
echo -n "  n8n: "
curl -so /dev/null -w "%{http_code}" https://auto.marea-capital.example/healthz 2>/dev/null || echo "UNREACHABLE"
echo ""

echo ""
echo "=== Validation complete ==="
