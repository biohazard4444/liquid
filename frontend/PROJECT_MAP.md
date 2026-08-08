# Карта проекта (Project Map)
Используй этот реестр для быстрой навигации.

## Страницы и Layout

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| p1 | Страница | HomePage | src/app/page.tsx | Главная страница — Hero, HowItWorks, Services, Calculator, ContactCTA |
| p2 | Layout | RootLayout | src/app/layout.tsx | Корневой layout с metadata и шрифтами |
| p3 | Layout | ClientShell | src/components/layout/ClientShell.tsx | Обёртка: preloader + site reveal анимация + pathname-aware navigation |
| p4 | Страница | NotFound | src/app/not-found.tsx | Страница 404 |
| p5 | Страница | AdminPage | src/app/admin/page.tsx | Админ-панель — заказы (карточки), таблица (ledger), архив, звонки, статистика |
| p6 | Страница | AnalyticsPage | src/app/admin/analytics/page.tsx | Дашборд аналитики с графиками ECharts |
| p7 | Страница | CheckoutPage | src/app/checkout/page.tsx | Оформление заказа — сводка (sidebar) + форма (ФИО, телефон, адрес, email, комментарий) + согласие + отправка quotedPrice + addons |
| p8 | Страница | OrderStatusPage | src/app/order/[id]/page.tsx | Статус заказа — номер, статус, детали (услуга, площадь, сумма в ₽), контакты поддержки |
| p9 | Страница | ServiceDetailPage | src/app/services/[slug]/page.tsx | Детали услуги — описание, тарифы, CTA |
| p10 | Страница | AboutPage | src/app/about/page.tsx | О нас — миссия, преимущества |
| p11 | Страница | AdvantagesPage | src/app/advantages/page.tsx | Преимущества — отдельная страница с секциями Advantages + Trust |

## Секции (Sections)

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| s1 | Секция | Hero | src/components/sections/Hero.tsx | Главный экран — заголовок, CTA, liquid blob |
| s2 | Секция | HowItWorks | src/components/sections/HowItWorks.tsx | «Как это работает» — 3 шага |
| s3 | Секция | Advantages | src/components/sections/Advantages.tsx | «Почему Liquid» — преимущества |
| s4 | Секция | Services | src/components/sections/Services.tsx | Услуги — 3 карточки с кнопкой «Выбрать» |
| s5 | Секция | Calculator | src/components/sections/Calculator.tsx | Калькулятор — тип уборки, площадь (29-250 м²), допуслуги (7 шт) с количеством, расчёт цены, переход на /checkout с URL-параметрами |
| s6 | Секция | Trust | src/components/sections/Trust.tsx | «Доверие» — 4 пункта (оборудование, сертифицированные продукты, чек-листы, гарантия) |
| s7 | Секция | ContactCTA | src/components/sections/ContactCTA.tsx | CTA — телефон, Telegram, WhatsApp + кнопка калькулятора |
| s8 | Секция | BookingForm | src/components/sections/BookingForm.tsx | Встроенная форма заказа — имя, услуга (dropdown), телефон (маска), комментарий, согласие + Yandex.Metrika трекинг |
| s9 | Секция | Reviews | src/components/sections/Reviews.tsx | Отзывы — 3 отзыва со звёздами + агрегированный рейтинг (Яндекс 4.9 / Google 5.0) |

## Страница оформления (/checkout)

Флоу: Калькулятор → /checkout → /order/[id]

1. **Калькулятор** на главной: выбор услуги, площадь, допуслуги → кнопка «Продолжить оформление»
2. **/checkout**: сводка заказа (sidebar) + форма (ФИО, телефон, адрес, email, комментарий) + 2 кнопки («Оставить заявку» / «Оплатить сразу»)
3. **/order/[id]**: номер заказа, статус, детали, контакты поддержки

Данные передаются через URL-параметры: `?service=standard-cleaning&area=65&price=9685&address=...&addons=...&utm_source=...&utm_campaign=...`

## Layout-компоненты

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| l1 | Header | Header | src/components/layout/Header.tsx | Шапка — SVG лого, навигация (hash + page), мобильное меню, scroll-hide/reveal |
| l2 | Footer | Footer | src/components/layout/Footer.tsx | Подвал — лого, контакты, Донецк, копирайт |
| l3 | Provider | QueryProvider | src/components/layout/QueryProvider.tsx | React Query провайдер (staleTime 60s, retry 1, no refetch on focus) |
| l4 | Scroll | SmoothScroll | src/components/layout/SmoothScroll.tsx | Lenis smooth scroll обёртка (duration 1.2s, custom easing) |

## UI-компоненты

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| u1 | Кнопка | Button | src/components/ui/button.tsx | Универсальная кнопка — 6 вариантов |
| u2 | Прелоадер | Preloader | src/components/ui/preloader.tsx | Анимированный прелоадер |
| u3 | Анимация | ScrollReveal | src/components/ui/scroll-reveal.tsx | Появление блоков при скролле |
| u4 | Бейдж | Badge | src/components/ui/badge.tsx | Бейдж-компонент |
| u5 | Карточка | Card | src/components/ui/card.tsx | Карточка-контейнер — 3 варианта (default, flat, ghost) x 3 паддинга |
| u6 | Адрес | AddressSearch | src/components/ui/AddressSearch.tsx | Поиск адреса с геокодингом (Nominatim), расчёт расстояния и стоимости доставки |
| u7 | Отладка | ApiTestButton | src/components/ui/ApiTestButton.tsx | Тест кнопка — проверяет подключение к бэкенду (/health/test) |
| a1 | Вход | AdminLogin | src/components/admin/AdminLogin.tsx | Форма входа в админку — email/password, JWT в sessionStorage |
| a2 | Таблица | OrdersTable | src/components/admin/OrdersTable.tsx | Заказы (карточки) — статус-бейджи, inline управление статусом, модалка деталей |
| a3 | Таблица | ColdCallsTable | src/components/admin/ColdCallsTable.tsx | Холодные звонки — CRUD, статус workflow, заметки, модалка |
| a4 | Дашборд | AnalyticsDashboard | src/components/admin/AnalyticsDashboard.tsx | Аналитика — 4 карточки + 4 графика ECharts (выручка, заказы, источники, услуги) |
| a5 | Таблица | OrdersLedger | src/components/admin/OrdersLedger.tsx | Таблица заказов — spreadsheet с колонками (ID, дата, клиент, телефон, TG, услуга, площадь, сумма, адрес, UTM, статус), поиск, фильтры, Excel/CSV экспорт |
| y1 | Метрика | YandexMetrika | src/components/analytics/YandexMetrika.tsx | Яндекс.Метрика |

## Хуки (Hooks)

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| h1 | Hook | useAssetLoading | src/lib/hooks/use-asset-loading.ts | Трекинг загрузки ассетов |
| h2 | Hook | useApi | src/lib/hooks/use-api.ts | React Query хуки для API |
| h3 | Hook | useUTM | src/lib/hooks/use-utm.ts | Чтение UTM-меток из URL + localStorage |
| h4 | Hook | useOrders | src/lib/hooks/use-orders.ts | React Query хуки для заказов (useOrders, useOrder, useUpdateOrder, useUpdateOrderStatus) |

## API и Моки

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| api1 | API Client | client | src/lib/api/client.ts | HTTP-клиент с JWT, mock-режим |
| api2 | API | auth | src/lib/api/auth.ts | Авторизация (login, refresh, logout) |
| api3 | API | services | src/lib/api/services.ts | Услуги + заказы (CRUD) — с fallback на UUID-заказы |
| api4 | API | cold-calls | src/lib/api/cold-calls.ts | Холодные звонки (CRUD, статусы, заметки, импорт, статистика) |
| api5 | API | geocode | src/lib/api/geocode.ts | Геокодинг адресов (Nominatim), расчёт расстояния (haversine) |
| api6 | API | orders | src/lib/api/orders.ts | Альтернативный модуль заказов (createOrder, listOrders, getOrder, updateOrder, updateOrderStatus) |
| m1 | Mock | services.json | src/lib/mocks/services.json | Данные услуг с реальными ценами (149/229/279 ₽/м²) |
| m2 | Mock | calculator | src/lib/mocks/calculator.ts | Логика расчёта стоимости |
| m3 | Mock | auth.json | src/lib/mocks/auth.json | Мок ответа авторизации (JWT + user) |
| m4 | Mock | orders.json | src/lib/mocks/orders.json | 5 мок-заказов в paginated формате |

## Типы (Types)

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| t1 | Type | Order | src/lib/types/order.ts | Типы для заказов: OrderStatus, CallbackPreference, Order (30+ полей), CreateOrderInput (включая quotedPrice, addons), UpdateOrderInput |
| t2 | Type | Service | src/lib/types/service.ts | Типы для услуг: ServicePricingTier, Service (15 полей, tiers массив) |
| t3 | Type | Auth | src/lib/types/auth.ts | Типы авторизации |
| t4 | Type | ColdCall | src/lib/types/cold-call.ts | Типы для холодных звонков |
| t5 | Type | Analytics | src/lib/types/analytics.ts | Типы для аналитики |

## Store

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| st1 | Store | auth-store | src/stores/auth-store.ts | Zustand store для авторизации |

## Конфигурация

| ID | Элемент | Название | Путь к файлу | Описание |
|:---|:---|:---|:---|:---|
| c1 | Config | tailwind.config | tailwind.config.ts | Конфиг Tailwind |
| c2 | CSS | globals.css | src/app/globals.css | Глобальные стили |
| c3 | Static | logo.svg | public/logo.svg | SVG-логотип LIQUID |

## Порядок секций на главной

```
Hero → HowItWorks → Advantages → Services → Calculator → Trust → ContactCTA
```

## Флоу оформления заказа

```
Главная (Калькулятор) → /checkout (Сводка + Форма) → /order/[id] (Статус + Контакты)
```

## API Интеграция

| Параметр | Значение |
|----------|----------|
| Backend URL | `http://localhost:4000` |
| API Base | `http://localhost:4000/api/v1` |
| Frontend URL | `http://localhost:3000` |
| Mock Mode | `NEXT_PUBLIC_USE_MOCKS=false` |

### Публичные эндпоинты

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/api/v1/health` | Health check |
| GET | `/api/v1/services` | Список услуг |
| GET | `/api/v1/services/:slug` | Услуга по slug |
| GET | `/api/v1/orders/:id` | Заказ по ID (публичный) |
| POST | `/api/v1/orders` | Создание заказа (serviceSlug, quotedPrice, addons) |

### Админ эндпоинты

| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/api/v1/auth/login` | Авторизация (email + password → accessToken) |
| GET | `/api/v1/admin/orders` | Список заказов (фильтры: status, from, to, sort, page, limit) |
| GET | `/api/v1/admin/orders/:id` | Детали заказа |
| PATCH | `/api/v1/admin/orders/:id` | Обновить заказ (managerNotes, assignedToId, quotedPrice) |
| PATCH | `/api/v1/admin/orders/:id/status` | Обновить статус заказа |
| GET | `/api/v1/admin/cold-calls` | Список звонков |
| POST | `/api/v1/admin/cold-calls` | Создать звонок |
| PATCH | `/api/v1/admin/cold-calls/:id/status` | Обновить статус звонка |
| POST | `/api/v1/admin/cold-calls/:id/notes` | Добавить заметку |
| GET | `/api/v1/admin/services` | Управление услугами |
| GET | `/api/v1/admin/analytics` | Аналитика |
