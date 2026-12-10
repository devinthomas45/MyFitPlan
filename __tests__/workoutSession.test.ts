/** Stage 3: workout draft logic. */
import {
  addSet,
  createDraft,
  draftToSession,
  progress,
  removeLastSet,
  setWeightAndPropagate,
  summarizeSets,
  updateSet,
} from '@/logic/workoutSession';
import type { PlanDay } from '@/types/models';

const day: PlanDay = {
  id: 'd1',
  weekday: 1,
  name: 'Push A',
  focus: 'push',
  exercises: [
    { id: 's1', exerciseId: 'db-bench-press', sets: 3, reps: 10, restSec: 90 },
    { id: 's2', exerciseId: 'plank', sets: 2, reps: 30, restSec: 45 },
  ],
};

const prev = {
  'db-bench-press': {
    date: '2026-12-01T10:00:00Z',
    sets: [
      { setNumber: 1, reps: 10, weightKg: 20, completed: true },
      { setNumber: 2, reps: 8, weightKg: 22.5, completed: true },
    ],
  },
};

describe('workout draft', () => {
  it('builds sets from the plan and pre-fills weights from last time', () => {
    const d = createDraft(day, prev);
    expect(d.exercises[0].sets.map((s) => s.weightKg)).toEqual([20, 22.5, 22.5]);
    expect(d.exercises[0].sets.every((s) => s.reps === 10 && !s.completed)).toBe(true);
    expect(d.exercises[1].sets.map((s) => s.weightKg)).toEqual([0, 0]);
    expect(progress(d)).toEqual({ done: 0, total: 5 });
  });

  it('propagates weight to later unfinished sets only', () => {
    let d = createDraft(day, {});
    d = updateSet(d, 0, 2, { completed: true, weightKg: 30 });
    d = setWeightAndPropagate(d, 0, 0, 25);
    expect(d.exercises[0].sets.map((s) => s.weightKg)).toEqual([25, 25, 30]);
  });

  it('adds and removes sets but keeps at least one', () => {
    let d = createDraft(day, prev);
    d = addSet(d, 1);
    expect(d.exercises[1].sets).toHaveLength(3);
    expect(d.exercises[1].sets[2].setNumber).toBe(3);
    d = removeLastSet(removeLastSet(removeLastSet(d, 1), 1), 1);
    expect(d.exercises[1].sets).toHaveLength(1);
  });

  it('converts to a session: duration, trimmed note, drops untouched exercises', () => {
    let d = createDraft(day, prev, new Date('2026-12-10T10:00:00Z'));
    d = updateSet(d, 0, 0, { completed: true });
    const s = draftToSession(d, '  felt strong ', new Date('2026-12-10T10:42:30Z'));
    expect(s.durationSec).toBe(42 * 60 + 30);
    expect(s.note).toBe('felt strong');
    expect(s.exercises).toHaveLength(1);
    expect(s.exercises[0].sets).toHaveLength(3); // skipped sets kept, flagged
    expect(draftToSession(d, '   ').note).toBeNull();
  });
});

describe('summarizeSets', () => {
  const set = (reps: number, weightKg: number) => ({ setNumber: 1, reps, weightKg, completed: true });
  it('formats same-weight, mixed-weight, bodyweight and timed sets', () => {
    expect(summarizeSets('db-bench-press', [set(10, 20), set(8, 20)], 'kg')).toBe('20 kg × 10, 8');
    expect(summarizeSets('db-bench-press', [set(10, 20), set(8, 22.5)], 'kg')).toBe('20 × 10 · 22.5 × 8 kg');
    expect(summarizeSets('push-up', [set(15, 0), set(12, 0)], 'lbs')).toBe('15, 12');
    expect(summarizeSets('plank', [set(30, 0)], 'lbs')).toBe('30s');
  });
});
