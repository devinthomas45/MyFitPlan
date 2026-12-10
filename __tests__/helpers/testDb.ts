/**
 * Test helper: an in-memory SQLite database (Node's built-in `node:sqlite`)
 * wrapped to look like the subset of expo-sqlite's `SQLiteDatabase` API the
 * app uses. This lets the real migrations and repository SQL run in Jest.
 */
import type { SQLiteDatabase } from 'expo-sqlite';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite');

type Param = string | number | null;
const flat = (params: unknown[]): Param[] =>
  (params.length === 1 && Array.isArray(params[0]) ? params[0] : params) as Param[];

export function createTestDb(): SQLiteDatabase {
  const raw = new DatabaseSync(':memory:');
  const db = {
    async execAsync(sql: string) {
      raw.exec(sql);
    },
    async runAsync(sql: string, ...params: unknown[]) {
      const r = raw.prepare(sql).run(...flat(params));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async getFirstAsync(sql: string, ...params: unknown[]) {
      return raw.prepare(sql).get(...flat(params)) ?? null;
    },
    async getAllAsync(sql: string, ...params: unknown[]) {
      return raw.prepare(sql).all(...flat(params));
    },
    async withTransactionAsync(task: () => Promise<void>) {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return db as unknown as SQLiteDatabase;
}
