/**
 * Calorie entries and goal history.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import type { CalorieEntry } from '@/types/models';

interface EntryRow {
  id: number;
  date: string;
  calories: number;
  label: string | null;
  created_at: string;
}

const toEntry = (r: EntryRow): CalorieEntry => ({
  id: r.id,
  date: r.date,
  calories: r.calories,
  label: r.label,
  createdAt: r.created_at,
});

export async function addCalorieEntry(
  db: SQLiteDatabase,
  date: string,
  calories: number,
  label: string | null,
): Promise<number> {
  const res = await db.runAsync(
    'INSERT INTO calorie_entries (date, calories, label, created_at) VALUES (?, ?, ?, ?)',
    date,
    Math.round(calories),
    label?.trim() || null,
    new Date().toISOString(),
  );
  return res.lastInsertRowId;
}

export async function updateCalorieEntry(
  db: SQLiteDatabase,
  id: number,
  calories: number,
  label: string | null,
): Promise<void> {
  await db.runAsync(
    'UPDATE calorie_entries SET calories = ?, label = ? WHERE id = ?',
    Math.round(calories),
    label?.trim() || null,
    id,
  );
}

export async function deleteCalorieEntry(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM calorie_entries WHERE id = ?', id);
}

export async function listEntriesForDate(db: SQLiteDatabase, date: string): Promise<CalorieEntry[]> {
  const rows = await db.getAllAsync<EntryRow>(
    'SELECT * FROM calorie_entries WHERE date = ? ORDER BY created_at DESC',
    date,
  );
  return rows.map(toEntry);
}

/** Totals per date within [start, end]; dates with no entries are omitted. */
export async function getDailyTotals(
  db: SQLiteDatabase,
  start: string,
  end: string,
): Promise<Record<string, number>> {
  const rows = await db.getAllAsync<{ date: string; total: number }>(
    `SELECT date, SUM(calories) AS total FROM calorie_entries
      WHERE date BETWEEN ? AND ? GROUP BY date`,
    start,
    end,
  );
  return Object.fromEntries(rows.map((r) => [r.date, r.total]));
}

/** Dates (newest first) that have at least one entry – for the history list. */
export async function listLoggedDates(db: SQLiteDatabase, limit = 60): Promise<string[]> {
  const rows = await db.getAllAsync<{ date: string }>(
    'SELECT DISTINCT date FROM calorie_entries ORDER BY date DESC LIMIT ?',
    limit,
  );
  return rows.map((r) => r.date);
}

// ---- Goal history ---------------------------------------------------------

/** Records `goal` as the goal in effect from `date` onward. */
export async function setGoalFrom(db: SQLiteDatabase, date: string, goal: number): Promise<void> {
  await db.runAsync(
    `INSERT INTO calorie_goals (effective_date, goal) VALUES (?, ?)
     ON CONFLICT(effective_date) DO UPDATE SET goal = excluded.goal`,
    date,
    Math.round(goal),
  );
}

export interface GoalChange {
  effectiveDate: string;
  goal: number;
}

export async function listGoalHistory(db: SQLiteDatabase): Promise<GoalChange[]> {
  const rows = await db.getAllAsync<{ effective_date: string; goal: number }>(
    'SELECT effective_date, goal FROM calorie_goals ORDER BY effective_date',
  );
  return rows.map((r) => ({ effectiveDate: r.effective_date, goal: r.goal }));
}

/** The most recent goal change on or before `date`, if any. */
export async function getGoalOn(db: SQLiteDatabase, date: string): Promise<number | null> {
  const row = await db.getFirstAsync<{ goal: number }>(
    'SELECT goal FROM calorie_goals WHERE effective_date <= ? ORDER BY effective_date DESC LIMIT 1',
    date,
  );
  return row?.goal ?? null;
}
