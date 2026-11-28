import type { SQLiteDatabase } from 'expo-sqlite';

import { SCHEMA_V1 } from './schema';
import { seedProgramLibrary, seedPushPullLegs } from './seed';

/**
 * Migration n is MIGRATIONS[n - 1]. Never edit one that has shipped: a database that already ran
 * it will not run it again. Add a new one instead.
 */
const MIGRATIONS: readonly ((sqlite: SQLiteDatabase) => Promise<void>)[] = [
  (sqlite) => sqlite.execAsync(SCHEMA_V1),
  seedPushPullLegs,
  seedProgramLibrary,
];

export async function migrate(sqlite: SQLiteDatabase): Promise<void> {
  // SQLite ignores foreign keys unless this is on, for every connection.
  await sqlite.execAsync('PRAGMA foreign_keys = ON');
  const row = await sqlite.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  for (const [index, run] of MIGRATIONS.entries()) {
    const version = index + 1;
    if (version <= current) continue;
    // Not withExclusiveTransactionAsync: it does not work in the browser.
    await sqlite.withTransactionAsync(async () => {
      await run(sqlite);
      await sqlite.execAsync(`PRAGMA user_version = ${version}`);
    });
  }
}
