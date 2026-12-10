/**
 * Pure, immutable edit operations on a WeeklyPlan. Screens call these and
 * then persist the result with `savePlan`, so every edit is one easy-to-test
 * function and the UI never mutates plan objects in place.
 */
import { EXERCISES, getExercise, isExerciseAvailable } from '@/data/exercises';
import type {
  Exercise,
  PlanDay,
  PlanExercise,
  Profile,
  WeeklyPlan,
  Weekday,
} from '@/types/models';
import { WEEK_ORDER } from './dates';
import { makeId } from './id';
import { candidatesFor, prescribe } from './planGenerator';

/** Applies `fn` to the day with `dayId`, leaving other days untouched. */
function updateDay(plan: WeeklyPlan, dayId: string, fn: (d: PlanDay) => PlanDay): WeeklyPlan {
  return { ...plan, days: plan.days.map((d) => (d.id === dayId ? fn(d) : d)) };
}

export function findDay(plan: WeeklyPlan | null, dayId: string): PlanDay | undefined {
  return plan?.days.find((d) => d.id === dayId);
}

export function dayForWeekday(plan: WeeklyPlan | null, weekday: Weekday): PlanDay | undefined {
  return plan?.days.find((d) => d.weekday === weekday);
}

/** Days sorted in week order (Monday first). */
export function sortedDays(plan: WeeklyPlan): PlanDay[] {
  return [...plan.days].sort((a, b) => WEEK_ORDER.indexOf(a.weekday) - WEEK_ORDER.indexOf(b.weekday));
}

// ---- Exercise slots ------------------------------------------------------

export function addExercise(
  plan: WeeklyPlan,
  dayId: string,
  exerciseId: string,
  profile: Pick<Profile, 'goal' | 'level'>,
): WeeklyPlan {
  const slot: PlanExercise = {
    id: makeId('slot'),
    exerciseId,
    ...prescribe(getExercise(exerciseId), profile),
  };
  return updateDay(plan, dayId, (d) => ({ ...d, exercises: [...d.exercises, slot] }));
}

export function removeExercise(plan: WeeklyPlan, dayId: string, slotId: string): WeeklyPlan {
  return updateDay(plan, dayId, (d) => ({
    ...d,
    exercises: d.exercises.filter((s) => s.id !== slotId),
  }));
}

/**
 * Replaces the exercise in a slot. Sets/reps/rest are re-prescribed because
 * the new exercise may be timed vs reps-based or compound vs isolation.
 */
export function swapExercise(
  plan: WeeklyPlan,
  dayId: string,
  slotId: string,
  exerciseId: string,
  profile: Pick<Profile, 'goal' | 'level'>,
): WeeklyPlan {
  return updateDay(plan, dayId, (d) => ({
    ...d,
    exercises: d.exercises.map((s) =>
      s.id === slotId ? { ...s, exerciseId, ...prescribe(getExercise(exerciseId), profile) } : s,
    ),
  }));
}

/** Moves a slot up (-1) or down (+1) within its day. */
export function moveExercise(
  plan: WeeklyPlan,
  dayId: string,
  slotId: string,
  direction: -1 | 1,
): WeeklyPlan {
  return updateDay(plan, dayId, (d) => {
    const i = d.exercises.findIndex((s) => s.id === slotId);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= d.exercises.length) return d;
    const exercises = [...d.exercises];
    [exercises[i], exercises[j]] = [exercises[j], exercises[i]];
    return { ...d, exercises };
  });
}

export function updateSlot(
  plan: WeeklyPlan,
  dayId: string,
  slotId: string,
  patch: Partial<Pick<PlanExercise, 'sets' | 'reps' | 'restSec'>>,
): WeeklyPlan {
  return updateDay(plan, dayId, (d) => ({
    ...d,
    exercises: d.exercises.map((s) => (s.id === slotId ? { ...s, ...patch } : s)),
  }));
}

// ---- Days -----------------------------------------------------------------

/**
 * Moves a training day to another weekday. If another day already occupies
 * that weekday the two swap places, so there's never more than one per day.
 */
export function moveDay(plan: WeeklyPlan, dayId: string, weekday: Weekday): WeeklyPlan {
  const day = findDay(plan, dayId);
  if (!day || day.weekday === weekday) return plan;
  const from = day.weekday;
  return {
    ...plan,
    days: plan.days.map((d) => {
      if (d.id === dayId) return { ...d, weekday };
      if (d.weekday === weekday) return { ...d, weekday: from };
      return d;
    }),
  };
}

export function renameDay(plan: WeeklyPlan, dayId: string, name: string): WeeklyPlan {
  const trimmed = name.trim();
  return trimmed ? updateDay(plan, dayId, (d) => ({ ...d, name: trimmed })) : plan;
}

// ---- Exercise suggestions -------------------------------------------------

/**
 * Alternatives for a swap: same movement pattern first, then same muscle
 * group, limited to what the user's equipment allows.
 */
export function swapSuggestions(
  exerciseId: string,
  equipment: Profile['equipment'],
): Exercise[] {
  const current = getExercise(exerciseId);
  // Same pattern, ordered by the user's best equipment (as the generator does).
  const samePattern = candidatesFor(current.pattern, { equipment, level: 'advanced' }).filter(
    (e) => e.id !== exerciseId,
  );
  const sameMuscle = EXERCISES.filter(
    (e) =>
      e.id !== exerciseId &&
      e.pattern !== current.pattern &&
      e.muscleGroup === current.muscleGroup &&
      isExerciseAvailable(e, equipment),
  );
  return [...samePattern, ...sameMuscle];
}

/** Free-text + muscle filter for the exercise picker. */
export function searchExercises(
  query: string,
  muscle: Exercise['muscleGroup'] | 'all',
  equipment: Profile['equipment'] | 'any',
): Exercise[] {
  const q = query.trim().toLowerCase();
  return EXERCISES.filter(
    (e) =>
      (muscle === 'all' || e.muscleGroup === muscle) &&
      (equipment === 'any' || isExerciseAvailable(e, equipment)) &&
      (!q || e.name.toLowerCase().includes(q) || e.muscleGroup.includes(q)),
  );
}

/** "3 × 10" or "3 × 30s" for timed exercises. */
export function formatPrescription(slot: Pick<PlanExercise, 'exerciseId' | 'sets' | 'reps'>): string {
  const timed = getExercise(slot.exerciseId).measure === 'time';
  return `${slot.sets} × ${slot.reps}${timed ? 's' : ''}`;
}
