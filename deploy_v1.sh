#!/bin/bash
set -e

echo "========================================="
echo "  LIQUID v1.0 — Деплой"
echo "========================================="

cd /opt/liquid

echo ""
echo "[1/5] Pull latest code..."
git pull origin main

echo ""
echo "[2/5] Install web-push dependency..."
cd backend
npm install web-push
npx prisma generate
npx prisma migrate deploy

echo ""
echo "[3/5] Generate VAPID keys..."
VAPID_OUTPUT=$(npx web-push generate-vapid-keys 2>&1)
echo "$VAPID_OUTPUT"

# Extract keys from output
VAPID_PUBLIC=$(echo "$VAPID_OUTPUT" | grep "Public Key:" | sed 's/Public Key: //')
VAPID_PRIVATE=$(echo "$VAPID_OUTPUT" | grep "Private Key:" | sed 's/Private Key: //')

echo "Public: $VAPID_PUBLIC"
echo "Private: $VAPID_PRIVATE"

# Update backend .env with VAPID keys
if grep -q "VAPID_PUBLIC_KEY" .env; then
    sed -i "s|^VAPID_PUBLIC_KEY=.*|VAPID_PUBLIC_KEY=$VAPID_PUBLIC|" .env
    sed -i "s|^VAPID_PRIVATE_KEY=.*|VAPID_PRIVATE_KEY=$VAPID_PRIVATE|" .env
else
    echo "VAPID_PUBLIC_KEY=$VAPID_PUBLIC" >> .env
    echo "VAPID_PRIVATE_KEY=$VAPID_PRIVATE" >> .env
    echo "VAPID_SUBJECT=mailto:liquid.don@mail.ru" >> .env
fi

# Run seed to update admin password
npx tsx prisma/seed.ts || true

cd /opt/liquid

echo ""
echo "[4/5] Docker build..."
docker compose build --no-cache

echo ""
echo "[5/5] Docker up..."
docker compose up -d

echo ""
echo "========================================="
echo "  Деплой завершён!"
echo "========================================="
echo ""
docker compose ps
