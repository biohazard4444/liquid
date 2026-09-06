========================================
 LIQUID v1.0 — Changelog
 Дата: 7 сентября 2026
========================================

## Что нового в v1.0 по сравнению с v0.9

Это первый стабильный релиз. По сравнению с v0.9 добавлены две крупные
фичи (Push-уведомления и полноценный SEO) + десятки улучшений кодовой базы.

---

## 1. Push-уведомления (Web Push API)

Полностью новая система push-уведомлений без Firebase/OneSignal — чистый
Web Push на VAPID-ключах.

### Backend
- Новая модель `PushSubscription` в Prisma (endpoint, p256dh, auth, userId)
- Новый модуль `backend/src/modules/push/` — routes, controller, schema
- Сервис отправки `backend/src/lib/push.ts` — sendPushToUser, sendPushToRole
- Библиотека `web-push` для серверной отправки
- VAPID-ключи в .env (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT)

### Frontend
- `public/manifest.json` — PWA-манифест для установки как приложение
- `public/sw.js` — Service Worker (push-события, notificationclick)
- PWA-иконки (192, 512, maskable) в `public/icons/`
- Хук `usePushNotifications` — подписка/отписка с проверкой поддержки
- API-клиент `lib/api/push.ts` — subscribe, unsubscribe, getVapidKey
- Компонент `NotificationSettings` — UI настроек уведомлений
- Service Worker регистрация при загрузке (ClientShell)

### Интеграция в бизнес-события
| Событие | Кому | URL |
|---------|------|-----|
| Новая заявка с сайта | ADMIN + MANAGER | /admin |
| Смена статуса заказа | Привязанный WORKER | /worker |
| Назначение на заказ | WORKER | /worker |
| Работник начал/завершил уборку | ADMIN + MANAGER | /admin |
| Новая оценка заказа | ADMIN + MANAGER | /admin |

- Все push-вызовы fire-and-forget (.catch()) — не блокируют основной ответ
- Автоочистка недействительных подписок (410 Gone / 404)
- Поддержка нескольких устройств на одного пользователя

### Админ-панель
- Новая вкладка «Уведомления» в сайдбаре (ADMIN + MANAGER)
- Статус подписки, включение/выключение, инструкции при блокировке

### Nginx
- Блок `/sw.js` с `Cache-Control: no-cache` и `Service-Worker-Allowed: /`

---

## 2. SEO-оптимизация

### Canonical URL
- Добавлен на все 9 публичных страниц (主页, /services, /services/[slug],
  /about, /contact, /checkout, /privacy, /consent)
- /order/[id] — `robots: noindex, nofollow`

### Sitemap
- Добавлены динамические страницы услуг (/services/standard-cleaning и т.д.)
- `lastModified` заменён на статичное BUILD_DATE вместо `new Date()`

### Заголовки (h1/h2/h3)
- Исправлено два `<h1>` на главной — объединены в один
- "Наши услуги" в Hero-секции: `<p>` → `<h2>` для правильной иерархии

### Open Graph / Twitter
- Добавлены `twitter:title` и `twitter:description` в layout metadata
- Добавлен `alternates: { canonical }` на все страницы

### Structured Data (schema.org)
- Добавлен `sameAs` в LocalBusiness schema (Telegram канал, поддержка)

### Безопасность (headers)
- HSTS: `Strict-Transport-Security: max-age=63072000`
- `poweredByHeader: false` — скрыт `X-Powered-By: Next.js`

### Изображения
- Hero-картинки получили осмысленный `alt` вместо пустого

---

## 3. Безопасность

### Пароли
- Сменён пароль администратора (старый утёк)
- Добавлены VAPID-ключи в .env (не коммитятся в git)
- Обновлены .env.example и .env.production.example

### Headers (next.config.ts)
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- Referrer-Policy: strict-origin-when-cross-origin
- Permissions-Policy: camera=(), microphone=(), geolocation=()
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security: max-age=63072000

---

## 4. PWA-основа

- `manifest.json` — name, short_name, display: standalone, theme_color
- Service Worker — push + notificationclick + skipWaiting + clients.claim()
- PWA-иконки (192x192, 512x512, maskable)
- Apple-touch-icon и apple-mobile-web-app-capable meta-теги
- theme-color meta-тег (#4DA8E8)

---

## 5. Исправления и улучшения

### Backend
- Обновлён `web-push` (^10.3.0) + `@types/web-push`
- Prisma migration: `add_push_subscriptions`
- Push-маршруты зарегистрированы в `routes/index.ts`

### Frontend
- Service Worker регистрация в `ClientShell.tsx`
- Динамический импорт `NotificationSettings` в админ-панели
- Добавлен `Bell` иконка в навигацию админки

### Инфраструктура
- nginx.conf: добавлен блок для `/sw.js` с no-cache
- docker-compose.yml: без изменений (VAPID передаётся через .env)

---

## Сравнение v0.9 vs v1.0

| Категория | v0.9 | v1.0 |
|-----------|------|------|
| Push-уведомления | Нет | Web Push (VAPID) |
| PWA | Нет | manifest + SW + иконки |
| Canonical URL | Нет | Все страницы |
| Sitemap | 7 страниц | 10 страниц (+услуги) |
| h1 теги | 2 на главной | 1 на главной |
| Twitter Cards | partial | полные |
| HSTS | Нет | max-age=63072000 |
| poweredByHeader | true (по умолч.) | false |
| Schema.org sameAs | Нет | Telegram |
| Admin password | ChangeMe123! | сгенерирован |
| web-push | Нет | ^10.3.0 |
| Prisma таблиц | 14 | 15 (+PushSubscription) |

---

## Установка

```bash
# 1. Установить зависимости
cd backend && npm install

# 2. Сгенерировать VAPID-ключи
npx web-push generate-vapid-keys

# 3. Добавить ключи в .env
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:admin@liquid-clean.ru

# 4. Запустить миграцию
npx prisma migrate deploy

# 5. Запустить seed (обновит пароль админа)
npx tsx prisma/seed.ts

# 6. Запустить dev
cd backend && npm run dev
cd frontend && npm run dev
```

## Данные для входа (v1.0)

| | |
|---|---|
| Email | liquid.don@mail.ru |
| Пароль | OxHtacYjUYf6lXumbSb3yBuA |

---

## Файлы

### Новые файлы (v1.0)
```
backend/src/lib/push.ts
backend/src/modules/push/push.routes.ts
backend/src/modules/push/push.controller.ts
backend/src/modules/push/push.schema.ts
backend/prisma/migrations/20260906214233_add_push_subscriptions/
frontend/public/manifest.json
frontend/public/sw.js
frontend/public/icons/icon-192.png
frontend/public/icons/icon-512.png
frontend/public/icons/icon-512-maskable.png
frontend/src/lib/sw-register.ts
frontend/src/lib/api/push.ts
frontend/src/lib/hooks/usePushNotifications.ts
frontend/src/components/admin/NotificationSettings.tsx
```

### Изменённые файлы (ключевые)
```
backend/package.json — version 1.0.0, +web-push
backend/prisma/schema.prisma — +PushSubscription model
backend/src/config/env.ts — +VAPID_* env vars
backend/src/routes/index.ts — +push routes
backend/src/modules/orders/orders.controller.ts — +push events
backend/src/modules/admin/orders/orders.controller.ts — +push events
backend/src/modules/worker/worker.controller.ts — +push events
frontend/package.json — version 1.0.0
frontend/next.config.ts — +HSTS, +poweredByHeader:false
frontend/src/app/layout.tsx — +twitter cards, +PWA meta
frontend/src/app/sitemap.ts — +dynamic services, fixed lastModified
frontend/src/app/page.tsx — +canonical
frontend/src/app/admin/AdminClient.tsx — +notifications tab
frontend/src/components/sections/Hero.tsx — fixed dual h1, +alt
frontend/src/components/sections/Services.tsx — h2 fix
frontend/src/components/analytics/LocalBusinessSchema.tsx — +sameAs
frontend/src/components/layout/ClientShell.tsx — +SW registration
nginx/nginx.conf — +sw.js block
```
