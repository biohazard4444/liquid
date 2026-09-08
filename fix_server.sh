#!/bin/bash
set -e

echo "========================================="
echo "  LIQUID — Пошаговое исправление"
echo "========================================="

# 1. Создать конфиг nginx
echo ""
echo "[1/4] Создаю конфиг nginx..."
cat > /etc/nginx/conf.d/liquid.conf << 'NGINX'
upstream frontend {
    server 127.0.0.1:3000;
}
upstream backend {
    server 127.0.0.1:4000;
}
server {
    listen 80;
    listen [::]:80;
    server_name liquid-clean.ru www.liquid-clean.ru;
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    location / {
        return 301 https://$host$request_uri;
    }
}
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name liquid-clean.ru www.liquid-clean.ru;
    ssl_certificate /etc/letsencrypt/live/liquid-clean.ru/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/liquid-clean.ru/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript image/svg+xml;
    gzip_min_length 256;
    location /api/ {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    location /_next/static/ {
        proxy_pass http://frontend;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
    location = /sw.js {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Service-Worker-Allowed "/";
    }
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_buffering off;
    }
}
NGINX
echo "OK"

# 2. Удалить дефолт и проверить конфиг
echo ""
echo "[2/4] Проверяю конфиг nginx..."
rm -f /etc/nginx/conf.d/default
nginx -t
echo "OK"

# 3. Перезапустить nginx
echo ""
echo "[3/4] Перезапускаю nginx..."
systemctl restart nginx
echo "OK"

# 4. Проверить что всё работает
echo ""
echo "[4/4] Проверяю..."
echo "--- HTTP (должен вернуть 301 redirect) ---"
curl -s -o /dev/null -w "HTTP status: %{http_code}\n" http://localhost/
echo "--- HTTPS (должен вернуть 200) ---"
curl -sk -o /dev/null -w "HTTPS status: %{http_code}\n" https://localhost/ -H "Host: liquid-clean.ru"
echo "--- Backend API ---"
curl -s http://localhost:4000/api/v1/services | head -c 200 || echo "Backend не отвечает"
echo ""
echo "--- Frontend ---"
curl -s http://localhost:3000/ | head -c 200 || echo "Frontend не отвечает"
echo ""
echo "========================================="
echo "  Готово!"
echo "========================================="
