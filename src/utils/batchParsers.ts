import type { HabitDraftInput } from '../hooks/useTodayData';

export interface ParsedBatchHabit {
  key: string;
  draft: HabitDraftInput;
  summary: string;
}

function cleanPhrase(raw: string): string {
  return raw
    .replace(/^[\s*\u2022-]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseBatchTaskTitles(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map(cleanPhrase)
    .filter((entry) => entry.length > 0);
}

function inferStep(targetValue: number, unit: string): number {
  const lower = unit.toLowerCase();
  if (lower.startsWith('min') || lower.startsWith('sec')) {
    if (targetValue >= 60) return 15;
    if (targetValue >= 20) return 5;
    return 1;
  }
  if (lower.startsWith('page')) {
    return targetValue >= 20 ? 5 : 1;
  }
  if (lower === 'steps' || targetValue >= 1000) {
    return 1000;
  }
  if (lower === 'ml' && targetValue >= 500) {
    return 250;
  }
  if (targetValue >= 50) return 10;
  if (targetValue >= 20) return 5;
  return 1;
}

export function parseBatchHabits(
  raw: string,
  effectiveFrom: string,
  weekStart: string
): ParsedBatchHabit[] {
  const entries = raw
    .split(/[\n,]+/)
    .map(cleanPhrase)
    .filter((entry) => entry.length > 0);

  return entries.map((entry, idx) => {
    // Weekly quota pattern: e.g. "Gym 4x/week", "Workout 3x/wk", "Run 4/week"
    const weeklyMatch = entry.match(
      /^(.*?)\s+(\d+)\s*(?:x\s*\/\s*w(?:ee)?k|\/\s*w(?:ee)?k|x\s+weekly|per\s+week)\s*$/i
    );
    if (weeklyMatch) {
      const title = cleanPhrase(weeklyMatch[1]) || 'Habit';
      const weeklyTarget = Math.max(
        1,
        Math.min(14, Number.parseInt(weeklyMatch[2], 10) || 1)
      );
      return {
        key: `${idx}:${title}:${weeklyTarget}w`,
        draft: {
          title,
          scheduleRule: {
            effectiveFrom: weekStart,
            type: 'weekly_quota',
            weeklyTarget,
          },
        },
        summary: `${weeklyTarget}x/wk`,
      };
    }

    // Numerical target pattern at end: e.g. "Drink water 8 glasses", "Read 20 pages", "Study 60 min"
    const targetMatch = entry.match(
      /^(.*?)\s+(\d+(?:\.\d+)?)\s+([a-zA-Z][a-zA-Z0-9-]{0,18})\s*$/
    );
    if (targetMatch) {
      const title = cleanPhrase(targetMatch[1]);
      const parsedVal = Number.parseFloat(targetMatch[2]);
      const unit = targetMatch[3].trim();
      if (title.length > 0 && Number.isFinite(parsedVal) && parsedVal > 0) {
        const targetValue = Math.max(1, Math.round(parsedVal * 100) / 100);
        const step = inferStep(targetValue, unit);
        return {
          key: `${idx}:${title}:${targetValue}:${unit}`,
          draft: {
            title,
            scheduleRule: { effectiveFrom, type: 'daily' },
            target: { targetValue, unit, step },
          },
          summary: `${targetValue} ${unit}`,
        };
      }
    }

    return {
      key: `${idx}:${entry}`,
      draft: {
        title: entry,
        scheduleRule: { effectiveFrom, type: 'daily' },
      },
      summary: 'Daily',
    };
  });
}

export function extractEmojiGrapheme(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: 'grapheme',
    });
    const segments = Array.from(segmenter.segment(trimmed))
      .map((s) => s.segment.trim())
      .filter((s) => s.length > 0);
    return segments[segments.length - 1] ?? '';
  }
  const chars = Array.from(trimmed).filter((c) => c.trim().length > 0);
  return chars[chars.length - 1] ?? '';
}
