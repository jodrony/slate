# SLATE — ARCHITECTURE.md

## 1. Product Identity & Tech Stack
- **App Display Name:** `SLATE`
- **Folder / Repo Name:** `slate`
- **Capacitor App ID:** `com.jodrony.slate`
- **IndexedDB Name:** `slate-db`
- **Backup File Pattern:** `slate-backup-YYYY-MM-DD.json`
- **Type:** Mobile-first, 100% offline/local-first Habit & Daily Task Tracker.
- **Stack:** Vite + React 18+ + TypeScript + Tailwind CSS + Dexie.js (`dexie`, `dexie-react-hooks`) + `lucide-react` (`strokeWidth={1.75}`).
- **Mobile Packaging:** Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/haptics`, `@capacitor/local-notifications`) compiled via GitHub Actions.
- **No Backend:** Zero auth, zero cloud APIs. All state persists locally in IndexedDB with manual JSON Export/Import backup.

## 2. Folder Structure
```text
src/
├── db/
│   ├── database.ts        # Dexie schema (`slate-db`) & typed tables
│   ├── backup.ts          # JSON export (`slate-backup-YYYY-MM-DD.json`) & validated import
│   └── seed.ts            # Optional first-run sample data
├── engine/
│   ├── dates.ts           # Pure YYYY-MM-DD & Mon–Sun week helpers (local timezone)
│   ├── schedules.ts       # effectiveFrom schedule resolution
│   ├── analytics.ts       # Pure math: daily habit %, daily task %, weekly bars, streaks
│   └── carryForward.ts    # Clone + mark carried_over task logic
├── hooks/
│   ├── useTodayData.ts    # Reactive Dexie queries for active date
│   ├── useTheme.ts        # Dark default + Light mode toggle
│   └── useNotifications.ts# Capacitor local notification scheduler
├── components/
│   ├── layout/            # BottomNav, DateStrip, TopBar
│   ├── habits/            # HabitRow, HabitFormSheet, HoldToDeleteButton
│   ├── tasks/             # TaskRow, CarryForwardBanner
│   └── charts/            # ProgressRing (SVG), WeeklyBarChart, MonthlyHeatmap
├── pages/
│   ├── TodayPage.tsx
│   ├── WeekPage.tsx
│   ├── HistoryPage.tsx
│   └── SettingsPage.tsx
├── types/
│   └── models.ts          # All TypeScript interfaces
├── App.tsx
└── main.tsx
```

## 3. Data Schema (`src/types/models.ts` & Dexie `slate-db`)
Use local date strings (`"YYYY-MM-DD"`) everywhere—never raw UTC ISO strings for day keys.

```ts
export type ScheduleRule =
  | { effectiveFrom: string; type: 'daily' }
  | { effectiveFrom: string; type: 'weekdays'; daysOfWeek: number[] } // 0=Sun..6=Sat
  | { effectiveFrom: string; type: 'weekly_quota'; weeklyTarget: number }; // Mon-Sun

export interface NumericalTarget {
  targetValue: number;
  unit: string;
  step: number;
}

export interface Habit {
  id: string;
  title: string;
  schedules: ScheduleRule[];      // Sorted ascending by effectiveFrom
  target?: NumericalTarget;       // Omitted = binary checkbox
  icon?: string;                  // Optional user-selected emoji/icon
  color?: string;                 // Optional custom accent hex
  createdAt: string;              // YYYY-MM-DD
  archivedAt?: string;            // YYYY-MM-DD
}

export interface HabitLog {
  id: string;                     // `${habitId}_${date}`
  habitId: string;
  date: string;                   // YYYY-MM-DD
  value: number;                  // Binary: 0|1, Weekly Quota: session count (0,1,2..), Numerical: daily total
}

export interface DailyTask {
  id: string;
  title: string;
  date: string;                   // YYYY-MM-DD
  status: 'pending' | 'completed' | 'carried_over';
  rootTaskId: string;             // Equals `id` on original task; points to first origin on copies
  target?: NumericalTarget;
  currentValue?: number;          // Used only if `target` exists
  createdAt: string;
}

export interface AppSettings {
  id: 'default';
  theme: 'dark' | 'light';
  reminderEnabled: boolean;
  reminderTime: string;           // "HH:mm", default "21:30"
}
```

**Dexie Tables (`src/db/database.ts` — database name: `slate-db`):**
- `habits: 'id, archivedAt'`
- `habitLogs: 'id, habitId, date, [habitId+date]'`
- `tasks: 'id, date, status, rootTaskId'`
- `settings: 'id'`

## 4. Non-Negotiable Calculation Invariants (`src/engine/`)
1. **Separated Signals:** Never blend Habits and Tasks into a single combined score. Always compute and display **Habit Consistency** and **Task Execution** separately.
2. **Effective-Dated Schedules:** For any date `D`, resolve a habit's active schedule by selecting the rule with the latest `effectiveFrom <= D`.
   - Weekday schedule edits default `effectiveFrom` to **today**.
   - Weekly quota edits default `effectiveFrom` to **next Monday**.
3. **Fixed-Day Habits (`daily` / `weekdays`):** Count toward a day's Habit Consistency denominator *only* if scheduled on date `D` (and `createdAt <= D`, and not archived before `D`).
4. **Weekly Quota Habits (`weekly_quota`):**
   - Fixed **Mon–Sun** calendar week. Resets every Monday with zero debt rollover.
   - Loggable on any day as an integer session count (`0, 1, 2...`). Does not penalize rest days on the Daily Habit score.
   - Weekly progress = `sum(Mon..Sun values) / weeklyTarget`. Display raw count (`5/4`), cap aggregate percentage at `100%`.
5. **Numerical Targets:** Single daily total per item. `+step` increments `value`; direct tap on the readout opens an inline number input to overwrite. Display raw (`25/20`), cap completion percentage at `100%`.
6. **Task Carry-Forward:** Never auto-move unfinished tasks at midnight.
   - Yesterday's `pending` tasks trigger a dismissible morning banner on Today.
   - "Move to Today" updates yesterday's task to `status: 'carried_over'` (preserving yesterday's denominator) and inserts a new `pending` task on Today with the same `rootTaskId`.

## 5. Mobile UI & Design System Governance
- **Single UI Skill (`ui-ux-pro-max-skill`):** Visual design tokens (palette, typography, spacing, surfaces) are governed by the persisted design system generated via `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` for a mobile-first Habit Tracker. Do not stack conflicting design skills.
- **Icons vs. User Habit Emojis:** Strictly use `lucide-react` SVG icons for all app navigation, buttons, and UI chrome (no emojis in UI chrome). **Exception:** Optional emoji/icon selection is explicitly allowed *only* for user-created custom habits.
- **Viewport & Touch:** Always use `min-h-[100dvh]` (never `h-screen`). Respect safe-area insets. All interactive tap targets `>= 44x44px`.
- **Theme:** Dark mode default + one-tap Light mode toggle in Settings.
- **Numbers:** Use `font-mono tabular-nums` for all percentages, fractions (`3/4`, `25/20`), and counters.
- **Anti-Card Clutter:** Group habit and task rows using clean spacing and `1px` dividers (`divide-y`) instead of heavy boxed cards around every row.
- **Concentric Radii:** Nested rounded elements follow `Inner Radius = Outer Radius - Border - Padding` (never below half the outer radius).
- **Zero-Lag Feedback:** Check-offs and `+step` taps must update state in `<100ms` with subtle `active:scale-[0.98]` and optional Capacitor light haptic. Respect `prefers-reduced-motion`; no slow celebrations or perpetual infinite animations on routine taps.
- **Progressive Disclosure:** "New Habit" sheet asks only for **Title** and **Schedule** (`Every Day` default) upfront. Numerical target, custom icon, and custom color live inside a collapsed *"Customize (Optional)"* section.
- **Destructive Actions:** Deleting a habit requires a **Hold to Confirm** circular progress button.
- **Notifications:** Use deterministic integer ID `1001` in `@capacitor/local-notifications` so editing the evening reminder time cleanly replaces the existing schedule.
