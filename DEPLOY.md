# Деплой Liquid v0.9 на VPS

## Предварительные требования

- VPS с AlmaLinux (или CentOS/RHEL)
- Root-доступ по SSH
- Домен `liquid-clean.ru` зарегистрирован в REG.RU

---

## Шаг 1: Настройка DNS в REG.RU

1. Войти в панель REG.RU → Управление доменами → `liquid-clean.ru`
2. DNS-серверы → Управление
3. Добавить A-записи:

| Тип | Имя | Значение |
|-----|-----|----------|
| A | @ | `ВАШ_IP_VPS` |
| A | www | `ВАШ_IP_VPS` |

4. Сохранить. Пропагация: 15-30 минут (до 24ч).

---

## Шаг 2: Подготовка VPS

### Подключиться к VPS:
```bash
ssh root@ВАШ_IP_VPS
```

### Запустить скрипт подготовки:
```bash
# Скопировать deploy.sh на VPS
scp deploy.sh root@ВАШ_IP_VPS:/root/

# Запустить
ssh root@ВАШ_IP_VPS "bash /root/deploy.sh"
```

Или выполнить вручную:

```bash
# Обновление системы
dnf update -y

# Docker
dnf config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker

# Nginx
dnf install -y nginx
systemctl enable --now nginx

# Certbot
dnf install -y epel-release
dnf install -y certbot python3-certbot-nginx

# Файрвол
firewall-cmd --permanent --add-service=http
firewall-cmd --permanent --add-service=https
firewall-cmd --reload
```

---

## Шаг 3: Загрузка проекта

```bash
cd /opt
git clone https://github.com/dragonsk1ll/liquid.git
cd liquid
```

Или через SCP:
```bash
scp -r /local/path/liquid-v0.9 root@ВАШ_IP_VPS:/opt/liquid
```

---

## Шаг 4: Настройка .env файлов

### Backend:
```bash
cd /opt/liquid/backend

# Скопировать шаблон
cp .env.production .env

# Отредактировать (обязательно!)
nano .env
```

**Минимальные правки в `.env`:**
- `JWT_SECRET` — сгенерировать: `openssl rand -base64 48`
- `ADMIN_INITIAL_PASSWORD` — надёжный пароль

### Frontend:
```bash
cd /opt/liquid/frontend

# Скопировать шаблон
cp .env.production .env.local
```

---

## Шаг 5: Получение SSL сертификата

### 5.1. Временный Nginx конфиг:

```bash
cat > /etc/nginx/conf.d/liquid-temp.conf << 'EOF'
server {
    listen 80;
    server_name liquid-clean.ru www.liquid-clean.ru;
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    location / {
        return 200 'SSL setup...';
        add_header Content-Type text/plain;
    }
}
EOF

mkdir -p /var/www/certbot
nginx -t && systemctl reload nginx
```

### 5.2. Получение сертификата:

```bash
certbot certonly --webroot \
  -w /var/www/certbot \
  -d liquid-clean.ru \
  -d www.liquid-clean.ru \
  --email admin@liquid-clean.ru \
  --agree-tos \
  --non-interactive
```

### 5.3. Финальный Nginx конфиг:

```bash
# Удалить временный
rm /etc/nginx/conf.d/liquid-temp.conf

# Скопировать финальный
cp /opt/liquid/nginx/liquid.conf /etc/nginx/conf.d/liquid.conf

# Проверить и применить
nginx -t && systemctl reload nginx
```

---

## Шаг 6: Сборка и запуск

```bash
cd /opt/liquid

# Сборка образов
docker compose build

# Запуск
docker compose up -d

# Проверка
docker compose ps
docker compose logs -f
```

---

## Шаг 7: Автообновление сертификата

```bash
# Проверка
certbot renew --dry-run

# Создать таймер
cat > /etc/systemd/system/certbot-renew.timer << 'EOF'
[Unit]
Description=Certbot renewal

[Timer]
OnCalendar=*-*-* 04:00:00
RandomizedDelaySec=3600
Persistent=true

[Install]
WantedBy=timers.target
EOF

cat > /etc/systemd/system/certbot-renew.service << 'EOF'
[Unit]
Description=Certbot renewal

[Service]
Type=oneshot
ExecStart=/usr/bin/certbot renew --quiet --deploy-hook "systemctl reload nginx"
EOF

systemctl enable --now certbot-renew.timer
```

---

## Шаг 8: Проверка

1. **HTTP → HTTPS:** `http://liquid-clean.ru` → перенаправляет на `https://`
2. **SSL:** Зелёный замок в браузере
3. **Главная:** `https://liquid-clean.ru` загружается
4. **API:** `https://liquid-clean.ru/api/v1/services` возвращает JSON
5. **Админка:** `https://liquid-clean.ru/admin` работает
6. **Swagger:** `https://liquid-clean.ru/docs` (только dev)

---

## Полезные команды

```bash
# Логи
docker compose logs -f backend
docker compose logs -f frontend

# Перезапуск
docker compose restart

# Пересборка
docker compose build --no-cache
docker compose up -d

# Остановка
docker compose down

# Nginx
nginx -t                    # проверка конфига
systemctl reload nginx      # перезагрузка
systemctl status nginx      # статус

# SSL
certbot certificates        # список сертификатов
certbot renew --dry-run     # проверка автообновления
```

---

## Решение проблем

| Проблема | Решение |
|----------|---------|
| 502 Bad Gateway | Проверить `docker compose ps` — контейнеры запущены? |
| CORS ошибки | Проверить `CORS_ORIGIN` в backend/.env |
| SSL не работает | Проверить `certbot certificates`, перезапустить nginx |
| API не отвечает | `docker compose logs backend` — ошибки? |
| Сайт не открывается | Проверить DNS: `dig liquid-clean.ru` |
