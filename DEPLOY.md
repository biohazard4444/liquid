# Деплой Liquid v0.9 на VPS

## Сервер

| Параметр | Значение |
|----------|----------|
| IP | `158.255.4.134` |
| Пользователь | `root` |
| SSH-ключ | `C:\Users\david\.ssh\yc_key` |
| Хостинг | HostKey |
| ОС | Ubuntu |
| Домен | `liquid-clean.ru` |
| Проект | `/opt/liquid/` |

---

## Подключение

```bash
ssh -i C:\Users\david\.ssh\yc_key root@158.255.4.134
```

---

## Обновление на сервере

```bash
ssh -i C:\Users\david\.ssh\yc_key root@158.255.4.134

cd /opt/liquid
git pull origin main

# Backend
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed

# Перезапуск
cd /opt/liquid
bash start-liquid.sh
```

---

## Автоматический деплой

```bash
python deploy_auto.py
```

Скрипт `deploy_auto.py` подключается по SSH к `root@158.255.4.134` и выполняет:
1. git pull
2. npm install + prisma generate/migrate
3. Перезапуск сервисов

---

## Структура на сервере

```
/opt/liquid/
├── frontend/     # Next.js (порт 3000)
├── backend/      # Fastify (порт 4000)
├── shared/       # Общий модуль pricing/slots
├── nginx-liquid.conf
├── start-liquid.sh
├── deploy-final.sh
└── setup-server.sh
```

## Как запущены сервисы

- **Nginx** — systemd (`/etc/nginx/`)
- **Frontend** — `next-server` (порт 3000)
- **Backend** — `node --import tsx src/server.ts` (порт 4000)
- **Docker НЕ используется** — всё запущено напрямую

---

## Проверка

```bash
# Health check
curl -s http://localhost:4000/api/v1/health

# Nginx
nginx -t

# Процессы
ps aux | grep -E "node|next|nginx"
```

---

## Полезные команды

```bash
# Логи backend
journalctl -u liquid-backend -f

# Перезапуск
cd /opt/liquid && bash start-liquid.sh

# Просмотр .env
cat /opt/liquid/backend/.env

# Редактирование .env
nano /opt/liquid/backend/.env
```

---

## Решение проблем

| Проблема | Решение |
|----------|---------|
| Backend не отвечает | `cd /opt/liquid/backend && node --import tsx src/server.ts &` |
| Frontend не отвечает | `cd /opt/liquid/frontend && npx next start &` |
| Nginx 502 | Проверить `ps aux | grep node` |
| SSL не работает | `certbot renew --dry-run` |
