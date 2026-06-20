#!/usr/bin/env bash
# monitor-memory.sh — VPS-2 container memory logger.
# Invoked every 5 minutes by cron (/etc/cron.d/marea-monitor on VPS-2).
# Ports the VPS-1 pattern (docker/scripts/monitor-memory.sh).
#
# Contract:
#   - writes a docker stats snapshot + OOM check to a rotating log
#   - rotates when log exceeds MAX_BYTES (default 10MB), keeps 3 most recent rotations
#   - writes to /opt/marea/logs/memory-vps2.log by default
set -euo pipefail

LOG_DIR="${LOG_DIR:-/opt/marea/logs}"
LOG_FILE="${LOG_FILE:-$LOG_DIR/memory-vps2.log}"
MAX_BYTES="${MAX_BYTES:-10485760}"  # 10 MB — rotate after this

mkdir -p "$LOG_DIR"

# Rotate if log too big
if [ -f "$LOG_FILE" ] && [ "$(stat -c %s "$LOG_FILE")" -gt "$MAX_BYTES" ]; then
  mv "$LOG_FILE" "$LOG_FILE.$(date +%Y-%m-%d-%H%M%S).old"
  # Keep only the 3 most recent .old files
  ls -1t "$LOG_DIR"/memory-vps2.log.*.old 2>/dev/null | tail -n +4 | xargs -r rm -f
fi

{
  echo "=== $(date -Iseconds) ==="
  docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.CPUPerc}}"

  # OOM check — mirror VPS-1 behavior: flag any containers with OOMKilled=true
  OOM_COUNT=$(docker inspect --format='{{.State.OOMKilled}}' $(docker ps -aq) 2>/dev/null | grep -c true || true)
  if [ "${OOM_COUNT:-0}" -gt 0 ]; then
    echo "WARNING: $OOM_COUNT container(s) OOM-killed!"
  fi

  echo
} >> "$LOG_FILE"
