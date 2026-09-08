#!/bin/bash
set -e

echo "========================================="
echo "  LIQUID — Full Deploy"
echo "========================================="

# 1. System deps
echo ""
echo "[1/8] Installing system dependencies..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get upgrade -y -qq
apt-get install -y -qq nginx certbot python3-certbot-nginx curl

# 2. Node.js 22
echo ""
echo "[2/8] Installing Node.js 22..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
    apt-get install -y -qq nodejs
fi
node --version
npm --version

# 3. PM2
echo ""
echo "[3/8] Installing PM2..."
npm install -g pm2

# 4. Clone project
echo ""
echo "[4/8] Cloning project..."
cd /opt
if [ -d "liquid" ]; then
    cd liquid
    git pull origin main
else
    git clone https://github.com/biohazard4444/liquid.git
    cd liquid
fi
echo "Git log:"
git log --oneline -1

# 5. Backend
echo ""
echo "[5/8] Setting up backend..."
cd /opt/liquid/backend
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed || true

# 6. Frontend
echo ""
echo "[6/8] Building frontend..."
cd /opt/liquid/frontend
npm install
npm run build

# 7. Nginx (HTTP first for certbot)
echo ""
echo "[7/8] Configuring nginx..."
cat > /etc/nginx/conf.d/liquid.conf << 'NGINXCONF'
server {
    listen 80;
    listen [::]:80;
    server_name liquid-clean.ru www.liquid-clean.ru;
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_buffering off;
    }
    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
NGINXCONF
rm -f /etc/nginx/conf.d/default
nginx -t && systemctl restart nginx

# 8. SSL
echo ""
echo "[8/8] Setting up SSL..."
certbot --nginx -d liquid-clean.ru -d www.liquid-clean.ru --non-interactive --agree-tos --email liquid.don@mail.ru --redirect || true

# 9. Start services with PM2
echo ""
echo "Starting services..."
cd /opt/liquid/backend
pm2 delete liquid-backend 2>/dev/null || true
pm2 start "node --import tsx src/server.ts" --name liquid-backend

cd /opt/liquid/frontend
pm2 delete liquid-frontend 2>/dev/null || true
pm2 start "npx next start" --name liquid-frontend

pm2 save
pm2 startup

echo ""
echo "========================================="
echo "  DEPLOY COMPLETE!"
echo "========================================="
pm2 list
echo ""
echo "Backend health:"
curl -s http://localhost:4000/api/v1/health || echo "not ready"
echo ""
echo "Frontend:"
curl -s -o /dev/null -w "HTTP %{http_code}" http://localhost:3000
echo ""
echo "Nginx HTTPS:"
curl -sk -o /dev/null -w "HTTPS %{http_code}" https://localhost -H "Host: liquid-clean.ru"
echo ""
