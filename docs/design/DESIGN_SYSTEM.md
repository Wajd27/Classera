# Classera — Design System

Design tokens and guidelines for the Classera web app (Next.js + shadcn/ui). Use CSS variables in `globals.css` for implementation; this document is the source of truth for product and AI-assisted asset generation.

---

## Brand principles

- **Trust & clarity** — education-first; interfaces feel calm, legible, and professional.
- **Inclusive** — support **English + Arabic (RTL)**; avoid layouts that break when direction flips.
- **Accessible** — WCAG 2.1 AA contrast for body text; focus rings always visible.

---

## Color palette

Semantic roles map to shadcn HSL variables (`--primary`, `--secondary`, etc.).

### Light mode (recommended defaults)

| Token | HSL | Usage |
|-------|-----|--------|
| **Primary** | `215 80% 55%` | Buttons, links, key accents (trust blue) |
| **Primary foreground** | `0 0% 100%` | Text on primary buttons |
| **Secondary** | `160 70% 45%` | Success, growth, secondary CTAs (teal) |
| **Secondary foreground** | `0 0% 100%` | Text on secondary surfaces |
| **Accent** | `35 90% 55%` | Highlights, badges, “new” states (warm amber) |
| **Accent foreground** | `215 25% 9%` | Text on accent chips |
| **Background** | `215 20% 97%` | Page background (cool off-white) |
| **Foreground** | `215 25% 9%` | Primary text |
| **Card** | `0 0% 100%` | Cards, panels |
| **Card foreground** | `215 25% 9%` | Text on cards |
| **Muted** | `215 16% 92%` | Subtle fills, table stripes |
| **Muted foreground** | `215 12% 40%` | Secondary text, captions |
| **Border** | `215 16% 88%` | Dividers, inputs |
| **Input** | `215 16% 88%` | Input borders |
| **Ring** | `215 80% 55%` | Focus ring (match primary) |
| **Destructive** | `0 72% 51%` | Errors, delete actions |
| **Destructive foreground** | `0 0% 100%` | Text on destructive buttons |

### Dark mode

| Token | HSL | Notes |
|-------|-----|--------|
| **Background** | `215 25% 9%` | Deep slate |
| **Foreground** | `215 20% 98%` | Near white |
| **Card** | `215 22% 12%` | Slightly elevated |
| **Primary** | `215 75% 58%` | Slightly brighter for contrast |
| **Border** | `215 16% 22%` | Subtle separation |
| **Muted** | `215 16% 18%` | Muted surfaces |
| **Muted foreground** | `215 12% 65%` | Secondary text |

### Charts (dashboard)

- **Series 1:** Primary blue `hsl(215, 80%, 55%)`
- **Series 2:** Teal `hsl(160, 70%, 45%)`
- **Series 3:** Amber `hsl(35, 90%, 55%)`
- **Grid / axis:** Muted foreground at 30% opacity

---

## Typography

**Default (recommended):** one family for the whole product — strong Arabic + Latin, professional for education/SaaS.

| Role | Font | Fallback | Weights |
|------|------|----------|---------|
| **Headings + body / UI (EN + AR)** | [IBM Plex Sans Arabic](https://fonts.google.com/specimen/IBM+Plex+Sans+Arabic) | system-ui, sans-serif | 400, 500, 600, 700 |

**Optional alternates (if you split heading vs body later):**

| Use case | Font |
|----------|------|
| Warmer Arabic/Latin pairing | [Tajawal](https://fonts.google.com/specimen/Tajawal) |
| More modern / premium headings | [Alexandria](https://fonts.google.com/specimen/Alexandria) — pair with IBM Plex Sans Arabic for body |

Practical rule: **ship with IBM Plex Sans Arabic everywhere first**; add Alexandria for headings only if you want more brand personality.

- **Base size:** 16px (`1rem`); **line-height** 1.5 for body.
- **Headings:** `font-semibold` (600); page title `text-2xl`–`text-3xl`.
- **Tables / dense UI:** `text-sm` with comfortable row height (`min-h-10`).

Apply `dir="rtl"` and `lang="ar"` on `<html>` or a wrapper when switching locale; IBM Plex Sans Arabic covers both directions with the same scale tokens.

---

## Spacing, radius, shadows

| Token | Value | Use |
|-------|-------|-----|
| **Radius sm** | `0.375rem` (6px) | Inputs, small buttons |
| **Radius md** | `0.5rem` (8px) | Default cards, buttons |
| **Radius lg** | `0.75rem` (12px) | Modals, large cards |
| **Radius full** | `9999px` | Pills, avatars |
| **Section padding** | `1.5rem`–`2rem` | Dashboard main area |
| **Card padding** | `1.25rem`–`1.5rem` | Standard card body |

Shadows: prefer shadcn defaults (`shadow-sm` on cards, `shadow-md` on dropdowns). Avoid heavy drop shadows on dense tables.

---

## Component conventions (shadcn/ui)

- **Layout:** Sidebar + top bar for dashboard; centered card for auth.
- **Primary action:** `Button` variant `default` (primary color).
- **Secondary:** `variant="outline"` or `secondary`.
- **Destructive:** `variant="destructive"` with confirmation dialog.
- **Forms:** `Form` + `react-hook-form` + Zod; show errors under fields with `text-destructive text-sm`.
- **Data:** `Table` + header row sticky on long lists; empty states with illustration or icon + short copy.
- **Feedback:** `sonner` toasts for success/error; `Skeleton` for loading lists.

---

## Iconography

- **UI icons:** Lucide React, stroke width consistent (default 2).
- **Sizes:** 16px inline, 20px nav, 24px empty states.

---

## AI icon generation prompts

Use these with Midjourney, DALL·E 3, Ideogram, or similar. Export **1024×1024** master, then resize to iOS/Android/web favicon sizes.

### Prompt A — Flat app icon (recommended)

> App icon for an education platform named Classera. Rounded square, flat vector style, no text. Central symbol: open book merging with a subtle graduation cap silhouette. Color palette: trustworthy blue `hsl(215,80%,55%)`, teal accent `hsl(160,70%,45%)`, tiny warm amber highlight `hsl(35,90%,55%)`. Clean geometric shapes, generous padding, high contrast, no gradients or 3D. Professional SaaS aesthetic, suitable for Google Play and App Store.

### Prompt B — Minimal geometric monogram

> Minimal app icon, letter C formed by two curved shapes suggesting a classroom arch and a book spine. Flat design, two-tone: blue and white, single teal dot accent. Rounded square, 10% margin, no typography, no shadows, Apple Human Interface style simplicity.

### Prompt C — Isometric (marketing variant)

> Isometric 3D app icon, small stack of books with a digital screen floating above showing a simple checkmark. Soft lighting, blue and teal gradient background inside rounded square, friendly but professional. No readable text, no logos of other brands.

### Prompt D — Line-art / outline style

> Outline-only app icon, 2px consistent stroke, rounded square. Icon: open book + small star spark (learning). Colors: blue lines on white background, teal accent on star. Scandinavian minimal, plenty of whitespace.

### Prompt E — MENA-friendly abstract

> Abstract app icon for Arabic-friendly edtech: geometric pattern suggesting a mashrabiya lattice combined with a book corner fold. Flat colors: deep blue, teal, sand gold accent. Rounded square, modern, inclusive, no religious symbols, no text.

### Negative prompts (append to any prompt)

> blurry, noisy, watermark, text, letters, words, photorealistic face, cluttered background, low contrast, skewed perspective, trademark, Apple logo, Google logo

### Post-processing checklist

- [ ] Export PNG with transparent background **or** solid `#ffffff` / brand background
- [ ] Verify legibility at **32×32** favicon size
- [ ] Test on light and dark taskbar / dock

---

## References

- shadcn/ui theming: https://ui.shadcn.com/docs/theming
- WCAG contrast: https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
