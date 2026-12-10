/**
 * Workout sessions & sets: saving finished workouts and querying history.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import type { LoggedSet, WorkoutSession, WorkoutSummary } from '@/types/models';

interface SessionRow {
  id: number;
  name: string;
  started_at: string;
  finished_at: string;
  duration_sec: number;
  note: string | null;
}

interface SetRow {
  session_id: number;
  exercise_id: string;
  exercise_order: number;
  set_number: number;
  reps: number;
  weight_kg: number;
  completed: number;
}

/** Saves a finished workout and all its sets atomically. Returns the new id. */
export async function saveWorkout(
  db: SQLiteDatabase,
  session: Omit<WorkoutSession, 'id'>,
): Promise<number> {
  let id = 0;
  await db.withTransactionAsync(async () => {
    const res = await db.runAsync(
      `INSERT INTO workout_sessions (name, started_at, finished_at, duration_sec, note)
       VALUES (?, ?, ?, ?, ?)`,
      session.name,
      session.startedAt,
      session.finishedAt,
      session.durationSec,
      session.note,
    );
    id = res.lastInsertRowId;
    for (const [order, ex] of session.exercises.entries()) {
      for (const set of ex.sets) {
        await db.runAsync(
          `INSERT INTO workout_sets
             (session_id, exercise_id, exercise_order, set_number, reps, weight_kg, completed)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          id,
          ex.exerciseId,
          order,
          set.setNumber,
          set.reps,
          set.weightKg,
          set.completed ? 1 : 0,
        );
      }
    }
  });
  return id;
}

/** History list, newest first. Only completed sets count toward totals. */
export async function listWorkoutSummaries(
  db: SQLiteDatabase,
  limit = 200,
): Promise<WorkoutSummary[]> {
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    started_at: string;
    duration_sec: number;
    exercise_count: number;
    completed_sets: number;
    volume_kg: number | null;
  }>(
    `SELECT s.id, s.name, s.started_at, s.duration_sec,
            COUNT(DISTINCT w.exercise_id)                       AS exercise_count,
            COALESCE(SUM(w.completed), 0)                       AS completed_sets,
            SUM(CASE WHEN w.completed = 1 THEN w.reps * w.weight_kg ELSE 0 END) AS volume_kg
       FROM workout_sessions s
       LEFT JOIN workout_sets w ON w.session_id = s.id
      GROUP BY s.id
      ORDER BY s.started_at DESC
      LIMIT ?`,
    limit,
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    startedAt: r.started_at,
    durationSec: r.duration_sec,
    exerciseCount: r.exercise_count,
    completedSets: r.completed_sets,
    volumeKg: r.volume_kg ?? 0,
  }));
}

export async function getWorkout(db: SQLiteDatabase, id: number): Promise<WorkoutSession | null> {
  const s = await db.getFirstAsync<SessionRow>('SELECT * FROM workout_sessions WHERE id = ?', id);
  if (!s) return null;
  const sets = await db.getAllAsync<SetRow>(
    'SELECT * FROM workout_sets WHERE session_id = ? ORDER BY exercise_order, set_number',
    id,
  );
  return {
    id: s.id,
    name: s.name,
    startedAt: s.started_at,
    finishedAt: s.finished_at,
    durationSec: s.duration_sec,
    note: s.note,
    exercises: groupSets(sets),
  };
}

export async function deleteWorkout(db: SQLiteDatabase, id: number): Promise<void> {
  // Sets are removed by ON DELETE CASCADE.
  await db.runAsync('DELETE FROM workout_sessions WHERE id = ?', id);
}

/** Groups ordered set rows into per-exercise lists. */
function groupSets(rows: SetRow[]): WorkoutSession['exercises'] {
  const out: WorkoutSession['exercises'] = [];
  let lastOrder = -1;
  for (const r of rows) {
    if (r.exercise_order !== lastOrder) {
      out.push({ exerciseId: r.exercise_id, sets: [] });
      lastOrder = r.exercise_order;
    }
    out[out.length - 1].sets.push(toLoggedSet(r));
  }
  return out;
}

function toLoggedSet(r: SetRow): LoggedSet {
  return {
    setNumber: r.set_number,
    reps: r.reps,
    weightKg: r.weight_kg,
    completed: r.completed === 1,
  };
}

export interface PreviousPerformance {
  date: string; // ISO timestamp of that workout
  sets: LoggedSet[];
}

/**
 * The completed sets from the most recent workout containing each exercise.
 * Used to show "Last time: 3 × 10 @ 50 lb" while logging.
 */
export async function getPreviousPerformance(
  db: SQLiteDatabase,
  exerciseIds: string[],
): Promise<Record<string, PreviousPerformance>> {
  const result: Record<string, PreviousPerformance> = {};
  for (const exerciseId of new Set(exerciseIds)) {
    const last = await db.getFirstAsync<{ id: number; started_at: string }>(
      `SELECT s.id, s.started_at
         FROM workout_sessions s
         JOIN workout_sets w ON w.session_id = s.id
        WHERE w.exercise_id = ? AND w.completed = 1
        ORDER BY s.started_at DESC
        LIMIT 1`,
      exerciseId,
    );
    if (!last) continue;
    const sets = await db.getAllAsync<SetRow>(
      `SELECT * FROM workout_sets
        WHERE session_id = ? AND exercise_id = ? AND completed = 1
        ORDER BY set_number`,
      last.id,
      exerciseId,
    );
    result[exerciseId] = { date: last.started_at, sets: sets.map(toLoggedSet) };
  }
  return result;
}

/** Start timestamps of all workouts since `sinceIso` (for per-week counts). */
export async function listWorkoutStartTimes(
  db: SQLiteDatabase,
  sinceIso: string,
): Promise<string[]> {
  const rows = await db.getAllAsync<{ started_at: string }>(
    'SELECT started_at FROM workout_sessions WHERE started_at >= ? ORDER BY started_at',
    sinceIso,
  );
  return rows.map((r) => r.started_at);
}

/** Exercises that have at least one completed, weighted set (for strength charts). */
export async function listWeightedExerciseIds(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ exercise_id: string }>(
    `SELECT exercise_id FROM workout_sets
      WHERE completed = 1 AND weight_kg > 0
      GROUP BY exercise_id
      ORDER BY MAX(id) DESC`,
  );
  return rows.map((r) => r.exercise_id);
}

/** Heaviest completed set per workout for one exercise, oldest first. */
export async function getMaxWeightHistory(
  db: SQLiteDatabase,
  exerciseId: string,
): Promise<{ startedAt: string; maxKg: number }[]> {
  const rows = await db.getAllAsync<{ started_at: string; max_kg: number }>(
    `SELECT s.started_at, MAX(w.weight_kg) AS max_kg
       FROM workout_sets w
       JOIN workout_sessions s ON s.id = w.session_id
      WHERE w.exercise_id = ? AND w.completed = 1 AND w.weight_kg > 0
      GROUP BY s.id
      ORDER BY s.started_at`,
    exerciseId,
  );
  return rows.map((r) => ({ startedAt: r.started_at, maxKg: r.max_kg }));
}
