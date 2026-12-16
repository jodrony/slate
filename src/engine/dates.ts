/**
 * Pure local-timezone date helpers.
 * All day keys use local "YYYY-MM-DD" strings — never raw UTC ISO slices.
 */

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function getTodayDateString(now: Date = new Date()): string {
  return formatLocalDate(now);
}

export function addDays(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatLocalDate(date);
}

export function getYesterday(dateStr: string): string {
  return addDays(dateStr, -1);
}

/**
 * Returns day of week matching JS Date.getDay(): 0 = Sun .. 6 = Sat.
 */
export function getDayOfWeek(dateStr: string): number {
  return parseLocalDate(dateStr).getDay();
}

/**
 * Returns the Monday ("YYYY-MM-DD") of the Mon–Sun calendar week containing `dateStr`.
 */
export function getMondayOfWeek(dateStr: string): string {
  const day = getDayOfWeek(dateStr);
  const offsetToMonday = day === 0 ? -6 : 1 - day;
  return addDays(dateStr, offsetToMonday);
}

/**
 * Returns the 7-day Mon–Sun array of "YYYY-MM-DD" strings for the week containing `dateStr`.
 */
export function getWeekDates(dateStr: string): string[] {
  const monday = getMondayOfWeek(dateStr);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/**
 * Returns the Monday of the next Mon–Sun calendar week strictly after `dateStr`.
 * Used as the default `effectiveFrom` for weekly quota schedule edits.
 */
export function getNextMonday(dateStr: string): string {
  const day = getDayOfWeek(dateStr);
  const daysUntilNextMonday = day === 0 ? 1 : 8 - day;
  return addDays(dateStr, daysUntilNextMonday);
}
