import type { SQLiteDatabase } from 'expo-sqlite';

import type { Brand } from '@/logic/types';

/**
 * The handle every storage function takes. Opaque outside src/db: callers can pass it on,
 * but they cannot run SQL with it.
 */
export type Db = Brand<object, 'Db'>;

/** Private to src/db. */
export function wrap(sqlite: SQLiteDatabase): Db {
  return sqlite as unknown as Db;
}

/** Private to src/db. */
export function raw(db: Db): SQLiteDatabase {
  return db as unknown as SQLiteDatabase;
}
