#!/usr/bin/env bash
# One-time setup of a fresh Oracle Cloud Ubuntu VM for NextIn. Run on the VM:
#   bash deploy/server-setup.sh
set -euo pipefail

echo "== Installing Docker and Compose from Ubuntu's own packages =="
sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-v2 git
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

echo "== Opening ports 80 and 443 in the VM's own firewall =="
# Oracle's Ubuntu images ship iptables rules that block everything except SSH,
# in addition to the cloud-side Security List (which must also allow 80 and 443).
for port in 80 443; do
  if ! sudo iptables -C INPUT -p tcp --dport "$port" -m state --state NEW -j ACCEPT 2>/dev/null; then
    sudo iptables -I INPUT 6 -p tcp --dport "$port" -m state --state NEW -j ACCEPT
  fi
done
sudo apt-get install -y iptables-persistent
sudo netfilter-persistent save

echo "== Done. Log out and back in (so the docker group applies), then:"
echo "   cp deploy/.env.server.example .env   # and fill it in"
echo "   docker compose up -d --build"
