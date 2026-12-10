/** Stage 1: integrity checks on the seed exercise library. */
import { EXERCISES, exercisesForEquipment } from '@/data/exercises';
import type { EquipmentAccess, MovementPattern } from '@/types/models';

const ALL_PATTERNS: MovementPattern[] = [
  'squat', 'hinge', 'lunge', 'calf', 'horizontal_push', 'vertical_push', 'horizontal_pull',
  'vertical_pull', 'shoulder_iso', 'triceps', 'core', 'conditioning',
];

describe('exercise library', () => {
  it('has around 60+ exercises with unique ids and instructions', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
    for (const e of EXERCISES) expect(e.instructions.length).toBeGreaterThan(20);
  });

  it.each<EquipmentAccess>(['none', 'dumbbells', 'full_gym'])(
    'covers every core movement pattern for equipment "%s"',
    (access) => {
      const available = exercisesForEquipment(access);
      for (const p of ALL_PATTERNS) {
        expect(available.some((e) => e.pattern === p)).toBe(true);
      }
    },
  );

  it('never offers gym or dumbbell exercises to bodyweight-only users', () => {
    expect(exercisesForEquipment('none').every((e) => e.equipment === 'bodyweight')).toBe(true);
    expect(exercisesForEquipment('dumbbells').some((e) => e.equipment === 'gym')).toBe(false);
  });
});
