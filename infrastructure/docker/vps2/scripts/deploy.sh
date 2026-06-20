#!/usr/bin/env bash
# Deploy Twenty CRM stack to VPS-2.
# Usage: bash docker/vps2/scripts/deploy.sh [ssh-alias]
# Default ssh-alias: "vps2"
set -euo pipefail

SSH_TARGET="${1:-vps2}"
REMOTE_DIR="/opt/marea/vps2"

echo "==> Pre-flight: check VPS-2 RAM (expect ~6 GiB)"
ssh "$SSH_TARGET" 'free -h | awk "/^Mem:/ {print \"Mem total:\", \$2}"'

echo "==> Ensure remote dir exists"
ssh "$SSH_TARGET" "sudo mkdir -p $REMOTE_DIR/scripts $REMOTE_DIR/.upstream-reference /opt/marea/backups && sudo chown -R \$(id -un):\$(id -gn) /opt/marea"

echo "==> Copy compose + env example + Caddyfile + scripts"
scp docker/vps2/docker-compose.yml "$SSH_TARGET:$REMOTE_DIR/docker-compose.yml"
scp docker/vps2/.env.example "$SSH_TARGET:$REMOTE_DIR/.env.example"
scp docker/vps2/Caddyfile "$SSH_TARGET:$REMOTE_DIR/Caddyfile"
scp docker/vps2/scripts/gen-secrets.sh "$SSH_TARGET:$REMOTE_DIR/scripts/gen-secrets.sh"
ssh "$SSH_TARGET" "chmod +x $REMOTE_DIR/scripts/gen-secrets.sh"

echo "==> Generate secrets into /opt/marea/vps2/.env (idempotent)"
ssh "$SSH_TARGET" "$REMOTE_DIR/scripts/gen-secrets.sh"

echo "==> Pull + up Twenty + Caddy stack"
# Caddy is now part of this compose (merged per Plan 14-04 auto-fix).
# The `marea` network is declared in-compose; compose will create it as
# `twenty_marea` (project-prefixed) and all services share it.
ssh "$SSH_TARGET" "cd $REMOTE_DIR && docker compose pull && docker compose up -d"

echo "==> Wait for Twenty server to report healthy (up to 180s)"
for i in $(seq 1 36); do
  STATUS=$(ssh "$SSH_TARGET" "cd $REMOTE_DIR && docker compose ps --format json server | jq -r '.Health // \"none\"'" 2>/dev/null || echo "starting")
  echo "  attempt $i: $STATUS"
  if [[ "$STATUS" == "healthy" ]]; then
    break
  fi
  sleep 5
done

echo "==> Health probes"
ssh "$SSH_TARGET" 'curl -fsS -o /dev/null -w "localhost /healthz: %{http_code}\n" http://localhost:3000/healthz'
curl -fsS -o /dev/null -w "public /healthz: %{http_code}\n" https://crm.marea-capital.example/healthz || true

echo
echo "==> NEXT (MANUAL): sign up admin + generate API key"
echo "    1. Visit https://crm.marea-capital.example"
echo "    2. Sign up as info@marea-capital.example"
echo "    3. Workspace name: Marea Capital Group"
echo "    4. Settings -> API & Webhooks -> New Secret Key"
echo "    5. Paste key into TWENTY_API_KEY= line of $REMOTE_DIR/.env on VPS-2"
echo "    6. Also store the key in VPS-1 n8n credentials (Phase 15 consumer)"
