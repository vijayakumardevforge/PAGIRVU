import { AppLanguage, getAppLanguage, trText } from '../context/LanguageContext';
import { MealCategory } from '../types';
import { getIstClockParts, getIstDateStr, getServerNow } from './serverTime';

export interface MealWindowSpec {
  value: MealCategory;
  label: string;
  shortLabel: string;
  windowLabel: string;
  /** Minute of day (0..1439) in IST after which today's meal window has already passed. */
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
    windowLabel: 'Anytime (No time limit)',
    cutoffMinutes: null,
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

export function getMealWindows(lang: AppLanguage = getAppLanguage()): MealWindowSpec[] {
  if (lang !== 'ta') return MEAL_WINDOWS;
  return [
    {
      value: 'BREAKFAST',
      label: trText('Breakfast', 'காலை உணவு'),
      shortLabel: trText('Breakfast', 'காலை உணவு'),
      windowLabel: '6:00 AM – 11:00 AM',
      cutoffMinutes: 11 * 60,
    },
    {
      value: 'LUNCH',
      label: trText('Lunch', 'மதிய உணவு'),
      shortLabel: trText('Lunch', 'மதிய உணவு'),
      windowLabel: '11:30 AM – 4:00 PM',
      cutoffMinutes: 16 * 60,
    },
    {
      value: 'SNACKS',
      label: trText('Snacks', 'சிற்றுண்டி'),
      shortLabel: trText('Snacks', 'சிற்றுண்டி'),
      windowLabel: trText('Anytime (No time limit)', 'எந்த நேரமும் (நேர வரம்பு இல்லை)'),
      cutoffMinutes: null,
    },
    {
      value: 'DINNER',
      label: trText('Dinner', 'இரவு உணவு'),
      shortLabel: trText('Dinner', 'இரவு உணவு'),
      windowLabel: '6:30 PM – 11:30 PM',
      cutoffMinutes: 23 * 60 + 30,
    },
    {
      value: 'ALL_MEALS',
      label: trText('All Meals / Mixed', 'அனைத்து வேளை / கலவை உணவு'),
      shortLabel: trText('All Meals', 'அனைத்து வேளை'),
      windowLabel: trText('Flexible / All Day', 'நாள்பூராவும் நெகிழ்வான நேரம்'),
      cutoffMinutes: null,
    },
  ];
}

export function getMealWindowSpec(
  category: MealCategory,
  lang: AppLanguage = getAppLanguage(),
): MealWindowSpec {
  const list = getMealWindows(lang);
  return list.find((m) => m.value === category) ?? list[1];
}

export function isSameLocalDate(dateStr?: string | null, now: Date = getServerNow()): boolean {
  if (!dateStr) return false;
  return dateStr.trim().slice(0, 10) === getIstDateStr(now);
}

/**
 * Returns true if the requested or donated meal window for the given date
 * has already passed relative to backend-synced Indian Standard Time (IST / Asia/Kolkata).
 */
export function isMealSlotPassedForDate(
  category: MealCategory,
  targetDateStr?: string | null,
  now: Date = getServerNow(),
): boolean {
  if (!targetDateStr) return false;
  const datePart = targetDateStr.trim().slice(0, 10);
  const ist = getIstClockParts(now);

  if (datePart > ist.dateStr) return false;
  if (datePart < ist.dateStr) return true;

  const spec = getMealWindowSpec(category);
  if (spec.cutoffMinutes === null) return false;

  return ist.totalMinutes >= spec.cutoffMinutes;
}

export function getDefaultAvailableMealForDate(
  targetDateStr?: string | null,
  now: Date = getServerNow(),
): MealCategory {
  const firstOpenTimedMeal = MEAL_WINDOWS.find(
    (m) => m.cutoffMinutes !== null && !isMealSlotPassedForDate(m.value, targetDateStr, now),
  );
  if (firstOpenTimedMeal) return firstOpenTimedMeal.value;
  const firstOpen = MEAL_WINDOWS.find(
    (m) => !isMealSlotPassedForDate(m.value, targetDateStr, now),
  );
  return firstOpen?.value ?? 'ALL_MEALS';
}
