#!/usr/bin/env bash
# Builds NextIn on this machine and deploys it to a server over SSH. Run from Git Bash in the repo:
#
#   deploy/deploy.sh ubuntu@<vm-ip> <path-to-ssh-key> [site-address]
#
# site-address defaults to <ip-with-dashes>.sslip.io (free hostname with automatic HTTPS).
# The jar and the React app are built here, so the server only runs ready-made files
# (a 1 GB VM can't compile them). On the first deploy the server generates its own database
# password, JWT secret and admin password; the Gemini key is copied from your local .env.
# Secrets stay in ~/nextin/.env on the server and are never printed.
set -euo pipefail

if [ $# -lt 2 ]; then
  echo "Usage: $0 <user@host> <ssh-key> [site-address]" >&2
  exit 1
fi

TARGET=$1
KEY=$2
HOST=${TARGET#*@}
SITE=${3:-${HOST//./-}.sslip.io}
SSH_OPTS=(-i "$KEY" -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ServerAliveCountMax=10)

cd "$(git rev-parse --show-toplevel)"
BUILD=deploy/build
rm -rf "$BUILD" && mkdir -p "$BUILD"

echo "==> Building backend jar"
./mvnw -q -DskipTests package
cp "$(ls target/NextIn-*.jar | head -1)" "$BUILD/app.jar"

echo "==> Building web app"
(cd frontend && npm ci --silent && npm run build --silent)
cp -r frontend/dist "$BUILD/dist"

echo "==> Packing"
ARCHIVE=$(mktemp)
tar -czf "$ARCHIVE" -C deploy docker-compose.yml docker-compose.shared-proxy.yml Caddyfile Caddyfile.shared \
  app.Dockerfile web.Dockerfile server-setup.sh build

echo "==> Uploading to $TARGET"
scp "${SSH_OPTS[@]}" -q "$ARCHIVE" "$TARGET:/tmp/nextin.tar.gz"
rm -f "$ARCHIVE"

# Hand the Gemini key over through SSH's input, so it never appears in a command line or log.
GEMINI_KEY=$(grep -E '^GEMINI_API_KEY=' .env 2>/dev/null | cut -d= -f2- || true)
printf '%s' "$GEMINI_KEY" | ssh "${SSH_OPTS[@]}" "$TARGET" 'umask 077; cat > /tmp/nextin.gemini'

echo "==> Starting on the server"
ssh "${SSH_OPTS[@]}" "$TARGET" SITE="$SITE" bash -s <<'REMOTE'
set -euo pipefail
APP=~/nextin

# Keep the server's secrets across deploys, replace everything else.
mkdir -p "$APP"
[ -f "$APP/.env" ] && cp "$APP/.env" /tmp/nextin.env
find "$APP" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
tar -xzf /tmp/nextin.tar.gz -C "$APP"
rm /tmp/nextin.tar.gz
[ -f /tmp/nextin.env ] && mv /tmp/nextin.env "$APP/.env"

# Files packed on Windows may have CRLF line endings.
sed -i 's/\r$//' "$APP/server-setup.sh" "$APP/Caddyfile" "$APP/Caddyfile.shared"

bash "$APP/server-setup.sh"

cd "$APP"
GEMINI=$(cat /tmp/nextin.gemini 2>/dev/null || true)
rm -f /tmp/nextin.gemini
if [ ! -f .env ]; then
  echo "==> Generating secrets in $APP/.env"
  umask 077
  cat > .env <<EOF
SITE_ADDRESS=$SITE
DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 48)
ADMIN_EMAIL=admin@nextin.demo
ADMIN_PASSWORD=$(openssl rand -base64 18 | tr -d '/+=')
AI_PROVIDER=$( [ -n "$GEMINI" ] && echo google-genai || echo none )
GEMINI_API_KEY=$GEMINI
APP_DEMO_DATA=true
EOF
  # Server-specific extra settings (e.g. the shared-proxy ones), prepared on the server beforehand.
  if [ -f ~/nextin.env.extra ]; then
    cat ~/nextin.env.extra >> .env
    rm ~/nextin.env.extra
  fi
else
  sed -i "s|^SITE_ADDRESS=.*|SITE_ADDRESS=$SITE|" .env
fi

sudo docker compose up -d --build --remove-orphans
sudo docker image prune -f >/dev/null
sudo docker compose ps
REMOTE

rm -rf "$BUILD"
echo "==> Done. Open: $( [ "$SITE" = ":80" ] && echo "http://$HOST" || echo "https://$SITE" )"
echo "    Admin login: admin@nextin.demo (password: ssh in and run  grep ADMIN_PASSWORD ~/nextin/.env)"
