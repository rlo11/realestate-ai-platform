#!/bin/bash
# Phase 11 memory monitoring -- logs docker stats every 5 minutes
# Cron: */5 * * * * /opt/marea/docker/scripts/monitor-memory.sh
# Check after 48h: grep -i oom /var/log/marea-docker-stats.log
LOGFILE="/var/log/marea-docker-stats.log"
echo "$(date -Iseconds) --- docker stats snapshot ---" >> "$LOGFILE"
docker stats --no-stream --format "table {{.Name}}\t{{.MemUsage}}\t{{.MemPerc}}" >> "$LOGFILE"
echo "" >> "$LOGFILE"

# Also check for OOM kills
OOM_COUNT=$(docker inspect --format='{{.State.OOMKilled}}' $(docker ps -aq) 2>/dev/null | grep -c true || true)
if [ "$OOM_COUNT" -gt 0 ]; then
  echo "$(date -Iseconds) WARNING: $OOM_COUNT container(s) OOM-killed!" >> "$LOGFILE"
fi
