/** Stage 1: schema migrations + repositories against a real SQLite engine. */
import {
  addCalorieEntry,
  deleteCalorieEntry,
  deleteWorkout,
  getDailyTotals,
  getDoc,
  getMaxWeightHistory,
  getPreviousPerformance,
  getWorkout,
  listEntriesForDate,
  listGoalHistory,
  listWorkoutSummaries,
  migrateDatabase,
  saveWorkout,
  SCHEMA_VERSION,
  setDoc,
  setGoalFrom,
  updateCalorieEntry,
} from '@/db';
import type { WorkoutSession } from '@/types/models';
import { createTestDb } from './helpers/testDb';

async function freshDb() {
  const db = createTestDb();
  await migrateDatabase(db);
  return db;
}

const workout = (startedAt: string, weight: number): Omit<WorkoutSession, 'id'> => ({
  name: 'Full Body A',
  startedAt,
  finishedAt: startedAt,
  durationSec: 1800,
  note: null,
  exercises: [
    {
      exerciseId: 'goblet-squat',
      sets: [
        { setNumber: 1, reps: 10, weightKg: weight, completed: true },
        { setNumber: 2, reps: 8, weightKg: weight + 2, completed: true },
        { setNumber: 3, reps: 0, weightKg: 0, completed: false },
      ],
    },
    { exerciseId: 'plank', sets: [{ setNumber: 1, reps: 30, weightKg: 0, completed: true }] },
  ],
});

describe('migrations', () => {
  it('creates the schema and is idempotent', async () => {
    const db = createTestDb();
    await migrateDatabase(db);
    await migrateDatabase(db); // second run must be a no-op
    const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    expect(v?.user_version).toBe(SCHEMA_VERSION);
  });
});

describe('kv documents', () => {
  it('round-trips and overwrites JSON docs', async () => {
    const db = await freshDb();
    expect(await getDoc(db, 'settings')).toBeNull();
    await setDoc(db, 'settings', { weightUnit: 'kg', theme: 'dark', calorieGoalOverride: null });
    await setDoc(db, 'settings', { weightUnit: 'lbs', theme: 'dark', calorieGoalOverride: 1800 });
    expect(await getDoc(db, 'settings')).toEqual({
      weightUnit: 'lbs',
      theme: 'dark',
      calorieGoalOverride: 1800,
    });
  });
});

describe('workouts', () => {
  it('saves, lists newest-first, loads details and deletes with cascade', async () => {
    const db = await freshDb();
    const a = await saveWorkout(db, workout('2026-12-01T10:00:00.000Z', 20));
    const b = await saveWorkout(db, workout('2026-12-03T10:00:00.000Z', 22));

    const list = await listWorkoutSummaries(db);
    expect(list.map((w) => w.id)).toEqual([b, a]);
    expect(list[0].completedSets).toBe(3);
    expect(list[0].exerciseCount).toBe(2);
    expect(list[0].volumeKg).toBe(10 * 22 + 8 * 24);

    const detail = await getWorkout(db, a);
    expect(detail?.exercises).toHaveLength(2);
    expect(detail?.exercises[0].sets[2].completed).toBe(false);

    await deleteWorkout(db, a);
    expect(await getWorkout(db, a)).toBeNull();
    const orphanSets = await db.getAllAsync('SELECT * FROM workout_sets WHERE session_id = ?', a);
    expect(orphanSets).toHaveLength(0);
  });

  it('returns previous performance from the most recent workout only', async () => {
    const db = await freshDb();
    await saveWorkout(db, workout('2026-12-01T10:00:00.000Z', 20));
    await saveWorkout(db, workout('2026-12-03T10:00:00.000Z', 25));
    const prev = await getPreviousPerformance(db, ['goblet-squat', 'db-row']);
    expect(prev['goblet-squat'].sets.map((s) => s.weightKg)).toEqual([25, 27]);
    expect(prev['db-row']).toBeUndefined();
  });

  it('builds max-weight history per workout', async () => {
    const db = await freshDb();
    await saveWorkout(db, workout('2026-12-01T10:00:00.000Z', 20));
    await saveWorkout(db, workout('2026-12-03T10:00:00.000Z', 25));
    const hist = await getMaxWeightHistory(db, 'goblet-squat');
    expect(hist.map((h) => h.maxKg)).toEqual([22, 27]);
  });
});

describe('calories', () => {
  it('adds, edits, deletes entries and totals by day', async () => {
    const db = await freshDb();
    const lunch = await addCalorieEntry(db, '2026-12-10', 650, ' Lunch ');
    await addCalorieEntry(db, '2026-12-10', 300, '');
    await addCalorieEntry(db, '2026-12-09', 2000, null);

    let today = await listEntriesForDate(db, '2026-12-10');
    expect(today).toHaveLength(2);
    expect(today.find((e) => e.id === lunch)?.label).toBe('Lunch');
    expect(today.find((e) => e.id !== lunch)?.label).toBeNull();

    await updateCalorieEntry(db, lunch, 700, 'Big lunch');
    await deleteCalorieEntry(db, today.find((e) => e.id !== lunch)!.id);
    today = await listEntriesForDate(db, '2026-12-10');
    expect(today).toEqual([expect.objectContaining({ calories: 700, label: 'Big lunch' })]);

    expect(await getDailyTotals(db, '2026-12-01', '2026-12-31')).toEqual({
      '2026-12-09': 2000,
      '2026-12-10': 700,
    });
  });

  it('keeps one goal per effective date', async () => {
    const db = await freshDb();
    await setGoalFrom(db, '2026-12-01', 2200);
    await setGoalFrom(db, '2026-12-05', 2000);
    await setGoalFrom(db, '2026-12-05', 1900);
    expect(await listGoalHistory(db)).toEqual([
      { effectiveDate: '2026-12-01', goal: 2200 },
      { effectiveDate: '2026-12-05', goal: 1900 },
    ]);
  });
});
