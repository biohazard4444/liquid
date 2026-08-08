# Figma Design Tokens & Auto Layout Specs

## 1. Color Variables

Create these as **Local Variables** in Figma (Collection: "Liquid"):

| Variable Name | Hex | Use |
|---------------|-----|-----|
| `white` | `#FFFFFF` | Primary backgrounds (70%) |
| `cool-gray/50` | `#F9FAFB` | Subtle bg |
| `cool-gray/100` | `#F4F6F9` | Section alt bg (20%) |
| `cool-gray/200` | `#E2E8F0` | Card borders, dividers |
| `cool-gray/300` | `#CBD5E1` | Disabled states |
| `liquid-blue/50` | `#EFF6FF` | Hover bg for ghost buttons |
| `liquid-blue/100` | `#DBEAFE` | Badge primary bg |
| `liquid-blue/300` | `#93C5FD` | Gradient start |
| `liquid-blue/500` | `#3B82F6` | Primary accent (10%) |
| `liquid-blue/600` | `#2563EB` | Button hover |
| `liquid-blue/700` | `#1D4ED8` | Button active, gradient end |
| `navy/800` | `#1E293B` | Headlines, body text |
| `navy/900` | `#0F172A` | Darkest text |
| `emerald/100` | `#D1FAE5` | Success badge bg |
| `emerald/700` | `#047857` | Success badge text |
| `amber/100` | `#FEF3C7` | Rating badge bg |
| `amber/700` | `#B45309` | Rating badge text |

## 2. Typography Styles

| Style Name | Font | Weight | Size | Line Height | Letter Spacing |
|------------|------|--------|------|-------------|----------------|
| Display | Inter | Bold (700) | 56px | 62px (1.1) | -0.02em |
| H2 | Inter | SemiBold (600) | 36px | 43px (1.2) | -0.01em |
| H3 | Inter | SemiBold (600) | 24px | 31px (1.3) | 0 |
| Body | Inter | Regular (400) | 16px | 26px (1.6) | 0 |
| Body Large | Inter | Regular (400) | 18px | 29px (1.6) | 0 |
| Caption | Inter | Medium (500) | 13px | 18px (1.4) | 0.05em |
| Price | Inter | Bold (700) | 28px | 34px (1.2) | 0 |
| Price Small | Inter | Bold (700) | 20px | 24px (1.2) | 0 |
| Nav Link | Inter | Medium (500) | 15px | 20px | 0 |

## 3. Service Card — Auto Layout Specs

### Component Structure (Frame tree)
```
Service Card (Component)
├── Content (Auto Layout — Vertical, padding 24, gap 16)
│   ├── Icon Frame (48×48, corner radius 12)
│   │   └── Icon (Lucide, stroke 1.5, color liquid-blue/500)
│   ├── Text Group (Auto Layout — Vertical, gap 8)
│   │   ├── Title (H3 style, navy/800)
│   │   ├── Price Row (Auto Layout — Horizontal, gap 4)
│   │   │   ├── "от" (Body, gray-500)
│   │   │   └── "3 500 ₽" (Price Small, liquid-blue/500)
│   │   └── Description (Body, gray-500, max-width 240px)
│   └── Link Row (Auto Layout — Horizontal, gap 4, vertical align center)
│       ├── "Подробнее" (Body, liquid-blue/500, medium weight)
│       └── Arrow Right (Lucide, 16px, liquid-blue/500)
```

### Auto Layout Properties

| Element | Direction | Padding (T/R/B/L) | Gap | Width |
|---------|-----------|-------------------|-----|-------|
| **Card** | — | — | — | Fill container (min 280, max 360) |
| **Content** | Vertical | 24 / 24 / 24 / 24 | 16 | Fill |
| **Icon Frame** | — | — | — | 48 × 48 |
| **Text Group** | Vertical | 0 / 0 / 0 / 0 | 8 | Fill |
| **Price Row** | Horizontal | 0 / 0 / 0 / 0 | 4 | Hug |
| **Link Row** | Horizontal | 0 / 0 / 0 / 0 | 4 | Hug |

### Visual Properties

| Property | Value |
|----------|-------|
| Frame fill | `#FFFFFF` |
| Stroke | 1px `#E2E8F0` |
| Corner radius | 12px |
| Shadow (default) | None |
| Shadow (hover) | 0 10px 25px rgba(59,130,246,0.10) |
| Stroke on hover | 1px `#3B82F6` |
| Position on hover | Y: -2px |

## 4. Primary Button — Auto Layout Specs

### Component Structure
```
Primary Button (Component)
├── Content Row (Auto Layout — Horizontal, center align, gap 8)
│   ├── Label (Body, semibold, white)
│   └── [Optional] Arrow Right icon (16px, white)
```

### Properties

| Property | Value |
|----------|-------|
| Direction | Horizontal |
| Horizontal padding | 28px |
| Vertical padding | 12px |
| Gap between items | 8px |
| Corner radius | 9999px (pill) |
| Fill | `#3B82F6` |
| Fill (hover) | `#2563EB` |
| Fill (active/pressed) | `#1D4ED8` |
| Text color | `#FFFFFF` |
| Font | Inter SemiBold 14px |
| Vertical align | Center |
| Horizontal align | Center |

### Variant Instances

| Variant | Fill | Border | Text Color |
|---------|------|--------|------------|
| Primary | `#3B82F6` | none | `#FFFFFF` |
| Secondary | transparent | 1.5px `#3B82F6` | `#3B82F6` |
| Ghost | transparent | none | `#64748B` |

## 5. Hero Section — Frame Hierarchy

```
Hero Section (Frame — Fill, vertical center)
├── Container (Auto Layout — Horizontal, center, max-width 1200, gap 80)
│   ├── Left Column (Auto Layout — Vertical, gap 24, width 50%)
│   │   ├── Headline (Display style, navy/900)
│   │   ├── Subheadline (Body Large, gray-500, max-width 400)
│   │   ├── CTA Row (Auto Layout — Horizontal, gap 12)
│   │   │   ├── Primary Button "Рассчитать стоимость →"
│   │   │   └── Ghost Button "Наши услуги"
│   │   └── Trust Badges Row (Auto Layout — Horizontal, gap 16)
│   │       ├── Badge "⭐ 4.9 рейтинг"
│   │       ├── Badge "12 000+ уборок"
│   │       └── Badge "Гарантия качества"
│   └── Right Column (Frame — width 50%, height 480, clip content)
│       ├── Gradient Blob (SVG or blur shape, blue gradient)
│       └── Interior Photo (positioned absolute, rounded 24px)
```

## 6. Calculator Section — Frame Hierarchy

```
Calculator Section (Frame — Fill, bg cool-gray/100, vertical padding 80)
├── Container (Auto Layout — Vertical, center, max-width 1200, gap 32)
│   ├── Section Title (H2, navy/800, center aligned)
│   └── Calculator Card (Auto Layout — Horizontal, bg white, rounded 16, padding 32, gap 24, shadow)
│       ├── Field Group 1 (Auto Layout — Vertical, gap 8)
│       │   ├── Label (Caption, gray-500)
│       │   └── Select "Тип помещения" (h 48, border cool-gray/200, rounded 8)
│       ├── Field Group 2 (Auto Layout — Vertical, gap 8)
│       │   ├── Label (Caption, gray-500)
│       │   └── Slider + Value "85 м²" (h 48)
│       ├── Field Group 3 (Auto Layout — Vertical, gap 8)
│       │   ├── Label (Caption, gray-500)
│       │   └── Select "Тип уборки" (h 48, border cool-gray/200, rounded 8)
│       ├── Divider (1px cool-gray/200, width 1, height 48)
│       ├── Price Display (Auto Layout — Vertical, center, gap 4)
│       │   ├── Label "ИТОГО" (Caption, gray-500)
│       │   └── Price "4 250 ₽" (Price style, liquid-blue/500)
│       └── CTA Button (Primary, "Заказать уборку →")
```

## 7. Spacing Token Reference

| Token | Value | Use |
|-------|-------|-----|
| `space-1` | 4px | Icon gap, inline spacing |
| `space-2` | 8px | Text group gaps, small element gaps |
| `space-3` | 12px | Button icon gap |
| `space-4` | 16px | Card inner gaps, section text spacing |
| `space-6` | 24px | Card padding, component gaps |
| `space-8` | 32px | Calculator card padding |
| `space-12` | 48px | Section visual breaks |
| `space-16` | 64px | Large section gaps |
| `space-20` | 80px | Section vertical padding (desktop) |
