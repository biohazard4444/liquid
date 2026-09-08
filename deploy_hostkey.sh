#!/bin/bash
# ============================================
# LIQUID v1.0 — Деплой-скрипт для HostKey
# Вставь в веб-консоль HostKey — всё обновится
# ============================================

set -e

APP_DIR="/opt/liquid"
DOMAIN="liquid-clean.ru"
ADMIN_EMAIL="liquid.don@mail.ru"
ADMIN_PASS=$(openssl rand -base64 24)

echo "========================================="
echo "  LIQUID v1.0 — Деплой"
echo "========================================="

# --- Шаг 1: Обновление системы ---
echo ""
echo "[1/6] Обновление системы..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get upgrade -y -qq

# --- Шаг 2: Установка Docker (если нет) ---
echo ""
echo "[2/6] Проверка Docker..."
if ! command -v docker &> /dev/null; then
    echo "Установка Docker..."
    curl -fsSL https://get.docker.com | sh
    systemctl enable --now docker
fi
docker --version
docker compose version

# --- Шаг 3: Клонирование / обновление проекта ---
echo ""
echo "[3/6] Загрузка кода..."
mkdir -p $APP_DIR
cd $APP_DIR

if [ -d ".git" ]; then
    git pull origin main
else
    git clone https://github.com/biohazard4444/liquid.git .
fi

# --- Шаг 4: Установка зависимостей + Prisma ---
echo ""
echo "[4/6] Установка зависимостей..."
cd $APP_DIR/backend
npm install web-push
npx prisma generate

# Создание .env если нет
if [ ! -f ".env" ]; then
    JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
    VAPID_OUTPUT=$(npx web-push generate-vapid-keys 2>&1)
    VAPID_PUBLIC=$(echo "$VAPID_OUTPUT" | grep "Public Key:" | sed 's/Public Key: //')
    VAPID_PRIVATE=$(echo "$VAPID_OUTPUT" | grep "Private Key:" | sed 's/Private Key: //')

    cat > .env << ENVEOF
NODE_ENV=production
HOST=0.0.0.0
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET=${JWT_SECRET}
CORS_ORIGIN=https://${DOMAIN},https://www.${DOMAIN}
ADMIN_INITIAL_EMAIL=${ADMIN_EMAIL}
ADMIN_INITIAL_PASSWORD=${ADMIN_PASS}
ADMIN_INITIAL_NAME=Liquid Admin
SLOT_TIMEZONE=Europe/Moscow
VAPID_PUBLIC_KEY=${VAPID_PUBLIC}
VAPID_PRIVATE_KEY=${VAPID_PRIVATE}
VAPID_SUBJECT=mailto:${ADMIN_EMAIL}
ENVEOF
    echo ".env создан"
else
    echo ".env уже существует"
fi

# Prisma миграция
npx prisma migrate deploy || true

# Seed
npx tsx prisma/seed.ts || true

# --- Шаг 5: Docker сборка ---
echo ""
echo "[5/6] Сборка Docker образов..."
cd $APP_DIR
docker compose build --no-cache

# --- Шаг 6: Запуск ---
echo ""
echo "[6/6] Запуск контейнеров..."
docker compose up -d

echo ""
echo "========================================="
echo "  ДЕПЛОЙ ЗАВЕРШЁН!"
echo "========================================="
echo ""
docker compose ps
echo ""
echo "  Далее:"
echo "  1. DNS: A-запись ${DOMAIN} → $(curl -s ifconfig.me)"
echo "  2. SSL: certbot --nginx -d ${DOMAIN} -d www.${DOMAIN} --non-interactive --agree-tos --email ${ADMIN_EMAIL} --redirect"
echo ""
echo "  Логин: ${ADMIN_EMAIL}"
echo "  Пароль: ${ADMIN_PASS}"
echo "========================================="
