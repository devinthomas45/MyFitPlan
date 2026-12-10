/**
 * Pure logic for an in-progress workout: building a draft from a plan day,
 * editing sets, and turning the draft into a saved session.
 */
import { getExercise } from '@/data/exercises';
import type { PreviousPerformance } from '@/db';
import type { LoggedSet, PlanDay, WeightUnit, WorkoutDraft, WorkoutSession } from '@/types/models';
import { formatWeight, kgToDisplay } from './units';

type DraftExercise = WorkoutDraft['exercises'][number];

/**
 * Creates a draft from a plan day. Weights are pre-filled from the same set
 * last time (or the last set logged), so the user usually only taps ✓.
 */
export function createDraft(
  day: PlanDay,
  previous: Record<string, PreviousPerformance>,
  now = new Date(),
): WorkoutDraft {
  return {
    planDayId: day.id,
    name: day.name,
    startedAt: now.toISOString(),
    exercises: day.exercises.map((slot) => {
      const prevSets = previous[slot.exerciseId]?.sets ?? [];
      return {
        exerciseId: slot.exerciseId,
        restSec: slot.restSec,
        targetReps: slot.reps,
        sets: Array.from({ length: slot.sets }, (_, i) => ({
          setNumber: i + 1,
          reps: slot.reps,
          weightKg: (prevSets[i] ?? prevSets[prevSets.length - 1])?.weightKg ?? 0,
          completed: false,
        })),
      };
    }),
  };
}

/** Immutable update of one set. */
export function updateSet(
  draft: WorkoutDraft,
  exerciseIndex: number,
  setIndex: number,
  patch: Partial<LoggedSet>,
): WorkoutDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((ex, i) =>
      i !== exerciseIndex
        ? ex
        : { ...ex, sets: ex.sets.map((s, j) => (j === setIndex ? { ...s, ...patch } : s)) },
    ),
  };
}

/** Adds a set copying the previous one's reps/weight. */
export function addSet(draft: WorkoutDraft, exerciseIndex: number): WorkoutDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((ex, i) => {
      if (i !== exerciseIndex) return ex;
      const last = ex.sets[ex.sets.length - 1];
      const set: LoggedSet = {
        setNumber: ex.sets.length + 1,
        reps: last?.reps ?? ex.targetReps,
        weightKg: last?.weightKg ?? 0,
        completed: false,
      };
      return { ...ex, sets: [...ex.sets, set] };
    }),
  };
}

/** Removes the last set (keeps at least one). */
export function removeLastSet(draft: WorkoutDraft, exerciseIndex: number): WorkoutDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((ex, i) =>
      i !== exerciseIndex || ex.sets.length <= 1 ? ex : { ...ex, sets: ex.sets.slice(0, -1) },
    ),
  };
}

/**
 * When a set's weight changes, carry it forward to later sets that haven't
 * been completed yet — saves re-typing the same weight for every set.
 */
export function setWeightAndPropagate(
  draft: WorkoutDraft,
  exerciseIndex: number,
  setIndex: number,
  weightKg: number,
): WorkoutDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((ex, i) =>
      i !== exerciseIndex
        ? ex
        : {
            ...ex,
            sets: ex.sets.map((s, j) =>
              j === setIndex || (j > setIndex && !s.completed) ? { ...s, weightKg } : s,
            ),
          },
    ),
  };
}

export function progress(draft: WorkoutDraft): { done: number; total: number } {
  const all = draft.exercises.flatMap((e) => e.sets);
  return { done: all.filter((s) => s.completed).length, total: all.length };
}

/**
 * Converts a draft to a session for saving. Exercises with no completed sets
 * are dropped; incomplete sets inside a started exercise are kept (flagged)
 * so history shows what was skipped.
 */
export function draftToSession(
  draft: WorkoutDraft,
  note: string,
  now = new Date(),
): Omit<WorkoutSession, 'id'> {
  const started = new Date(draft.startedAt);
  return {
    name: draft.name,
    startedAt: draft.startedAt,
    finishedAt: now.toISOString(),
    durationSec: Math.max(0, Math.round((now.getTime() - started.getTime()) / 1000)),
    note: note.trim() || null,
    exercises: draft.exercises
      .filter((ex) => ex.sets.some((s) => s.completed))
      .map(({ exerciseId, sets }) => ({ exerciseId, sets })),
  };
}

/**
 * Human summary of sets, e.g. "50 lb × 10, 10, 8" when the weight is the
 * same throughout, otherwise "45 × 10 · 50 × 8". Timed: "30s, 30s".
 */
export function summarizeSets(exerciseId: string, sets: LoggedSet[], unit: WeightUnit): string {
  if (!sets.length) return '';
  const ex = getExercise(exerciseId);
  const amount = (s: LoggedSet) => (ex.measure === 'time' ? `${s.reps}s` : String(s.reps));
  const weights = new Set(sets.map((s) => s.weightKg));
  const anyWeight = sets.some((s) => s.weightKg > 0);

  if (!anyWeight) return sets.map(amount).join(', ');
  if (weights.size === 1) return `${formatWeight(sets[0].weightKg, unit)} × ${sets.map(amount).join(', ')}`;
  return sets.map((s) => `${kgToDisplay(s.weightKg, unit)} × ${amount(s)}`).join(' · ') + ` ${unit}`;
}

/** Whether to show a weight input for an exercise during logging. */
export function tracksWeight(exerciseId: string, draftEx?: DraftExercise): boolean {
  const ex = getExercise(exerciseId);
  // Show it for loadable exercises, or if the user already logged weight (e.g. weighted dips).
  return ex.weighted || !!draftEx?.sets.some((s) => s.weightKg > 0);
}
