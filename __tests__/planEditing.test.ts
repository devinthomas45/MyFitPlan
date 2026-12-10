/** Stage 2: plan editing operations. */
import { getExercise } from '@/data/exercises';
import {
  addExercise,
  moveDay,
  moveExercise,
  removeExercise,
  swapExercise,
  swapSuggestions,
  updateSlot,
} from '@/logic/planEditing';
import { generatePlan } from '@/logic/planGenerator';
import type { Profile } from '@/types/models';

const profile: Profile = {
  goal: 'build_muscle',
  trainingDays: [1, 3, 5],
  sessionMinutes: 45,
  level: 'intermediate',
  equipment: 'dumbbells',
};

describe('plan editing', () => {
  const plan = generatePlan(profile);
  const day = plan.days[0];
  const [first, second] = day.exercises;

  it('reorders exercises and ignores out-of-range moves', () => {
    const moved = moveExercise(plan, day.id, second.id, -1);
    expect(moved.days[0].exercises.slice(0, 2).map((s) => s.id)).toEqual([second.id, first.id]);
    expect(moveExercise(plan, day.id, first.id, -1)).toEqual(plan);
    expect(plan.days[0].exercises[0].id).toBe(first.id); // original untouched
  });

  it('adds, removes and edits slots', () => {
    const added = addExercise(plan, day.id, 'plank', profile);
    const slot = added.days[0].exercises.at(-1)!;
    expect(slot.exerciseId).toBe('plank');
    const edited = updateSlot(added, day.id, slot.id, { sets: 5, reps: 60 });
    expect(edited.days[0].exercises.at(-1)).toMatchObject({ sets: 5, reps: 60 });
    expect(removeExercise(edited, day.id, slot.id).days[0].exercises).toHaveLength(day.exercises.length);
  });

  it('swaps an exercise and re-prescribes it', () => {
    const swapped = swapExercise(plan, day.id, first.id, 'plank', profile);
    const slot = swapped.days[0].exercises[0];
    expect(slot).toMatchObject({ id: first.id, exerciseId: 'plank', reps: 30 });
  });

  it('moves a day, swapping with any day already on that weekday', () => {
    const toFree = moveDay(plan, day.id, 2);
    expect(toFree.days.map((d) => d.weekday)).toEqual([2, 3, 5]);
    const swapped = moveDay(plan, day.id, 3);
    expect(swapped.days.map((d) => d.weekday)).toEqual([3, 1, 5]);
  });

  it('suggests same-pattern alternatives first, within equipment', () => {
    const alts = swapSuggestions('goblet-squat', 'dumbbells');
    expect(getExercise(alts[0].id).pattern).toBe('squat');
    expect(alts.every((e) => e.equipment !== 'gym')).toBe(true);
    expect(alts.some((e) => e.id === 'goblet-squat')).toBe(false);
  });
});
