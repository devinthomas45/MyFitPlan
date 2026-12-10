/**
 * Calorie goal suggestion using the Mifflin-St Jeor equation.
 *
 *   BMR  = 10·kg + 6.25·cm − 5·age + s     (s = +5 male, −161 female)
 *   TDEE = BMR × activity multiplier
 *   Goal = TDEE + goal adjustment, floored at a safe minimum
 *
 * If sex is unspecified we use the midpoint of the two constants (−78).
 */
import type { ActivityLevel, FitnessGoal, Profile, Settings } from '@/types/models';
import type { GoalChange } from '@/db';

export const DEFAULT_CALORIE_GOAL = 2000;

export const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** Daily kcal added to maintenance for each goal. */
export const GOAL_ADJUSTMENT: Record<FitnessGoal, number> = {
  lose_fat: -500, // ≈0.45 kg (1 lb) per week
  build_muscle: 300, // lean surplus
  endurance: 200, // fuel extra training volume
  general_fitness: 0,
};

const SEX_CONSTANT = { male: 5, female: -161, unspecified: -78 } as const;

export interface CalorieSuggestion {
  bmr: number;
  tdee: number;
  adjustment: number;
  goal: number;
}

/** Returns null when age, height or weight is missing. */
export function suggestCalorieGoal(profile: Profile | null): CalorieSuggestion | null {
  if (!profile?.age || !profile.heightCm || !profile.weightKg) return null;
  const sex = profile.sex ?? 'unspecified';
  const bmr = 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + SEX_CONSTANT[sex];
  const tdee = bmr * ACTIVITY_MULTIPLIER[profile.activityLevel ?? 'light'];
  const adjustment = GOAL_ADJUSTMENT[profile.goal];
  // Don't suggest very low intakes; also never go below BMR when cutting.
  const floor = Math.max(sex === 'male' ? 1500 : 1200, profile.goal === 'lose_fat' ? bmr : 0);
  const goal = Math.round(Math.max(floor, tdee + adjustment) / 50) * 50;
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), adjustment, goal };
}

/** The goal in effect now: user override, else suggestion, else a default. */
export function effectiveCalorieGoal(profile: Profile | null, settings: Settings): number {
  return settings.calorieGoalOverride ?? suggestCalorieGoal(profile)?.goal ?? DEFAULT_CALORIE_GOAL;
}

/**
 * Goal that applied on `date`, from the goal history (sorted ascending).
 * Dates before the first recorded change use the earliest goal.
 */
export function goalForDate(history: GoalChange[], date: string, fallback: number): number {
  let goal: number | undefined;
  for (const change of history) {
    if (change.effectiveDate <= date) goal = change.goal;
    else break;
  }
  return goal ?? history[0]?.goal ?? fallback;
}
