#!/bin/bash
# Install and authenticate Tailscale on a VPS
# Usage: sudo bash setup-tailscale.sh <auth-key> [hostname]
# Example: sudo bash setup-tailscale.sh tskey-auth-XXXXX vps1
set -euo pipefail

AUTH_KEY="${1:?Usage: setup-tailscale.sh <auth-key> [hostname]}"
HOSTNAME="${2:-$(hostname)}"

# Check if already installed and authenticated
if command -v tailscale &>/dev/null; then
  STATUS=$(tailscale status --json 2>/dev/null | grep -o '"BackendState":"[^"]*"' | cut -d'"' -f4 || echo "unknown")
  if [ "$STATUS" = "Running" ]; then
    echo "Tailscale already running:"
    tailscale status
    tailscale ip -4
    exit 0
  fi
fi

echo "Installing Tailscale..."
curl -fsSL https://tailscale.com/install.sh | sh

echo "Authenticating with pre-auth key (hostname: $HOSTNAME)..."
sudo tailscale up --auth-key="$AUTH_KEY" --hostname="$HOSTNAME"

echo ""
echo "Tailscale connected:"
tailscale status
echo ""
echo "Tailscale IPv4:"
tailscale ip -4
echo ""
echo "IMPORTANT: Go to https://login.tailscale.com/admin/machines"
echo "  1. Find this device ($HOSTNAME)"
echo "  2. Click ... -> Disable key expiry"
echo "  3. Repeat for the other VPS"
