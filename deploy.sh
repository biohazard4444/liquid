#!/bin/bash
# ─── Liquid v0.9 — Deploy Script for AlmaLinux ──────────────────────────────
# Запускать от root: bash deploy.sh
set -e

DOMAIN="liquid-clean.ru"
EMAIL="admin@liquid-clean.ru"
PROJECT_DIR="/opt/liquid"

echo "========================================="
echo "  Liquid v0.9 — Деплой на VPS"
echo "========================================="

# ─── 1. Обновление системы ──────────────────────────────────────────────────
echo ""
echo "[1/8] Обновление системы..."
dnf update -y

# ─── 2. Установка Docker ───────────────────────────────────────────────────
echo ""
echo "[2/8] Установка Docker..."
if ! command -v docker &> /dev/null; then
    dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
    dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    systemctl enable --now docker
    echo "Docker установлен и запущен"
else
    echo "Docker уже установлен"
fi

docker --version
docker compose version

# ─── 3. Установка Nginx ────────────────────────────────────────────────────
echo ""
echo "[3/8] Установка Nginx..."
if ! command -v nginx &> /dev/null; then
    dnf install -y nginx
    systemctl enable --now nginx
    echo "Nginx установлен и запущен"
else
    echo "Nginx уже установлен"
fi

# ─── 4. Установка Certbot ──────────────────────────────────────────────────
echo ""
echo "[4/8] Установка Certbot..."
if ! command -v certbot &> /dev/null; then
    dnf install -y epel-release
    dnf install -y certbot python3-certbot-nginx
    echo "Certbot установлен"
else
    echo "Certbot уже установлен"
fi

# ─── 5. Открытие портов ────────────────────────────────────────────────────
echo ""
echo "[5/8] Настройка файрвола..."
if command -v firewall-cmd &> /dev/null && systemctl is-active --quiet firewalld; then
    firewall-cmd --permanent --add-service=http
    firewall-cmd --permanent --add-service=https
    firewall-cmd --reload
    echo "Порты 80 и 443 открыты"
else
    echo "Firewalld не активен — пропускаю"
fi

# ─── 6. Клонирование проекта ───────────────────────────────────────────────
echo ""
echo "[6/8] Загрузка проекта..."
if [ ! -d "$PROJECT_DIR" ]; then
    # Клонировать или скопировать проект сюда
    echo "Создаю директорию $PROJECT_DIR"
    mkdir -p "$PROJECT_DIR"
    echo ""
    echo "  !!! ВНИМАНИЕ: Скопируйте проект в $PROJECT_DIR"
    echo "  Или отредактируйте этот скрипт для git clone"
    echo ""
    # git clone https://github.com/biohazard4444/liquid.git "$PROJECT_DIR"
fi

# ─── 7. Настройка Nginx ────────────────────────────────────────────────────
echo ""
echo "[7/8] Настройка Nginx..."

# Временный конфиг для получения сертификата
cat > /etc/nginx/conf.d/liquid-temp.conf << 'NGINX_TEMP'
server {
    listen 80;
    listen [::]:80;
    server_name liquid-clean.ru www.liquid-clean.ru;

    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }

    location / {
        return 200 'Получение SSL-сертификата... Подождите.';
        add_header Content-Type text/plain;
    }
}
NGINX_TEMP

# Удалить дефолтный конфиг если мешает
rm -f /etc/nginx/conf.d/default.conf 2>/dev/null || true

nginx -t && systemctl reload nginx
echo "Временный Nginx конфиг установлен"

# ─── 8. Получение SSL сертификата ──────────────────────────────────────────
echo ""
echo "[8/8] Получение SSL сертификата..."
mkdir -p /var/www/certbot

if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
    certbot certonly --webroot \
        -w /var/www/certbot \
        -d "$DOMAIN" \
        -d "www.$DOMAIN" \
        --email "$EMAIL" \
        --agree-tos \
        --non-interactive
    echo "SSL сертификат получен!"
else
    echo "SSL сертификат уже существует"
fi

echo ""
echo "========================================="
echo "  Базовая настройка завершена!"
echo "========================================="
echo ""
echo "Следующие шаги:"
echo "1. Скопируйте проект в $PROJECT_DIR"
echo "2. Настройте .env файлы (см. инструкцию)"
echo "3. Скопируйте nginx/liquid.conf → /etc/nginx/conf.d/liquid.conf"
echo "4. Запустите: cd $PROJECT_DIR && docker compose up -d"
echo "5. Настройте автообновление сертификата"
echo ""
