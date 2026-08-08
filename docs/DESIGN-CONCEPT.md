# Liquid — Website Design Concept

## 1. Competitor Audit Summary

### Domovenok (domovenok.ru)
| Aspect | Finding |
|--------|---------|
| Strength | Instant price calculator on hero — users get a quote in 10 seconds |
| Strength | Social proof: 79,110 review count badge visible above the fold |
| Strength | 3-step ordering flow (price → we handle it → enjoy cleanliness) |
| Weakness | Navigation overload — 20+ links in mega-menu, visual clutter |
| Weakness | Mascot character feels dated against premium positioning |
| Weakness | No clear brand color system — relies on orange accents that fight for attention |

### Cleora (cleora.ru)
| Aspect | Finding |
|--------|---------|
| Strength | Single booking form repeated on every section — consistent CTA |
| Strength | Trust badges above fold: "since 2025", "124+ cleanings", "rating 5.0" |
| Strength | Testimonials with real names, job titles, and star ratings |
| Weakness | Generic Tilda template — no distinctive brand identity |
| Weakness | No pricing transparency — users must submit to learn cost |
| Weakness | Stock photos that could be any cleaning company |

### Cleanbros (cleanbros.ru)
| Aspect | Finding |
|--------|---------|
| Strength | Room-by-room checklist with expandable descriptions — builds enormous trust |
| Strength | Tab comparison between Regular / General / Post-renovation services |
| Strength | Yandex 4.9 rating badge with star icons, professional cleaner profiles |
| Weakness | Wall of text — checklist is 400+ words per room type |
| Weakness | Corporate feel — lacks warmth or emotional connection |
| Weakness | 80+ city links in footer create visual noise |

### Liquid Reference (photo_2026-07-03_23-22-01.jpg)
| Aspect | Finding |
|--------|---------|
| Strength | Premium minimalist identity — the liquid gradient motif is unique and ownable |
| Strength | Emotional headline ("Space you can feel") sells outcome, not process |
| Strength | Generous whitespace and restrained typography create luxury feel |
| Strength | Cohesive blue-white color palette with subtle gradient depth |
| Weakness | No price calculator or instant cost feedback |
| Weakness | No social proof on homepage (no reviews, no ratings, no client count) |
| Weakness | Booking form is bare-bones — only name, phone, comment |

---

## 2. Hybrid Design Synthesis

### What to take from each source

| Element | Source | Rationale |
|---------|--------|-----------|
| Brand identity & palette | Liquid reference | Ownable gradient motif, premium feel |
| Instant price calculator | Domovenok | Highest-converting UX pattern in the niche |
| Trust badges above fold | Cleora | Quick credibility without requiring scroll |
| Service comparison tabs | Cleanbros | Helps users choose the right service tier |
| Emotional hero copy | Liquid reference | Differentiates from feature-list competitors |
| Review count + rating | Domovenok + Cleanbros | Combines volume (count) with quality (rating) |
| Single repeated CTA | Cleora | Every scroll position converts |

### What to discard

| Element | From | Why |
|---------|------|-----|
| Mascot character | Domovenok | Conflicts with premium positioning |
| Mega-menu with 20+ links | Domovenok | Information overload, poor mobile UX |
| Generic Tilda template | Cleora | No brand differentiation |
| 400-word checklists | Cleanbros | Overwhelming; use icons + 1-line summaries instead |
| Stock photos | Cleora | Replace with real project photography |
| City franchise footer | Cleanbros | Not relevant for single-market launch |

---

## 3. Homepage Blueprint

### Section 1 — Sticky Header
```
[LIQUID logo]    Услуги · О нас · Преимущества · Контакты    [Заказать уборку]
```
- Logo: wordmark "LIQUID" in wide-tracked sans-serif
- Nav: 4 items max, no mega-menu
- CTA button: solid blue, pill shape, always visible
- Shrinks on scroll (logo scales down, background gains blur)

### Section 2 — Hero
Left half: headline + sub-headline + CTA + trust badges
Right half: liquid gradient blob dissolving into a real interior photograph

```
Headline:    Чистота, которую чувствуешь.
Sub:         Профессиональный клининг квартир, домов и офисов.
CTA:         [Рассчитать стоимость →]

Badges row:  ⭐ 4.9 рейтинг  ·  12 000+ уборок  ·  Гарантия качества
```

### Section 3 — Instant Calculator
Full-width, light gray background strip. Users interact without leaving the hero area.

```
┌──────────────────────────────────────────────────────────────────┐
│  Тип помещения        Площадь (м²)     Тип уборки     Дата      │
│  [Квартира ▾]         [——●————] 85     [Поддерживающая ▾]  [📅] │
│                                                                  │
│                         ИТОГО: 4 250 ₽                          │
│                      [Заказать уборку →]                         │
└──────────────────────────────────────────────────────────────────┘
```

Pricing logic: pull from the `services` table basePrice, apply area multiplier.

### Section 4 — Our Approach (emotional)
```
НАШ ПОДХОД

Мы создаём пространство, в котором хочется жить.
Не просто убираем — возвращаем ощущение свежести и порядка.

[Interior photo — bright, airy living room]
```
Purpose: differentiate from competitors who list features. This sells a feeling.

### Section 5 — Services Grid
3-column card layout with icon + title + one-line description + price.

```
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│     ✦           │  │     🏠          │  │     🏢          │
│  Квартиры       │  │  Дома           │  │  Офисы          │
│  от 3 500 ₽     │  │  от 5 000 ₽     │  │  от 4 200 ₽     │
│  Подробнее →    │  │  Подробнее →    │  │  Подробнее →    │
└─────────────────┘  └─────────────────┘  └─────────────────┘
```

### Section 6 — Why Liquid (advantages)
4-column icon grid, each with outline icon + title + one sentence.

| Icon | Title | Copy |
|------|-------|------|
| Shield | Гарантия результата | Переделаем бесплатно, если не понравится |
| Leaf | Эко-средства | Только безопасная бытовая химия |
| Clock | Точное время | Приедем в назначенное окно без опозданий |
| Badge | Страхование | Ваше имущество защищено на время уборки |

### Section 7 — Service Comparison Tabs
Tabbed interface: Поддерживающая | Генеральная | После ремонта

Each tab shows a checklist of what's included, condensed to icon + short label (not 400-word paragraphs).

```
[Поддерживающая]  [Генеральная]  [После ремонта]

✓ Доступные поверхности    ✓ Всё из поддерживающей    ✓ Всё из генеральной
✓ Сантехника               ✓ Высота до 3 м             ✓ Строительная пыль
✓ Пол и плинтуса           ✓ Мебель внутри             ✓ Мебель снаружи
✓ Кухонные поверхности     ✓ Бытовая техника           ✓ Клей, краска, скотч
```

### Section 8 — Social Proof
```
ЧТО ГОВОРЯТ НАШИ КЛИЕНТЫ

┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ ★★★★★            │  │ ★★★★★            │  │ ★★★★★            │
│ "Вернулись домой  │  │ "После ремонта   │  │ "Регулярно       │
│  и не поверили    │  │  зачистили всё   │  │  заказываем для   │
│  глазам..."      │  │  идеально."      │  │  офиса."         │
│ — Анна, дизайн.  │  │ — Максим, CEO   │  │ — Елена, HR     │
└──────────────────┘  └──────────────────┘  └──────────────────┘

Яндекс: 4.9  ·  Google: 5.0  ·  2 400+ отзывов
```

### Section 9 — Booking Form
Full-width, two-column: left = form fields, right = interior photo.

```
Заказать уборку

Имя [_______________]
Телефон [_______________]
Комментарий [_______________]

[Отправить заявку →]
```

### Section 10 — Footer
```
LIQUID                          Услуги  ·  О нас  ·  Контакты
© 2026 Клининг-сервис           +7 (949) 414-32-75
                                 @liquid_service
                                 liquid.don@mail.ru
```

---

## 4. Visual System

### Color Palette (70 / 20 / 10)

| Role | Color | Hex | Usage |
|------|-------|-----|-------|
| 70% Primary | White | `#FFFFFF` | Backgrounds, cards, form fields |
| 20% Secondary | Cool Gray | `#F4F6F9` | Alternate section backgrounds, borders |
| 10% Accent | Liquid Blue | `#3B82F6` | CTA buttons, links, active states |
| Supporting | Deep Navy | `#1E293B` | Headlines, body text |
| Supporting | Light Blue | `#DBEAFE` | Badge backgrounds, subtle highlights |
| Gradient | Blue Aura | `#93C5FD → #3B82F6 → #1D4ED8` | Hero blob, hover effects |

### Typography

| Element | Font | Weight | Size |
|---------|------|--------|------|
| Display headline | Inter | 700 (Bold) | 48–56px |
| Section headline | Inter | 600 (SemiBold) | 32–36px |
| Body copy | Inter | 400 (Regular) | 16–18px |
| Price figures | Inter | 700 (Bold) | 24–28px |
| Navigation | Inter | 500 (Medium) | 14–16px |
| Badge/label text | Inter | 600 (SemiBold) | 12–13px uppercase, letter-spacing 0.05em |

**Why Inter:** Free, optimized for screens, extensive weight range, supports Cyrillic, widely paired with Tailwind defaults.

### Style Direction
**Minimalist-premium.** Not "luxury" (no gold, no serif drama) — instead, confident simplicity. Think Apple Store meets boutique hotel. Clean surfaces, intentional whitespace, one accent color used sparingly.

---

## 5. UI Component Specifications

### Buttons

| Variant | Style |
|---------|-------|
| Primary (CTA) | bg `#3B82F6`, text white, border-radius 9999px (pill), padding 12px 28px, font-weight 600 |
| Primary hover | bg `#2563EB`, smooth 150ms transition |
| Primary active | bg `#1D4ED8`, scale(0.98) |
| Secondary (outline) | bg transparent, border 1.5px `#3B82F6`, text `#3B82F6`, same pill shape |
| Ghost (nav link) | bg transparent, text `#64748B`, hover text `#1E293B` |

### Service Cards
```
┌────────────────────┐
│  [outline icon]    │  ← 48px, stroke-width 1.5, color #3B82F6
│                    │
│  Квартиры          │  ← Inter SemiBold, 18px, color #1E293B
│  от 3 500 ₽        │  ← Inter Bold, 16px, color #3B82F6
│  Описание...       │  ← Inter Regular, 14px, color #64748B
│  Подробнее →       │  ← Inter Medium, 14px, color #3B82F6
└────────────────────┘
Border: 1px solid #E2E8F0, border-radius 12px
Padding: 24px
Background: white
Shadow: none (flat design)
Hover: shadow-lg, border-color #3B82F6, transform translateY(-2px)
```

### Icons
**Style:** Lucide (line icons, stroke-width 1.5). Rationale: matches the minimalist-premium direction, open source, consistent stroke weight, excellent Cyrillic-adjacent rendering.

### Spacing & Grid
- **Base unit:** 4px
- **Section vertical padding:** 80px (120px on desktop)
- **Content max-width:** 1200px, centered
- **Grid:** 12-column, 24px gutters on desktop; stacked single-column on mobile
- **Card gap:** 24px
- **Headline to body spacing:** 16px
- **Body to CTA spacing:** 24px

---

## 6. User Journey (First Screen → Order)

```
1. Land on hero → see headline + trust badges → feel confident
2. Interact with calculator → get instant price → low commitment
3. Scroll to services → pick a category → see "Подробнее"
4. View comparison tabs → confirm what's included → reduce anxiety
5. Read testimonials → trust built → ready to act
6. Fill 3-field form (name, phone, comment) → submit → done
```

**Key conversion lever:** The calculator on the hero gives value before asking for anything. Users who see a price are 3× more likely to convert than those who must submit a form first.

---

## 7. Figma Handoff Notes

| Property | Value |
|----------|-------|
| Frame width | 1440px (desktop), 375px (mobile) |
| Auto-layout direction | Vertical, 0px gap between sections |
| Color styles | `primary/50` through `primary/900` using Tailwind blue scale |
| Text styles | Create 6 styles: Display, H2, H3, Body, Caption, Price |
| Component library | Button (3 variants), Card (service), Badge (trust), Tab group, Form input, Star rating |
| Assets needed | Liquid gradient blob (SVG), interior photos (3–5), room icons (4) |
| Spacing tokens | `space-4` (16px), `space-6` (24px), `space-8` (32px), `space-16` (64px), `space-20` (80px) |
