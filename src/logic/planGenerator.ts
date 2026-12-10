/**
 * Rule-based weekly plan generator (no AI / network needed).
 *
 * Pipeline:
 *   1. chooseSplit()      days/week (+ goal & level) -> a focus per training day
 *   2. DAY_TEMPLATES      each focus -> ordered list of movement-pattern "slots"
 *   3. pickExercise()     each slot -> a concrete exercise the user's equipment allows
 *   4. prescribe()        sets / reps / rest from experience level and goal
 *   5. fitToSessionLength keep adding slots while the estimated time fits
 */
import { exercisesForEquipment, getExercise } from '@/data/exercises';
import type {
  DayFocus,
  EquipmentAccess,
  Exercise,
  ExerciseEquipment,
  FitnessGoal,
  MovementPattern,
  PlanDay,
  PlanExercise,
  Profile,
  WeeklyPlan,
  Weekday,
} from '@/types/models';
import { WEEK_ORDER } from './dates';
import { makeId } from './id';

// ---------------------------------------------------------------------------
// 1. Split selection
// ---------------------------------------------------------------------------

/**
 * 1–2 days: full body · 3 days: full body, or push/pull/legs for experienced
 * muscle-builders · 4 days: upper/lower · 5–6 days: push/pull/legs ·
 * 7 days: PPL ×2 plus an active-recovery day.
 */
export function chooseSplit(
  daysPerWeek: number,
  goal: FitnessGoal,
  level: Profile['level'],
): DayFocus[] {
  const n = Math.min(7, Math.max(1, Math.round(daysPerWeek)));
  const ppl: DayFocus[] = ['push', 'pull', 'legs'];
  switch (n) {
    case 1:
    case 2:
      return Array(n).fill('full_body');
    case 3:
      return goal === 'build_muscle' && level !== 'beginner' ? ppl : Array(3).fill('full_body');
    case 4:
      return ['upper', 'lower', 'upper', 'lower'];
    case 5:
      return [...ppl, 'push', 'pull'];
    case 6:
      return [...ppl, ...ppl];
    default:
      return [...ppl, ...ppl, 'recovery'];
  }
}

const FOCUS_LABEL: Record<DayFocus, string> = {
  full_body: 'Full Body',
  upper: 'Upper Body',
  lower: 'Lower Body',
  push: 'Push',
  pull: 'Pull',
  legs: 'Legs',
  recovery: 'Active Recovery',
};

export function focusLabel(focus: DayFocus): string {
  return FOCUS_LABEL[focus];
}

/** Suggested spread of training days for a given count (Monday-first). */
export function suggestTrainingDays(count: number): Weekday[] {
  const presets: Record<number, Weekday[]> = {
    1: [1],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 5, 6],
    6: [1, 2, 3, 4, 5, 6],
    7: [1, 2, 3, 4, 5, 6, 0],
  };
  return presets[Math.min(7, Math.max(1, count))];
}

// ---------------------------------------------------------------------------
// 2. Day templates – slots in priority order. Earlier slots are kept when the
//    session is short, so the big compound movements always come first.
// ---------------------------------------------------------------------------

export const DAY_TEMPLATES: Record<DayFocus, MovementPattern[]> = {
  full_body: [
    'squat', 'horizontal_push', 'horizontal_pull', 'hinge', 'vertical_push',
    'vertical_pull', 'lunge', 'core', 'biceps', 'triceps',
  ],
  upper: [
    'horizontal_push', 'horizontal_pull', 'vertical_push', 'vertical_pull',
    'shoulder_iso', 'biceps', 'triceps', 'chest_iso', 'core',
  ],
  lower: ['squat', 'hinge', 'lunge', 'calf', 'core', 'hinge', 'core'],
  push: [
    'horizontal_push', 'vertical_push', 'horizontal_push', 'shoulder_iso',
    'triceps', 'chest_iso', 'triceps', 'core',
  ],
  pull: [
    'vertical_pull', 'horizontal_pull', 'horizontal_pull', 'shoulder_iso',
    'biceps', 'hinge', 'biceps', 'core',
  ],
  legs: ['squat', 'hinge', 'lunge', 'calf', 'squat', 'core', 'core'],
  recovery: ['conditioning', 'core', 'hinge', 'core', 'conditioning', 'lunge'],
};

/** Goals that benefit from a conditioning finisher at the end of each day. */
const FINISHER_GOALS: FitnessGoal[] = ['lose_fat', 'endurance'];

// ---------------------------------------------------------------------------
// 3. Exercise selection
// ---------------------------------------------------------------------------

/** Prefer the "best" equipment the user has (barbells/machines in a gym). */
const EQUIPMENT_PREFERENCE: Record<EquipmentAccess, ExerciseEquipment[]> = {
  none: ['bodyweight'],
  dumbbells: ['dumbbells', 'bodyweight'],
  full_gym: ['gym', 'dumbbells', 'bodyweight'],
};

/** Plyometric / advanced moves held back from beginners when alternatives exist. */
const ADVANCED_ONLY = new Set(['jump-squat', 'decline-push-up', 'burpee', 'pull-up', 'chin-up']);

export function candidatesFor(
  pattern: MovementPattern,
  profile: Pick<Profile, 'equipment' | 'level'>,
): Exercise[] {
  const pool = exercisesForEquipment(profile.equipment).filter((e) => e.pattern === pattern);
  const order = EQUIPMENT_PREFERENCE[profile.equipment];
  const sorted = [...pool].sort((a, b) => order.indexOf(a.equipment) - order.indexOf(b.equipment));
  if (profile.level === 'beginner') {
    const easy = sorted.filter((e) => !ADVANCED_ONLY.has(e.id));
    if (easy.length) return easy;
  }
  return sorted;
}

/**
 * Picks an exercise for a slot. `variant` (0 for "A" days, 1 for "B"…) rotates
 * the choice so repeated day types aren't identical, and `used` prevents the
 * same exercise appearing twice in one day.
 */
function pickExercise(
  pattern: MovementPattern,
  profile: Profile,
  variant: number,
  used: Set<string>,
): Exercise | null {
  const options = candidatesFor(pattern, profile).filter((e) => !used.has(e.id));
  if (!options.length) return null;
  return options[variant % options.length];
}

// ---------------------------------------------------------------------------
// 4. Prescription (sets / reps / rest)
// ---------------------------------------------------------------------------

interface Prescription {
  sets: number;
  reps: number;
  restSec: number;
}

/** [compound, isolation] rep targets per goal. */
const REPS_BY_GOAL: Record<FitnessGoal, [number, number]> = {
  build_muscle: [8, 12],
  general_fitness: [10, 12],
  lose_fat: [12, 15],
  endurance: [15, 20],
};

/** [compound, isolation] rest in seconds per goal. */
const REST_BY_GOAL: Record<FitnessGoal, [number, number]> = {
  build_muscle: [90, 60],
  general_fitness: [75, 60],
  lose_fat: [60, 45],
  endurance: [45, 30],
};

/** [compound, isolation] sets per experience level. */
const SETS_BY_LEVEL: Record<Profile['level'], [number, number]> = {
  beginner: [3, 2],
  intermediate: [3, 3],
  advanced: [4, 3],
};

/** Seconds of work for timed exercises per level. */
const HOLD_BY_LEVEL: Record<Profile['level'], number> = {
  beginner: 20,
  intermediate: 30,
  advanced: 45,
};

const LOWER_BODY: MovementPattern[] = ['squat', 'hinge', 'lunge', 'calf'];

/** Sensible sets/reps/rest for an exercise given the user's profile. */
export function prescribe(
  exercise: Exercise,
  profile: Pick<Profile, 'goal' | 'level'>,
): Prescription {
  const { goal, level } = profile;
  const idx = exercise.compound ? 0 : 1;
  let sets = SETS_BY_LEVEL[level][idx];
  let reps = REPS_BY_GOAL[goal][idx];
  let restSec = REST_BY_GOAL[goal][idx];

  if (exercise.measure === 'time') {
    // Holds and intervals: reps field = seconds of work.
    reps = HOLD_BY_LEVEL[level] + (goal === 'endurance' || goal === 'lose_fat' ? 10 : 0);
    restSec = exercise.pattern === 'conditioning' ? 30 : 45;
    return { sets, reps, restSec };
  }

  if (exercise.pattern === 'conditioning') {
    // Explosive full-body moves: moderate reps, short rest.
    return { sets, reps: level === 'beginner' ? 8 : 12, restSec: 45 };
  }

  if (level === 'advanced' && goal === 'build_muscle' && exercise.compound && exercise.weighted) {
    reps = 6; // heavier work for experienced lifters
    restSec += 30;
  }
  if (!exercise.weighted && LOWER_BODY.includes(exercise.pattern)) {
    // Unloaded leg work needs more reps to be challenging; round to a tidy 5.
    reps = Math.round((reps + 4) / 5) * 5;
  }
  if (exercise.pattern === 'lunge') reps = Math.max(reps, 8); // reps are per leg
  if (level === 'beginner') restSec += 15;

  return { sets: Math.max(1, sets), reps, restSec };
}

// ---------------------------------------------------------------------------
// 5. Session length
// ---------------------------------------------------------------------------

/** Average seconds to perform one set of a reps-based exercise. */
const SECONDS_PER_REP = 3;
/** Setup / walking between exercises. */
const TRANSITION_SEC = 60;
/** Warm-up time reserved at the start of each session. */
const WARMUP_SEC = 240;

/** Estimated seconds one plan slot takes, including rests between sets. */
export function estimateSlotSeconds(slot: Pick<PlanExercise, 'exerciseId' | 'sets' | 'reps' | 'restSec'>): number {
  const ex = getExercise(slot.exerciseId);
  const work = ex.measure === 'time' ? slot.reps : slot.reps * SECONDS_PER_REP;
  return slot.sets * work + (slot.sets - 1) * slot.restSec + TRANSITION_SEC;
}

/** Estimated minutes for a whole day, including the warm-up. */
export function estimateDayMinutes(day: Pick<PlanDay, 'exercises'>): number {
  const sec = day.exercises.reduce((sum, s) => sum + estimateSlotSeconds(s), WARMUP_SEC);
  return Math.round(sec / 60);
}

const MIN_EXERCISES = 3;

// ---------------------------------------------------------------------------
// Putting it together
// ---------------------------------------------------------------------------

/**
 * Builds one day's exercise list for a focus, sized to the session length.
 * Slots are taken in template order; a slot that doesn't fit the remaining
 * time is skipped (a later, cheaper slot may still fit). The first
 * MIN_EXERCISES slots are always kept, even in very short sessions.
 */
export function buildDay(focus: DayFocus, profile: Profile, variant: number): PlanExercise[] {
  const wantsFinisher = FINISHER_GOALS.includes(profile.goal) && focus !== 'recovery';
  // Reserve ~4 min for the conditioning finisher so it isn't squeezed out.
  const budget = profile.sessionMinutes * 60 - WARMUP_SEC - (wantsFinisher ? 240 : 0);

  const used = new Set<string>();
  // How often each pattern has been used today, so a repeated slot
  // (e.g. a second 'horizontal_push') picks a different variation.
  const repeats: Partial<Record<MovementPattern, number>> = {};
  const slots: PlanExercise[] = [];
  let elapsed = 0;

  const add = (pattern: MovementPattern, force: boolean) => {
    const rep = repeats[pattern] ?? 0;
    const ex = pickExercise(pattern, profile, variant + rep, used);
    if (!ex) return; // no equipment-compatible option for this pattern
    const slot: PlanExercise = { id: makeId('slot'), exerciseId: ex.id, ...prescribe(ex, profile) };
    const cost = estimateSlotSeconds(slot);
    if (!force && elapsed + cost > budget) return;
    repeats[pattern] = rep + 1;
    used.add(ex.id);
    slots.push(slot);
    elapsed += cost;
  };

  for (const pattern of DAY_TEMPLATES[focus]) {
    add(pattern, slots.length < MIN_EXERCISES);
  }
  if (wantsFinisher) add('conditioning', true);
  return slots;
}

/** Generates a complete weekly plan from the profile. */
export function generatePlan(profile: Profile): WeeklyPlan {
  // Order training days Monday-first so "Day A" is early in the week.
  const weekdays = WEEK_ORDER.filter((d) => profile.trainingDays.includes(d));
  const split = chooseSplit(weekdays.length, profile.goal, profile.level);

  // Count focuses to decide whether days need A/B/C suffixes.
  const totals: Partial<Record<DayFocus, number>> = {};
  split.forEach((f) => (totals[f] = (totals[f] ?? 0) + 1));
  const seen: Partial<Record<DayFocus, number>> = {};

  const days: PlanDay[] = split.map((focus, i) => {
    const variant = seen[focus] ?? 0;
    seen[focus] = variant + 1;
    const suffix = (totals[focus] ?? 0) > 1 ? ` ${String.fromCharCode(65 + variant)}` : '';
    return {
      id: makeId('day'),
      weekday: weekdays[i],
      name: FOCUS_LABEL[focus] + suffix,
      focus,
      exercises: buildDay(focus, profile, variant),
    };
  });

  return { createdAt: new Date().toISOString(), days };
}
