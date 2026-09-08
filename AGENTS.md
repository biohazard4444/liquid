# AGENTS.md — Контекст проекта Liquid v0.9

> **Читай этот файл при старте сессии.** Содержит контекст проекта, структуру, правила доступа и разметку блоков.

**Версия:** 0.9.1 (6 августа 2026)
**Статус:** Базовый функционал готов. Предзапускной аудит пройден. Ожидает интеграции с ЮKassa.

---

## 1. Что это

Liquid — клининг-сервис (уборка квартир, домов, офисов). Публичный сайт + админ-панель.

**Репо:** https://github.com/biohazard4444/liquid
**Автор:** biohazard4444 + друг

---

## 2. Стек

- **Frontend:** Next.js 15, React 19, Tailwind CSS 3, Framer Motion, Lucide icons
- **Backend:** Fastify, Prisma ORM, SQLite (dev), JWT auth, Zod, Swagger
- **Деплой:** Docker Compose

---

## 3. Структура проекта

```
liquid-v0.9/
├── frontend/          # Next.js 15 — публичный сайт + админ-панель
│   └── src/
│       ├── app/       # Страницы (App Router)
│       │   ├── page.tsx            # Главная (/)
│       │   ├── layout.tsx          # Root layout
│       │   ├── not-found.tsx       # 404
│       │   ├── about/page.tsx      # О компании (/about)
│       │   ├── admin/page.tsx      # Админ-панель SPA (/admin)
│       │   ├── checkout/page.tsx   # Калькулятор + оформление (/checkout)
│       │   ├── consent/page.tsx    # Согласие на обработку (/consent)
│       │   ├── contact/page.tsx    # Контакты (/contact)
│       │   ├── login/page.tsx      # Логин (/login)
│       │   ├── order/[id]/page.tsx # Статус заказа (/order/:id)
│       │   ├── privacy/page.tsx    # Политика конфиденциальности (/privacy)
│       │   ├── services/page.tsx   # Список услуг (/services)
│       │   ├── services/[slug]/page.tsx # Детальная страница услуги
│       │   └── worker/page.tsx     # Панель работника (/worker)
│       ├── components/
│       │   ├── sections/    # Клиентские секции главной страницы (4 файла)
│       │   ├── admin/       # Админ-компоненты (10 файлов)
│       │   ├── layout/      # Header, Footer, ClientShell, Providers (6 файлов)
│       │   ├── ui/          # UI-утилиты (7 файлов)
│       │   ├── worker/      # Компоненты работника (2 файла)
│       │   └── analytics/   # Яндекс.Метрика (1 файл)
│       ├── constants/  # Данные услуг, калькулятор, цвета, контакты, UI (5 файлов)
│       └── lib/
│           ├── admin/       # ТОЛЬКО админка (auth.ts)
│           ├── api/         # ОБЩИЙ (client.ts, services.ts)
│           ├── hooks/       # Хуки (useAuthCheck, useScrollLock, use-asset-loading)
│           ├── types/       # ОБЩИЕ типы (order.ts, service.ts, user.ts)
│           ├── utils.ts     # ОБЩИЕ функции (formatDate, statusConfig)
│           └── calculator-utils.ts # Логика калькулятора
├── backend/           # Fastify + Prisma + SQLite
│   └── src/
│       ├── modules/
│       │   ├── auth/           # Авторизация (5 файлов)
│       │   ├── orders/         # Публичные заказы (4 файла)
│       │   ├── services/       # Услуги (3 файла)
│       │   ├── slots/          # Слоты (2 файла)
│       │   ├── worker/         # Модуль работника (2 файла)
│       │   ├── config/         # Конфигурация (routes + slots config)
│       │   └── admin/
│       │       ├── analytics/  # Аналитика (3 файла)
│       │       ├── audit/      # Аудит-лог (2 файла)
│       │       ├── cold-calls/ # Холодные звонки (4 файла)
│       │       ├── expenses/   # Расходы (4 файла)
│       │       ├── orders/     # Админ-заказы (3 файла)
│       │       ├── promocodes/ # Промокоды (4 файла)
│       │       ├── services/   # Админ-услуги (3 файла)
│       │       ├── users/      # Пользователи (3 файла)
│       │       └── workers/    # Работники (3 файла)
│       ├── routes/    # Регистрация роутов (index.ts, health.ts)
│       ├── services/  # ПУСТО (Telegram-боты удалены)
│       ├── lib/
│       │       ├── serializers.ts  # ОБЩИЕ сериализаторы
│       │       ├── audit.ts        # Логирование
│       │       ├── prisma.ts       # PrismaClient
│       │       ├── pricing.ts      # Логика ценообразования
│       │       ├── slots.ts        # Логика слотов
│       │       ├── utils.ts        # Утилиты (generateDisplayId)
│       │       └── pricing.ts      # shared/pricing импорт
│       ├── config/
│       │       ├── env.ts          # Переменные окружения
│       │       ├── crypto.ts       # SALT_ROUNDS
│       │       └── slots.ts        # Конфигурация слотов
│       ├── plugins/         # Fastify-плагины (prisma, authenticate, cookie)
│       └── test/helpers.ts  # Тестовые хелперы
├── shared/
│       └── pricing.ts   # Общий модуль цен (frontend + backend)
├── backend/prisma/schema.prisma  # Схема БД (10 моделей)
├── docs/              # Документация (архитектура, дизайн, аудит)
└── AGENTS.md          # Этот файл
```

---

## 4. BLOCK-ID — разметка файлов

Каждый логический блок UI помечен комментарием `// BLOCK-XX:` или `{/* BLOCK-XX: */}`.

### Клиентский сайт (BLOCK-01 — BLOCK-17)

| ID | Файл | Описание |
|----|------|----------|
| 01 | `components/sections/Hero.tsx` | Hero секция (заголовок + CTA + фон) |
| 02 | `components/sections/HowItWorks.tsx` | "Как мы работаем" (4 шага) |
| 04 | `components/sections/Services.tsx` | Наши услуги — карточки с ценами |
| 06 | `components/sections/ContactCTA.tsx` | CTA "Готовы заказать?" |
| 07 | `app/checkout/page.tsx` | Калькулятор — площадь + тип уборки |
| 08 | `app/checkout/page.tsx` | Доп. услуги — сетка карточек |
| 09 | `app/checkout/page.tsx` | Итого — цена |
| 10 | `app/checkout/page.tsx` | Форма "Ваши данные" |
| 11 | `app/checkout/page.tsx` | Служба заботы (checkout) |
| 12 | `app/services/page.tsx` | Hero страницы услуг |
| 13 | `app/services/page.tsx` | Основные услуги — 3 карточки |
| 14 | `app/services/page.tsx` | Доп. услуги — сетка карточек |
| 15 | `app/services/page.tsx` | CTA "Готовы заказать?" |
| 16 | `app/services/[slug]/page.tsx` | Детальная страница услуги |
| 17 | `app/contact/page.tsx` | Страница контактов |

### Страницы (BLOCK-19 — BLOCK-25)

| ID | Файл | Описание |
|----|------|----------|
| 19 | `app/about/page.tsx` | Hero "О компании" |
| 20 | `app/about/page.tsx` | Как мы работаем — 4 шага |
| 21 | `app/about/page.tsx` | Почему выбирают Liquid — 3 преимущества |
| 22 | `app/about/page.tsx` | CTA "Готовы попробовать?" |
| 23 | `app/order/[id]/page.tsx` | Статус заявки — заголовок + прогресс-бар |
| 24 | `app/order/[id]/page.tsx` | Информация + Детали заказа |
| 25 | `app/order/[id]/page.tsx` | Служба заботы (order) |

### Новые клиентские страницы (BLOCK-36 — BLOCK-40)

| ID | Файл | Описание |
|----|------|----------|
| 36 | `app/privacy/page.tsx` | Политика конфиденциальности |
| 37 | `app/consent/page.tsx` | Согласие на обработку данных |
| 38 | `app/worker/page.tsx` | Панель работника (вход + навигация) |
| 39 | `components/worker/WorkerOrders.tsx` | Заказы работника |
| 40 | `components/worker/WorkerStats.tsx` | Статистика работника |

### Админ-панель (BLOCK-26 — BLOCK-35)

| ID | Файл | Описание |
|----|------|----------|
| 26 | `components/admin/AdminLogin.tsx` | Форма логина (email + password + JWT) |
| 27 | `components/admin/OrdersBoard.tsx` | Доска заказов (Kanban: новые/в работе/завершённые) |
| 28 | `components/admin/CustomersBase.tsx` | База клиентов (поиск, фильтр, экспорт в Excel) |
| 31 | `app/admin/page.tsx` | Сайдбар + SPA-роутинг (Заказы/Аналитика/Работники/Аудит) |
| 34 | `components/admin/AnalyticsDashboard.tsx` | Дашборд аналитики (карточки + графики ECharts) |

### Админ-компоненты (BLOCK-41 — BLOCK-48)

| ID | Файл | Описание |
|----|------|----------|
| 41 | `components/admin/AddOrderForm.tsx` | Форма создания заказа из админки |
| 42 | `components/admin/ProcessOrderModal.tsx` | Модалка обработки заказа (подтверждение/отмена) |
| 43 | `components/admin/OrderDetailPanel.tsx` | Панель деталей заказа (редактирование, работники) |
| 44 | `components/admin/ConfirmDialog.tsx` | Универсальный диалог подтверждения |
| 45 | `components/admin/WorkersManager.tsx` | Управление работниками (CRUD) |
| 46 | `components/admin/AuditLogPage.tsx` | Журнал аудита (история изменений) |
| 47 | `components/admin/FinanceDashboard.tsx` | Панель финансов (расходы, сводка) |
| 48 | `components/admin/PromoCodeManager.tsx` | Управление промокодами (CRUD) |

### Отсутствуют (удалены / заменены)

| ID | Описание | Примечание |
|----|----------|------------|
| 03 | Преимущества / Почему Liquid | Секция удалена или слилась с HowItWorks |
| 05 | Калькулятор на главной | Перенесён в checkout (BLOCK-07) |
| 18 | Доп. секция about | Слилась с BLOCK-19–22 |
| 29 | ~~OrdersLedger.tsx~~ | Удалён — функционал в OrdersBoard (BLOCK-27) |
| 30 | ~~WorkingTable.tsx~~ | Удалён — функционал в OrdersBoard (BLOCK-27) |
| 32 | ~~app/admin/analytics/page.tsx~~ | Удалён — аналитика встроена в AnalyticsDashboard (BLOCK-34) |
| 33 | ~~app/admin/analytics/page.tsx~~ | Удалён — графики встроены в AnalyticsDashboard (BLOCK-34) |
| 35 | ~~ColdCallsTable.tsx~~ | Удалён — холодные звонки не используются

---

## 5. Правила доступа

### ⚠️ Клиентский сайт — НЕ ТРОГАТЬ без явного разрешения

Все файлы **кроме** `app/admin/` и `components/admin/` считаются клиентским сайтом. Редактирование только с явного разрешения пользователя.

### ✅ Админ-панель — можно редактировать

Все файлы внутри:
- `frontend/src/app/admin/` — страницы админки
- `frontend/src/components/admin/` — компоненты админки
- `frontend/src/lib/admin/` — API и типы админки (только auth.ts)

### 🔒 liquid-site/ — удалён (больше не существует)

---

## 6. SHARED-файлы

Файлы, которые используются и клиентским сайтом, и админкой, помечены комментарием вверху:

```typescript
// SHARED: используется и клиентским сайтом (app/checkout), и админкой (app/admin) — менять с осторожностью
```

Текущие SHARED-файлы:
- `constants/services.ts` — данные услуг
- `constants/calculator-data.tsx` — данные калькулятора
- `constants/colors.ts` — цвета (accent, статусы, графики)
- `constants/contacts.ts` — контакты, formatPhone, telegramUrl
- `lib/api/client.ts` — API-клиент
- `lib/api/services.ts` — сервисные функции (getOrders, updateOrderStatus)
- `lib/types/order.ts` — типы заказов
- `lib/types/service.ts` — типы услуг
- `lib/types/user.ts` — типы пользователя (User, UserRole)

**Правило:** Файлы с пометкой SHARED — общие, менять только добавлением, без изменения существующих сигнатур.

---

## 7. API эндпоинты

### Публичные
- `GET /api/v1/services` — список услуг
- `POST /api/v1/orders` — создание заказа

### Админ (JWT required)
- `POST /api/v1/auth/login` → `{ accessToken }`
- `GET /api/v1/admin/orders` — список заказов
- `PATCH /api/v1/admin/orders/:id/status` — смена статуса
- `GET /api/v1/admin/cold-calls` — холодные звонки
- `GET /api/v1/admin/analytics` — статистика
- `GET /api/v1/admin/audit` — журнал аудита
- `GET/POST /api/v1/admin/users` — управление пользователями
- `GET/POST /api/v1/admin/workers` — управление работниками

### Работник (JWT required, role: WORKER)
- `GET /api/v1/worker/orders` — заказы работника
- `GET /api/v1/worker/stats` — статистика работника

---

## 8. Цены

| Услуга | Цена |
|--------|------|
| Поддерживающая уборка | 149 ₽/м² |
| Генеральная уборка | 229 ₽/м² |
| Уборка после ремонта | 279 ₽/м² |
| Мойка СВЧ | 649 ₽ |
| Мойка холодильника | 849 ₽ |
| Стандартные окна | 1 399 ₽/шт |
| Балконный блок | 1 999 ₽ |
| Межплиточные швы | 449 ₽/м² |
| Мойка фасадов | 249 ₽/м² |

---

## 9. Флоу заказа

```
Главная (#calculator) → /checkout?service=...&area=...&price=... → /order/[id]
```

Данные передаются через URL-параметры. Заказ создаётся через `POST /api/v1/orders`. Если бэкенд недоступен — fallback в localStorage.

---

## 10. Дизайн-система

- **Цвета:** `accent: #6fb6ed`, `surface: #E5E7EB`, `ink: #111827`
- **Шрифт:** Montserrat + Inter
- **Стиль:** Минималистичный-премиум, pill-кнопки, rounded-2xl карточки
- **Анимации:** Framer Motion (whileTap, AnimatePresence, scroll reveal)

---

## 11. Telegram-боты

### Удалены
Папка `backend/src/services/` пуста. Telegram-боты были удалены из кодовой базы.
Переменные `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHANNEL_ID`, `TELEGRAM_CLIENT_BOT_TOKEN` удалены из `.env`-файлов.

---

## 12. Сервер

- **IP:** `77.91.93.71`
- **Пользователь:** `root`
- **SSH-ключ:** `C:\Users\david\.ssh\LIQUID\liquid_deploy`
- **Публичный ключ (для HostKey):** `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPSP6EBr6mIdNE93zpr7Z6+4hLWYuSgQq1KdHU2DLyLW liquid-deploy`
- **Подключение:** `ssh -i C:\Users\david\.ssh\LIQUID\liquid_deploy root@77.91.93.71`
- **Хостинг:** HostKey
- **Домен:** `liquid-clean.ru` (DNS → 77.91.93.71)
- **Проект на сервере:** `/opt/liquid/`
- **ОС:** Ubuntu 24.04 LTS, OpenSSH 9.6p1

### Запуск на сервере

```bash
ssh -i C:\Users\david\.ssh\yc_key root@158.255.4.134

# Проверка статуса
cd /opt/liquid && bash start-liquid.sh

# Или вручную:
cd /opt/liquid/backend && node --import tsx src/server.ts &
cd /opt/liquid/frontend && npx next start &
```

---

## 13. Как запустить (локально)

```bash
# Backend
cd backend && npm install && npx prisma migrate dev && npx prisma db seed && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

---

## 14. Важные замечания

- Бэкенд использует SQLite в dev, PostgreSQL в prod
- Auth: JWT с rolldown (ADMIN, MANAGER, WORKER). Менеджер не может управлять услугами
- Заказы создаются через публичный API (без auth), управляются через админ API (auth required)

---

## 15. Текущее состояние (актуально на июль 2026)

### Готово (100%)
- Backend API: health, services CRUD, orders CRUD, auth, admin orders, admin services, admin cold-calls, admin analytics, admin audit, admin users, admin workers
- Frontend: главная страница (Hero, HowItWorks, Services, ContactCTA)
- Checkout flow: калькулятор → /checkout → /order/[id]
- Админ-панель SPA: заказы (Kanban-доска), аналитика (ECharts), работники (CRUD), аудит-лог, база клиентов (Excel)
- Доп. страницы: /about, /services/[slug], /contact, /privacy, /consent
- Панель работника (/worker): заказы + статистика
- Docker Compose + Dockerfiles
- Реальные цены в калькуляторе и прайсе

### Удалено
- Telegram-боты (админский + клиентский) — код удалён, папка `services/` пуста
- Компоненты: OrdersTable, CallsTable, OrdersLedger, WorkingTable, ColdCallsTable — заменены на OrdersBoard, CustomersBase, WorkersManager
- Отдельная страница `/admin/analytics` — аналитика встроена в AnalyticsDashboard

### Не сделано / отложено
- Интеграция с ЮKassa / T-Pay (кнопка "Оплатить сразу" — заглушка)
- Тесты фронтенда
- CI/CD
- Мойка нестандартных окон — цена "договорная" (нужно уточнить)

---

## 16. Правила协作

1. **Перед началом работы** делай `git pull`
2. **После каждого изменения** делай `git commit` + `git push`
3. **Коммиты** на русском, формат: `feat:`, `fix:`, `refactor:`, `docs:`
4. **Перед пушем** проверяй `git diff` — убедись что нет нежелательных изменений
5. **Не редактируй клиентский сайт** без явного разрешения
6. **После правок shared-файлов** — проверяй оба места (клиент + админ)

---

## 17. Ключевые файлы

| Файл | Зачем |
|------|-------|
| `AGENTS.md` | Этот файл — контекст проекта |
| `docs/ARCHITECTURE.md` | Полная архитектура, схема БД, API эндпоинты |
| `DESIGN-CONCEPT.md` | Дизайн-концепция, конкурентный анализ |
| `FRONTEND-FIGMA-SPECS.md` | Токены для Figma |
| `frontend/PROJECT_MAP.md` | Карта всех компонентов и страниц |
| `frontend/src/constants/services.ts` | Данные услуг с ценами |
| `frontend/src/app/checkout/page.tsx` | Страница оформления |
| `frontend/src/app/order/[id]/page.tsx` | Статус заказа |
| `backend/prisma/schema.prisma` | Схема БД |
| `backend/src/routes/index.ts` | Все API роуты |
| `docker-compose.yml` | Деплой |
