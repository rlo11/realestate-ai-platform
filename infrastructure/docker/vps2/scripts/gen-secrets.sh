#!/usr/bin/env bash
# Generate secrets for Twenty CRM and write them to /opt/marea/vps2/.env.
# Idempotent: if .env already has both secrets set, do nothing.
set -euo pipefail

TARGET="${TARGET:-/opt/marea/vps2/.env}"
EXAMPLE="${EXAMPLE:-/opt/marea/vps2/.env.example}"

if [[ ! -f "$EXAMPLE" ]]; then
  echo "ERROR: $EXAMPLE not found — run deploy.sh first to SCP files." >&2
  exit 1
fi

# Seed .env from .env.example if missing
if [[ ! -f "$TARGET" ]]; then
  cp "$EXAMPLE" "$TARGET"
  chmod 600 "$TARGET"
fi

# Generate APP_SECRET if empty (per upstream install.sh line 103)
if ! grep -qE '^APP_SECRET=.+' "$TARGET"; then
  APP_SECRET="$(openssl rand -base64 32)"
  sed -i -E "s|^APP_SECRET=.*|APP_SECRET=${APP_SECRET//|/\\|}|" "$TARGET"
  echo "  generated APP_SECRET"
else
  echo "  skip APP_SECRET (already set)"
fi

# Generate PG_DATABASE_PASSWORD if empty (per upstream install.sh line 106)
if ! grep -qE '^PG_DATABASE_PASSWORD=.+' "$TARGET"; then
  PG_PASSWORD="$(openssl rand -hex 32)"
  sed -i -E "s|^PG_DATABASE_PASSWORD=.*|PG_DATABASE_PASSWORD=${PG_PASSWORD}|" "$TARGET"
  echo "  generated PG_DATABASE_PASSWORD"
else
  echo "  skip PG_DATABASE_PASSWORD (already set)"
fi

# Ensure perms
chmod 600 "$TARGET"
echo "ok: $TARGET (perms $(stat -c %a "$TARGET"))"
