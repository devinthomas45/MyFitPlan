/**
 * DEVELOPMENT ONLY: fills the database with ~8 weeks of plausible history so
 * the History and Progress screens can be explored without weeks of use.
 * Exposed in Settings only when `__DEV__` is true (e.g. Expo Go).
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import { getExercise } from '@/data/exercises';
import { addDays, parseDateKey, todayKey } from '@/logic/dates';
import type { WeeklyPlan } from '@/types/models';
import { addCalorieEntry, setGoalFrom } from './calorieRepo';
import { saveWorkout } from './workoutRepo';

/** Deterministic pseudo-random numbers so demo data is stable between runs. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export async function loadDemoData(db: SQLiteDatabase, plan: WeeklyPlan, calorieGoal: number): Promise<void> {
  const rand = seeded(42);
  const today = todayKey();
  const start = addDays(today, -55);

  // Workouts: follow the plan's weekdays, skipping ~20% of sessions, with
  // weights creeping up over time (progressive overload).
  for (let i = 0; i <= 55; i++) {
    const date = addDays(start, i);
    if (date >= today) break;
    const day = plan.days.find((d) => d.weekday === parseDateKey(date).getDay());
    if (!day || rand() < 0.2) continue;

    const startedAt = parseDateKey(date);
    startedAt.setHours(7 + Math.floor(rand() * 11), Math.floor(rand() * 60));
    const durationSec = (25 + Math.floor(rand() * 30)) * 60;
    const progress = i / 55; // 0 → 1 across the 8 weeks

    await saveWorkout(db, {
      name: day.name,
      startedAt: startedAt.toISOString(),
      finishedAt: new Date(startedAt.getTime() + durationSec * 1000).toISOString(),
      durationSec,
      note: rand() < 0.15 ? 'Felt strong today!' : null,
      exercises: day.exercises.map((slot) => {
        const ex = getExercise(slot.exerciseId);
        const baseKg = ex.weighted ? (ex.compound ? 20 : 8) * (1 + progress * 0.35) : 0;
        return {
          exerciseId: slot.exerciseId,
          sets: Array.from({ length: slot.sets }, (_, s) => ({
            setNumber: s + 1,
            reps: Math.max(1, slot.reps - (s === slot.sets - 1 && rand() < 0.4 ? 2 : 0)),
            weightKg: Math.round(baseKg * 2) / 2,
            completed: true,
          })),
        };
      }),
    });
  }

  // Calories: most days logged, a few skipped, hovering around the goal.
  await setGoalFrom(db, addDays(today, -30), calorieGoal + 150);
  await setGoalFrom(db, addDays(today, -14), calorieGoal);
  const meals: [string, number][] = [['Breakfast', 0.25], ['Lunch', 0.35], ['Dinner', 0.3], ['Snack', 0.1]];
  for (let i = 1; i <= 30; i++) {
    if (rand() < 0.15) continue;
    const date = addDays(today, -i);
    const dayTotal = calorieGoal * (0.85 + rand() * 0.3);
    for (const [label, share] of meals) {
      await addCalorieEntry(db, date, Math.round((dayTotal * share) / 10) * 10, label);
    }
  }
}
