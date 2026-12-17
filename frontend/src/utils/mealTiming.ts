import { MealCategory } from '../types';
import { toDateInputValue } from './format';

export interface MealWindowSpec {
  value: MealCategory;
  label: string;
  shortLabel: string;
  windowLabel: string;
  /** Minute of day (0..1439) after which today's meal window has already passed. */
  cutoffMinutes: number | null;
}

export const MEAL_WINDOWS: MealWindowSpec[] = [
  {
    value: 'BREAKFAST',
    label: 'Breakfast',
    shortLabel: 'Breakfast',
    windowLabel: '6:00 AM – 11:00 AM',
    cutoffMinutes: 11 * 60,
  },
  {
    value: 'LUNCH',
    label: 'Lunch',
    shortLabel: 'Lunch',
    windowLabel: '11:30 AM – 4:00 PM',
    cutoffMinutes: 16 * 60,
  },
  {
    value: 'SNACKS',
    label: 'Snacks',
    shortLabel: 'Snacks',
    windowLabel: '3:30 PM – 7:30 PM',
    cutoffMinutes: 19 * 60 + 30,
  },
  {
    value: 'DINNER',
    label: 'Dinner',
    shortLabel: 'Dinner',
    windowLabel: '6:30 PM – 11:30 PM',
    cutoffMinutes: 23 * 60 + 30,
  },
  {
    value: 'ALL_MEALS',
    label: 'All Meals / Mixed',
    shortLabel: 'All Meals',
    windowLabel: 'Flexible / All Day',
    cutoffMinutes: null,
  },
];

export function getMealWindowSpec(category: MealCategory): MealWindowSpec {
  return MEAL_WINDOWS.find((m) => m.value === category) ?? MEAL_WINDOWS[1];
}

export function isSameLocalDate(dateStr?: string | null, now: Date = new Date()): boolean {
  if (!dateStr) return false;
  return dateStr.trim().slice(0, 10) === toDateInputValue(now);
}

/**
 * Returns true if the requested or donated meal window for the given date
 * has already passed relative to the current time (only applies to today or past dates;
 * tomorrow or future dates always return false).
 */
export function isMealSlotPassedForDate(
  category: MealCategory,
  targetDateStr?: string | null,
  now: Date = new Date(),
): boolean {
  if (!targetDateStr) return false;
  const datePart = targetDateStr.trim().slice(0, 10);
  const todayPart = toDateInputValue(now);

  if (datePart > todayPart) return false;
  if (datePart < todayPart) return true;

  const spec = getMealWindowSpec(category);
  if (spec.cutoffMinutes === null) return false;

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= spec.cutoffMinutes;
}

export function getDefaultAvailableMealForDate(
  targetDateStr?: string | null,
  now: Date = new Date(),
): MealCategory {
  const firstOpen = MEAL_WINDOWS.find(
    (m) => !isMealSlotPassedForDate(m.value, targetDateStr, now),
  );
  return firstOpen?.value ?? 'ALL_MEALS';
}
