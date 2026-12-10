/** Stage 2: the routine generator follows the rules in the spec. */
import { getExercise, isExerciseAvailable } from '@/data/exercises';
import {
  chooseSplit,
  estimateDayMinutes,
  generatePlan,
  prescribe,
  suggestTrainingDays,
} from '@/logic/planGenerator';
import type { EquipmentAccess, Profile, SessionLength } from '@/types/models';

const base: Profile = {
  goal: 'general_fitness',
  trainingDays: [1, 3, 5],
  sessionMinutes: 45,
  level: 'intermediate',
  equipment: 'full_gym',
};

describe('split selection', () => {
  it('follows the days-per-week rules', () => {
    expect(chooseSplit(1, 'general_fitness', 'beginner')).toEqual(['full_body']);
    expect(chooseSplit(2, 'build_muscle', 'advanced')).toEqual(['full_body', 'full_body']);
    expect(chooseSplit(3, 'general_fitness', 'advanced')).toEqual(Array(3).fill('full_body'));
    expect(chooseSplit(3, 'build_muscle', 'intermediate')).toEqual(['push', 'pull', 'legs']);
    expect(chooseSplit(3, 'build_muscle', 'beginner')).toEqual(Array(3).fill('full_body'));
    expect(chooseSplit(4, 'lose_fat', 'beginner')).toEqual(['upper', 'lower', 'upper', 'lower']);
    expect(chooseSplit(5, 'build_muscle', 'advanced')).toEqual(['push', 'pull', 'legs', 'push', 'pull']);
    expect(chooseSplit(6, 'endurance', 'advanced')).toEqual(['push', 'pull', 'legs', 'push', 'pull', 'legs']);
    expect(chooseSplit(7, 'endurance', 'advanced')).toHaveLength(7);
  });
});

describe('generatePlan', () => {
  it('creates one day per training day on the chosen weekdays, with A/B naming', () => {
    const plan = generatePlan({ ...base, trainingDays: [1, 2, 4, 5] });
    expect(plan.days.map((d) => d.weekday)).toEqual([1, 2, 4, 5]);
    expect(plan.days.map((d) => d.name)).toEqual([
      'Upper Body A', 'Lower Body A', 'Upper Body B', 'Lower Body B',
    ]);
    // Variation: A and B days are not identical.
    const ids = (i: number) => plan.days[i].exercises.map((e) => e.exerciseId).join();
    expect(ids(0)).not.toEqual(ids(2));
  });

  it.each<EquipmentAccess>(['none', 'dumbbells', 'full_gym'])(
    'only uses exercises available for equipment "%s"',
    (equipment) => {
      for (const n of [1, 2, 3, 4, 5, 6, 7]) {
        const plan = generatePlan({ ...base, equipment, trainingDays: suggestTrainingDays(n) });
        for (const day of plan.days) {
          expect(day.exercises.length).toBeGreaterThanOrEqual(3);
          for (const s of day.exercises) {
            expect(isExerciseAvailable(getExercise(s.exerciseId), equipment)).toBe(true);
          }
          // No duplicates within a day.
          expect(new Set(day.exercises.map((e) => e.exerciseId)).size).toBe(day.exercises.length);
        }
      }
    },
  );

  it('fits more exercises into longer sessions and stays near the time budget', () => {
    const counts = ([20, 30, 45, 60] as SessionLength[]).map((sessionMinutes) => {
      const plan = generatePlan({ ...base, sessionMinutes });
      for (const d of plan.days) {
        // Allow slack for the 3-exercise minimum in very short sessions.
        expect(estimateDayMinutes(d)).toBeLessThanOrEqual(sessionMinutes + 8);
      }
      return plan.days[0].exercises.length;
    });
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(counts[3]).toBeGreaterThan(counts[0]);
  });

  it('adds a conditioning finisher for fat-loss and endurance goals', () => {
    const plan = generatePlan({ ...base, goal: 'lose_fat' });
    for (const d of plan.days) {
      const last = d.exercises[d.exercises.length - 1];
      expect(getExercise(last.exerciseId).pattern).toBe('conditioning');
    }
  });
});

describe('prescription scales with level and goal', () => {
  const squat = getExercise('back-squat');
  const curl = getExercise('db-curl');
  const plank = getExercise('plank');

  it('gives advanced lifters more sets and beginners more rest', () => {
    expect(prescribe(squat, { goal: 'build_muscle', level: 'advanced' }).sets).toBeGreaterThan(
      prescribe(squat, { goal: 'build_muscle', level: 'beginner' }).sets,
    );
    expect(prescribe(curl, { goal: 'general_fitness', level: 'beginner' }).restSec).toBeGreaterThan(
      prescribe(curl, { goal: 'general_fitness', level: 'intermediate' }).restSec,
    );
  });

  it('uses higher reps and shorter rest for endurance than muscle building', () => {
    const e = prescribe(squat, { goal: 'endurance', level: 'intermediate' });
    const m = prescribe(squat, { goal: 'build_muscle', level: 'intermediate' });
    expect(e.reps).toBeGreaterThan(m.reps);
    expect(e.restSec).toBeLessThan(m.restSec);
  });

  it('prescribes seconds for timed exercises', () => {
    expect(prescribe(plank, { goal: 'general_fitness', level: 'advanced' }).reps).toBe(45);
  });
});
