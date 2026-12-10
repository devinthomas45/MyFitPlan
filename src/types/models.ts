/**
 * Core domain models for the app.
 *
 * Conventions:
 * - Weights are ALWAYS stored in kilograms and heights in centimetres.
 *   Conversion to the user's preferred units happens only at the UI edge
 *   (see `src/logic/units.ts`).
 * - Dates without a time component are stored as local `YYYY-MM-DD` strings
 *   ("date keys"); timestamps are ISO-8601 strings.
 */

// ---------------------------------------------------------------------------
// Profile & settings
// ---------------------------------------------------------------------------

export type FitnessGoal = 'lose_fat' | 'build_muscle' | 'general_fitness' | 'endurance';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type EquipmentAccess = 'none' | 'dumbbells' | 'full_gym';
export type SessionLength = 20 | 30 | 45 | 60;
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type Sex = 'male' | 'female' | 'unspecified';

/** 0 = Sunday … 6 = Saturday (matches `Date.prototype.getDay`). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Profile {
  goal: FitnessGoal;
  /** The weekdays the user trains on. Its length is the "days per week". */
  trainingDays: Weekday[];
  sessionMinutes: SessionLength;
  level: ExperienceLevel;
  equipment: EquipmentAccess;
  // Optional body data used only for the calorie suggestion.
  sex?: Sex;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  activityLevel?: ActivityLevel;
}

export type WeightUnit = 'kg' | 'lbs';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface Settings {
  weightUnit: WeightUnit;
  theme: ThemePreference;
  /** When set, overrides the calorie goal suggested from the profile. */
  calorieGoalOverride: number | null;
}

// ---------------------------------------------------------------------------
// Exercise library
// ---------------------------------------------------------------------------

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'full_body'
  | 'cardio';

/** The minimum equipment an exercise needs. */
export type ExerciseEquipment = 'bodyweight' | 'dumbbells' | 'gym';

/**
 * Movement pattern – the generator fills "slots" in a day template by
 * pattern, so a day always gets a balanced mix of movements.
 */
export type MovementPattern =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'calf'
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'chest_iso'
  | 'shoulder_iso'
  | 'biceps'
  | 'triceps'
  | 'core'
  | 'conditioning';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: ExerciseEquipment;
  pattern: MovementPattern;
  /** Multi-joint lifts get more rest and slightly lower reps. */
  compound: boolean;
  /** 'time' exercises (planks, intervals) use seconds instead of reps. */
  measure: 'reps' | 'time';
  /** Whether a load (weight) is normally tracked. */
  weighted: boolean;
  instructions: string;
}

// ---------------------------------------------------------------------------
// Weekly plan
// ---------------------------------------------------------------------------

export type DayFocus = 'full_body' | 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'recovery';

export interface PlanExercise {
  /** Unique id of this slot within the plan (an exercise can appear twice). */
  id: string;
  exerciseId: string;
  sets: number;
  /** Target reps, or seconds when the exercise's `measure` is 'time'. */
  reps: number;
  restSec: number;
}

export interface PlanDay {
  id: string;
  weekday: Weekday;
  name: string;
  focus: DayFocus;
  exercises: PlanExercise[];
}

export interface WeeklyPlan {
  createdAt: string;
  days: PlanDay[];
}

// ---------------------------------------------------------------------------
// Workout logging
// ---------------------------------------------------------------------------

export interface LoggedSet {
  setNumber: number;
  reps: number;
  /** Kilograms; 0 for bodyweight / unweighted. */
  weightKg: number;
  completed: boolean;
}

export interface LoggedExercise {
  exerciseId: string;
  sets: LoggedSet[];
}

export interface WorkoutSession {
  id: number;
  /** Name of the plan day (e.g. "Push A") at the time of the workout. */
  name: string;
  startedAt: string;
  finishedAt: string;
  durationSec: number;
  note: string | null;
  exercises: LoggedExercise[];
}

/** Lightweight row for the history list. */
export interface WorkoutSummary {
  id: number;
  name: string;
  startedAt: string;
  durationSec: number;
  exerciseCount: number;
  completedSets: number;
  volumeKg: number;
}

/** An in-progress workout, persisted so it survives the app being closed. */
export interface WorkoutDraft {
  planDayId: string;
  name: string;
  startedAt: string;
  exercises: (LoggedExercise & { restSec: number; targetReps: number })[];
}

// ---------------------------------------------------------------------------
// Calories
// ---------------------------------------------------------------------------

export interface CalorieEntry {
  id: number;
  /** Local date key, `YYYY-MM-DD`. */
  date: string;
  calories: number;
  label: string | null;
  createdAt: string;
}

export interface DailyCalories {
  date: string;
  total: number;
  goal: number;
}
