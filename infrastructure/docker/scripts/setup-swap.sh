#!/bin/bash
# Configure swap file on VPS
# Usage: sudo bash setup-swap.sh [size_in_gb]
# VPS-1: sudo bash setup-swap.sh 1
# VPS-2: sudo bash setup-swap.sh 2
set -euo pipefail

SIZE="${1:-1}"
SWAPFILE="/swapfile"

if swapon --show | grep -q "$SWAPFILE"; then
  echo "Swap already configured at $SWAPFILE:"
  swapon --show
  exit 0
fi

echo "Creating ${SIZE}G swap file..."
fallocate -l "${SIZE}G" "$SWAPFILE"
chmod 600 "$SWAPFILE"
mkswap "$SWAPFILE"
swapon "$SWAPFILE"

# Make permanent
if ! grep -q "$SWAPFILE" /etc/fstab; then
  echo "$SWAPFILE none swap sw 0 0" >> /etc/fstab
fi

# Set swappiness to 10 (prefer RAM, swap only under pressure)
echo 'vm.swappiness=10' > /etc/sysctl.d/99-swappiness.conf
sysctl -p /etc/sysctl.d/99-swappiness.conf

echo "Swap configured:"
swapon --show
echo "Swappiness: $(cat /proc/sys/vm/swappiness)"
