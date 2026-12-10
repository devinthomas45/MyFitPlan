/**
 * Key-value store for JSON documents (profile, settings, plan, draft).
 */
import type { SQLiteDatabase } from 'expo-sqlite';
import type { Profile, Settings, WeeklyPlan, WorkoutDraft } from '@/types/models';

/** Every document stored in `kv`, with its type. */
interface KvSchema {
  profile: Profile;
  settings: Settings;
  plan: WeeklyPlan;
  workoutDraft: WorkoutDraft;
}
export type KvKey = keyof KvSchema;

export async function getDoc<K extends KvKey>(
  db: SQLiteDatabase,
  key: K,
): Promise<KvSchema[K] | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  if (!row) return null;
  try {
    return JSON.parse(row.value) as KvSchema[K];
  } catch {
    // A corrupt document should not brick the app; treat it as missing.
    return null;
  }
}

export async function setDoc<K extends KvKey>(
  db: SQLiteDatabase,
  key: K,
  value: KvSchema[K],
): Promise<void> {
  await db.runAsync(
    'INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(value),
  );
}

export async function deleteDoc(db: SQLiteDatabase, key: KvKey): Promise<void> {
  await db.runAsync('DELETE FROM kv WHERE key = ?', key);
}

export const DEFAULT_SETTINGS: Settings = {
  weightUnit: 'lbs',
  theme: 'system',
  calorieGoalOverride: null,
};
