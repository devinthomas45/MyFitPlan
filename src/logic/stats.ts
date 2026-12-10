/**
 * Aggregations that turn stored rows into chart-ready series. Pure functions
 * so the numbers behind every chart are unit-tested.
 */
import type { GoalChange } from '@/db';
import type { WeightUnit } from '@/types/models';
import { goalForDate } from './calories';
import { addDays, dateRange, formatShortDate, startOfWeek, toDateKey } from './dates';
import { kgToDisplay } from './units';

export interface WeekCount {
  weekStart: string; // Monday date key
  label: string; // "12/7"
  count: number;
}

/** Workouts per week for the last `weeks` weeks (oldest first, zeros included). */
export function workoutsPerWeek(startTimes: string[], weeks: number, today: string): WeekCount[] {
  const thisWeek = startOfWeek(today);
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const weekStart = addDays(thisWeek, -7 * (weeks - 1 - i));
    return { weekStart, label: formatShortDate(weekStart), count: 0 };
  });
  const index = new Map(buckets.map((b, i) => [b.weekStart, i]));
  for (const iso of startTimes) {
    const i = index.get(startOfWeek(toDateKey(new Date(iso))));
    if (i !== undefined) buckets[i].count++;
  }
  return buckets;
}

export interface CaloriePoint {
  date: string;
  total: number;
  goal: number;
}

/**
 * Daily calories vs the goal in effect that day, for the last `days` days.
 * Days with nothing logged are omitted – an unlogged day is unknown, not 0.
 */
export function caloriesVsGoal(
  totals: Record<string, number>,
  goals: GoalChange[],
  currentGoal: number,
  days: number,
  today: string,
): CaloriePoint[] {
  return dateRange(addDays(today, -(days - 1)), today)
    .filter((d) => totals[d] !== undefined)
    .map((d) => ({
      date: d,
      total: totals[d],
      goal: d === today ? currentGoal : goalForDate(goals, d, currentGoal),
    }));
}

export interface CalorieSummary {
  loggedDays: number;
  average: number;
  daysWithinGoal: number;
}

export function summarizeCalories(points: CaloriePoint[]): CalorieSummary {
  const n = points.length;
  return {
    loggedDays: n,
    average: n ? Math.round(points.reduce((s, p) => s + p.total, 0) / n) : 0,
    daysWithinGoal: points.filter((p) => p.total <= p.goal).length,
  };
}

export interface StrengthPoint {
  date: string;
  value: number; // display units
}

/** Max weight per workout converted to display units, oldest first. */
export function strengthSeries(
  history: { startedAt: string; maxKg: number }[],
  unit: WeightUnit,
): StrengthPoint[] {
  return history.map((h) => ({ date: toDateKey(new Date(h.startedAt)), value: kgToDisplay(h.maxKg, unit) }));
}

/** Rounds a max value up to a tidy axis ceiling (e.g. 2730 -> 3000, 47 -> 50). */
export function niceCeiling(max: number): number {
  if (max <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const steps = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const step = steps.find((s) => s * magnitude >= max) ?? 10;
  return step * magnitude;
}

/**
 * Number of y-axis sections that gives tidy tick steps (1, 2, 2.5 or 5 × 10^k)
 * for an axis from 0 to `max` – e.g. 30 -> 3 (step 10), 4000 -> 4 (step 1000).
 */
export function tidySections(max: number): number {
  const isTidy = (step: number) => {
    const m = step / 10 ** Math.floor(Math.log10(step));
    return [1, 2, 2.5, 5].some((t) => Math.abs(m - t) < 1e-9);
  };
  return [4, 5, 3, 6, 2].find((n) => isTidy(max / n)) ?? 4;
}
