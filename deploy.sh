#!/usr/bin/env bash
# Run this script on your VPS as root (or with sudo).
# Usage: DOMAIN=your-domain.com bash deploy.sh
#   or:  bash deploy.sh your-domain.com
set -euo pipefail

# Accept domain from argument, environment variable, or prompt
if [[ -n "${1:-}" ]]; then
  DOMAIN="$1"
elif [[ -n "${DOMAIN:-}" ]]; then
  : # already set via env
else
  read -r -p "Enter your domain (e.g. example.com): " DOMAIN
fi

APP_DIR="/opt/fleet-tracker"

echo "==> [1/6] Installing Docker..."
if ! command -v docker &>/dev/null; then
    curl -fsSL https://get.docker.com | sh
    systemctl enable --now docker
else
    echo "    Docker already installed, skipping."
fi

echo "==> [2/6] Installing Caddy..."
if ! command -v caddy &>/dev/null; then
    apt-get install -y debian-keyring debian-archive-keyring apt-transport-https curl
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
        | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
        | tee /etc/apt/sources.list.d/caddy-stable.list
    apt-get update && apt-get install -y caddy
else
    echo "    Caddy already installed, skipping."
fi

echo "==> [3/6] Copying app files to $APP_DIR..."
mkdir -p "$APP_DIR"
# Copy everything except node_modules and dist (we'll build fresh on the server)
rsync -av --exclude='node_modules' --exclude='dist' \
    "$(dirname "$0")/" "$APP_DIR/"

echo "==> [4/6] Building and starting Docker container..."
cd "$APP_DIR"
docker compose down --remove-orphans || true
docker compose build --no-cache
docker compose up -d

echo "==> [5/6] Installing Caddyfile and restarting Caddy..."
sed "s/your-domain\.com/$DOMAIN/g" "$APP_DIR/Caddyfile" > /etc/caddy/Caddyfile
mkdir -p /var/log/caddy
caddy validate --config /etc/caddy/Caddyfile
systemctl restart caddy
systemctl enable caddy

echo "==> [6/6] Opening firewall ports 80 and 443..."
if command -v ufw &>/dev/null; then
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw allow 443/udp   # HTTP/3
    echo "    UFW rules added."
elif command -v firewall-cmd &>/dev/null; then
    firewall-cmd --permanent --add-service=http
    firewall-cmd --permanent --add-service=https
    firewall-cmd --reload
    echo "    firewalld rules added."
fi

echo ""
echo "✓ Done! Your app should be live at https://$DOMAIN"
echo "  Caddy will auto-obtain and renew the Let's Encrypt certificate."
echo "  Check container status:  docker compose -f $APP_DIR/docker-compose.yml ps"
echo "  Check Caddy status:      systemctl status caddy"
echo "  Caddy logs:              journalctl -u caddy -f"
