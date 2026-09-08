#!/bin/bash
# ─── Liquid v0.9 — Deploy Script ─────────────────────────────────────────────
set -e

# ─── Configuration ────────────────────────────────────────────────────────────
DOMAIN="liquid-clean.ru"

echo "========================================="
echo "  Liquid v0.9 — Установка и деплой"
echo "========================================="

# ─── 1. Обновление системы ──────────────────────────────────────────────────
echo ""
echo "[1/8] Обновление системы..."
sudo apt update -y && sudo apt upgrade -y

# ─── 2. Установка Docker ───────────────────────────────────────────────────
echo ""
echo "[2/8] Установка Docker..."
if ! command -v docker &> /dev/null; then
    sudo apt install -y docker.io docker-compose-plugin
    sudo systemctl enable --now docker
    echo "Docker установлен"
else
    echo "Docker уже установлен"
fi
docker --version
docker compose version

# ─── 3. Установка Nginx ────────────────────────────────────────────────────
echo ""
echo "[3/8] Установка Nginx..."
if ! command -v nginx &> /dev/null; then
    sudo apt install -y nginx
    sudo systemctl enable --now nginx
    echo "Nginx установлен"
else
    echo "Nginx уже установлен"
fi

# ─── 4. Установка Certbot ──────────────────────────────────────────────────
echo ""
echo "[4/8] Установка Certbot..."
if ! command -v certbot &> /dev/null; then
    sudo apt install -y certbot python3-certbot-nginx
    echo "Certbot установлен"
else
    echo "Certbot уже установлен"
fi

# ─── 5. Установка Git ──────────────────────────────────────────────────────
echo ""
echo "[5/8] Установка Git..."
if ! command -v git &> /dev/null; then
    sudo apt install -y git
    echo "Git установлен"
else
    echo "Git уже установлен"
fi

# ─── 6. Открытие портов ────────────────────────────────────────────────────
echo ""
echo "[6/8] Настройка файрвола..."
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

# ─── 7. Клонирование проекта ───────────────────────────────────────────────
echo ""
echo "[7/8] Загрузка проекта..."
cd /opt
if [ ! -d "liquid" ]; then
    sudo git clone https://github.com/biohazard4444/liquid.git
    sudo chown -R liquid:liquid /opt/liquid
else
    cd liquid && sudo git pull
fi

# ─── 8. Настройка .env файлов ──────────────────────────────────────────────
echo ""
echo "[8/8] Настройка окружения..."

# Backend .env
JWT_SECRET=$(openssl rand -base64 48)
ADMIN_PASSWORD=$(openssl rand -base64 24)
cat > /opt/liquid/backend/.env << EOF
NODE_ENV=production
HOST=0.0.0.0
PORT=4000
DATABASE_URL="file:./dev.db"
JWT_SECRET=$JWT_SECRET
CORS_ORIGIN=https://${DOMAIN},https://www.${DOMAIN}
ADMIN_INITIAL_EMAIL=admin@${DOMAIN}
ADMIN_INITIAL_PASSWORD=${ADMIN_PASSWORD}
ADMIN_INITIAL_NAME=Liquid Admin
SLOT_TIMEZONE=Europe/Moscow
EOF

# Frontend .env
cat > /opt/liquid/frontend/.env << 'EOF'
NEXT_PUBLIC_API_URL=/api/v1
NEXT_PUBLIC_USE_MOCKS=false
NEXT_PUBLIC_PHONE_RAW=+79494143275
NEXT_PUBLIC_PHONE_DISPLAY=+7 (949) 414-32-75
NEXT_PUBLIC_PHONE_2_RAW=+79491112233
NEXT_PUBLIC_PHONE_2_DISPLAY=+7 949 111 22 33
NEXT_PUBLIC_EMAIL=liquid.don@mail.ru
NEXT_PUBLIC_SUPPORT_BOT_URL=https://t.me/liquid_support_bot
NEXT_PUBLIC_CHANNEL_URL=https://t.me/liquid_service
NEXT_PUBLIC_YM_ID=0
EOF

echo ""
echo "========================================="
echo "  Установка завершена!"
echo "========================================="
echo ""
echo "Следующие шаги:"
echo "1. Настройте DNS: A-записи ${DOMAIN} → $(curl -s ifconfig.me 2>/dev/null || echo '<your-server-ip>')"
echo "2. Получите SSL: sudo certbot --nginx -d ${DOMAIN} -d www.${DOMAIN}"
echo "3. Соберите и запустите: cd /opt/liquid && docker compose build && docker compose up -d"
echo ""
echo "Данные для входа:"
echo "  Email: admin@${DOMAIN}"
echo "  Пароль: ${ADMIN_PASSWORD}"
echo ""
