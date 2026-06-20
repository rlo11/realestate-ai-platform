#!/usr/bin/env bash
# twenty-backup.sh — nightly pg_dump of Twenty's Postgres, gzip, 7-day retention.
# Invoked by /etc/cron.d/twenty-backup at 03:00 local time.
#
# Twenty uses POSTGRES_DB=default (not 'twenty'). See the design notes §Pitfall F.
set -euo pipefail

cd /opt/marea/vps2

# Load secrets (PG_DATABASE_USER)
set -a
. ./.env
set +a

DATE=$(date +%Y-%m-%d)
DIR=/opt/marea/backups
OUT="$DIR/twenty-$DATE.sql.gz"

mkdir -p "$DIR"

# Dump — use -T on exec so no TTY is allocated by cron
docker compose exec -T db pg_dump -U "${PG_DATABASE_USER:-twenty}" default \
  | gzip > "$OUT"

# 7-day retention (mtime > 7 days old)
find "$DIR" -name 'twenty-*.sql.gz' -mtime +7 -delete

SIZE=$(du -h "$OUT" | cut -f1)
echo "[$DATE] backup ok: $OUT ($SIZE)"
