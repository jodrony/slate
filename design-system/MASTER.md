# SLATE — Design System Master Specification (iOS Liquid Glass Edition)

> **Source of Truth:** Refined via `ui-ux-pro-max-skill` for SLATE's mobile-first, offline-first architecture (`ARCHITECTURE.md`).
> All screens (`Today`, `Week`, `History`, `Settings`) and components strictly consume these two-tier optical glass materials, tokens, and non-neon pastels.

---

**Project:** SLATE (`com.jodrony.slate`)
**Updated:** 2026-12-16
**Category:** Mobile-First Habit & Daily Task Tracker (Vite + React + Tailwind CSS + Capacitor Android)
**Visual Style:** True iOS Liquid Glass (Luminous Atmospheric Pastel Backdrop + Two-Tier Optical Bevel Glass)

---

## 1. Atmospheric Viewport & Mobile Shell

- **Phone-First Frame:** Full-bleed (`w-full`) on mobile devices; centered `max-w-[430px] mx-auto` iOS-proportioned shell on tablet/desktop viewports (`md:border-x md:border-[var(--glass-border)]`) over `--bg-frame`.
- **Luminous Atmospheric Pastel Backdrop (`fixed`, 60fps-safe):**
  - A `fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] pointer-events-none overflow-hidden` layer sits behind scrolling surfaces and blurs (`filter: blur(64px)`) once on a static layer so glass cards refract genuine pastel depth at 60fps:
    - **Dark Mode (Default — Smoked Liquid Glass):** Velvety obsidian-indigo canvas (`#0B0D13`) with soft overlapping radial pastel blooms: misty sage (`rgba(148, 206, 188, 0.22)`), dusty periwinkle sky (`rgba(155, 184, 238, 0.20)`), soft lavender-mist (`rgba(193, 179, 230, 0.14)`), and warm peach-sand (`rgba(232, 192, 158, 0.14)`).
    - **Light Mode (Crisp iOS Frosted Crystal):** Airy pearl-sky canvas (`#EEF3F9`) over `#E2E8F2` outer frame with dreamy pastel ambient light washes: soft mint-sage (`rgba(120, 210, 185, 0.42)`), pastel sky (`rgba(130, 178, 245, 0.40)`), soft lilac-mist (`rgba(186, 168, 240, 0.30)`), and warm sunlit peach (`rgba(248, 204, 170, 0.32)`).
- **Dynamic Viewport & Safe Areas:** Always `min-h-[100dvh]`, `overscroll-behavior-y: none`, top safe-area inset (`env(safe-area-inset-top)`), and `pb-32` (`calc(8rem + env(safe-area-inset-bottom))`) scroll clearance past the floating bottom dock.
- **Floating Bottom Tab Dock + Dissolve Scrim:**
  - Floating `.glass-lens` capsule (`rounded-full`, `z-40`, `pb-[calc(0.875rem+env(safe-area-inset-bottom))]`), backed by a non-blocking bottom gradient scrim (`linear-gradient(to top, var(--bg-canvas) 42%, transparent 100%)`) so scrolling content dissolves smoothly behind the lens.

---

## 2. Non-Neon Pastel Palette

- **Strictly Non-Neon:** Desaturated matte pastels only. Zero neon glow, zero AI purple/pink gradients, zero pure `#000000` black.
- **Legible Contrast:** Primary text `>= 4.5:1` (`>= 13:1` on primary copy) in both Dark and Light modes, with `@media (prefers-reduced-transparency: reduce)` higher-opacity fallbacks.

### Color Token Table

| Role | Dark (Obsidian-Indigo) | Light (Frosted Crystal) | CSS Variable |
|---|---|---|---|
| Desktop Outer Backdrop | `#07090D` | `#E2E8F2` | `--bg-frame` |
| App Canvas Base | `#0B0D13` | `#EEF3F9` | `--bg-canvas` |
| Primary Text | `#F4F6FA` | `#0F172A` | `--text-primary` |
| Secondary Text | `#B5BDCA` | `#475569` | `--text-secondary` |
| Muted / Meta Text | `#8A93A5` | `#64748B` | `--text-muted` |
| **Habits Accent (Soft Sage)** | `#94CEBC` | `#2F8F77` | `--accent-habit` |
| Habits Soft Tint | `rgba(148, 206, 188, 0.18)` | `rgba(47, 143, 119, 0.14)` | `--accent-habit-muted` |
| Text on Habits Accent | `#0D1C17` | `#FFFFFF` | `--accent-habit-on` |
| **Tasks Accent (Dusty Periwinkle Sky)** | `#A3BCE6` | `#4A72B8` | `--accent-task` |
| Tasks Soft Tint | `rgba(163, 188, 230, 0.18)` | `rgba(74, 114, 184, 0.14)` | `--accent-task-muted` |
| Text on Tasks Accent | `#0F1826` | `#FFFFFF` | `--accent-task-on` |
| **Weekly Quota / Carried-Over (Apricot Sand)** | `#E4C09B` | `#B67B3B` | `--accent-sand` |
| Sand Soft Tint | `rgba(228, 192, 155, 0.16)` | `rgba(182, 123, 59, 0.13)` | `--accent-sand-muted` |
| **Destructive (Soft Muted Coral)** | `#E08A8A` | `#C45151` (`#B93838` rose surface) | `--status-danger` |
| Danger Soft Tint | `rgba(224, 138, 138, 0.16)` | Rose frosted glass (`rgba(255,241,242,0.92) -> rgba(254,226,226,0.76)`) | `--danger-surface-bg` |

### Curated Matte Pastel Swatches (Optional Custom Habits)
- Sage `#94CEBC`
- Dusty Sky `#A3BCE6`
- Lavender `#C1B3E6`
- Peach `#E8B8A2`
- Rose Mist `#E3AFC0`
- Warm Sand `#E4D19E`

---

## 3. Two-Tier Optical Glass Materials

| Class | Purpose | Optical Fill & Backdrop | Specular Bevel & Shadow |
|---|---|---|---|
| `.glass-surface` | Tinted Frosted Glass for content cards, summary tiles, week strip, segmented switcher, heatmap & history cards | Diagonal translucent gradient (`0.11 -> 0.035 -> 0.065` dark / `0.82 -> 0.58` light) + `blur(24px) saturate(175%/180%)` | Masked `1px` `::before` bevel + `inset 0 1px 0` top rim + crisp outer hairline (`rgba(15,23,42,0.06)` light) + soft drop shadow |
| `.glass-lens` | Clear Refractive Liquid Glass for floating controls (Bottom Tab Dock, Active Tab Capsule, Active `Habits \| To-Do` Pill, Selected Date Capsule, Circular `+` & `< >` Buttons, Steppers) | Higher-sheen diagonal gradient (`0.94 -> 0.74` light) + `blur(28px) saturate(190%) brightness(1.08)` | Bright top specular lip, outer crisp hairline (`rgba(15,23,42,0.08)` light), elevated lens shadow |
| `.glass-sheet` | Modal iOS Bottom Sheet (`HabitFormSheet`) | High-blur frosted sheet (`blur(32px) saturate(180%)`) | Top grab handle pill (`36x4px`), luminous top rim |
| `.glass-divider` | Ultra-faint inset row hairline inside `.glass-surface` | `rgba(255,255,255,0.08)` dark / `rgba(15,23,42,0.075)` light | — |

---

## 4. Typography, Radii & Tactile Controls

- **Font Stacks:** Offline-safe geometric sans (`--font-sans`) + monospace (`--font-mono`) with `tabular-nums` on all percentages, fractions (`1/3 done`, `5/4`), dates, heatmaps, and streaks.
- **Segmented Control (`Today`):** Full-width `rounded-full` `.glass-surface` (`p-1`) with a gliding `.glass-lens` pill (`cubic-bezier(0.22, 1, 0.36, 1)`) switching cleanly between `Habits` and `To-Do`.
- **Concentric Radii:**
  - Bottom Sheet: `32px` (`rounded-t-[32px]`)
  - Grouped Cards, Summary Tiles, Charts & Heatmaps: `26px` (`rounded-[26px]`)
  - Week Strip Container: `24px` (`rounded-[24px]`) -> Inner Selected Day Lens `16px` (`rounded-2xl`)
  - Task Quick-Add Container: `22px` (`rounded-[22px]`)
  - Dock, Segmented Switcher, Action Buttons, Checkmarks, Steppers: `9999px` (`rounded-full`)
- **Circular Checkmarks:** `26px` circular ring (`rounded-full`) inside a `>= 44x44px` hit target, springy `active:scale-[0.96]`.
- **Icons:** Strictly `lucide-react` SVGs (`strokeWidth={1.75}`) for all app chrome and navigation; optional emoji icons and pastel swatches permitted only inside user custom habits.
