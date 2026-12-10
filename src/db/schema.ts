/**
 * Database schema and migrations.
 *
 * Storage layout:
 * - `kv`               JSON documents that are always read/written whole:
 *                      profile, settings, weekly plan, in-progress workout draft.
 * - `workout_sessions` one row per finished workout.
 * - `workout_sets`     one row per set, so history, "previous performance" and
 *                      strength charts are simple indexed queries.
 * - `calorie_entries`  quick-add calorie entries, keyed by local date.
 * - `calorie_goals`    goal history: the goal in effect from `effective_date`
 *                      onward, so past days are charted against the goal that
 *                      applied at the time.
 *
 * Migrations are applied in order inside one transaction and tracked with
 * SQLite's `PRAGMA user_version`. To change the schema, append a new entry to
 * MIGRATIONS – never edit a shipped one.
 */
import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'fitplan.db';

const MIGRATIONS: string[] = [
  // v1 – initial schema
  `
  CREATE TABLE kv (
    key   TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE workout_sessions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT    NOT NULL,
    started_at   TEXT    NOT NULL,
    finished_at  TEXT    NOT NULL,
    duration_sec INTEGER NOT NULL,
    note         TEXT
  );
  CREATE INDEX idx_sessions_started ON workout_sessions (started_at);

  CREATE TABLE workout_sets (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id     INTEGER NOT NULL REFERENCES workout_sessions (id) ON DELETE CASCADE,
    exercise_id    TEXT    NOT NULL,
    exercise_order INTEGER NOT NULL,
    set_number     INTEGER NOT NULL,
    reps           INTEGER NOT NULL,
    weight_kg      REAL    NOT NULL DEFAULT 0,
    completed      INTEGER NOT NULL DEFAULT 1
  );
  CREATE INDEX idx_sets_session  ON workout_sets (session_id);
  CREATE INDEX idx_sets_exercise ON workout_sets (exercise_id);

  CREATE TABLE calorie_entries (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    date       TEXT    NOT NULL,
    calories   INTEGER NOT NULL,
    label      TEXT,
    created_at TEXT    NOT NULL
  );
  CREATE INDEX idx_calories_date ON calorie_entries (date);

  CREATE TABLE calorie_goals (
    effective_date TEXT PRIMARY KEY NOT NULL,
    goal           INTEGER NOT NULL
  );
  `,
];

export const SCHEMA_VERSION = MIGRATIONS.length;

/** Passed to `<SQLiteProvider onInit>`; runs before any screen renders. */
export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  // Connection settings must be applied outside the migration transaction.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current > SCHEMA_VERSION) {
    throw new Error('Database was created by a newer version of the app.');
  }
  if (current === SCHEMA_VERSION) return;

  await db.withTransactionAsync(async () => {
    for (let v = current; v < SCHEMA_VERSION; v++) {
      await db.execAsync(MIGRATIONS[v]);
    }
    // PRAGMA can't be parameterised; SCHEMA_VERSION is a trusted constant.
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
