import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import type { ReactNode } from 'react';

import { wrap, type Db } from './handle';
import { migrate } from './migrations';

export type { Db } from './handle';

const DATABASE_NAME = 'gymlog.db';

/** Opens the database and brings it up to date before any screen renders. */
export function DatabaseProvider(props: { children: ReactNode }) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
      {props.children}
    </SQLiteProvider>
  );
}

export function useDb(): Db {
  return wrap(useSQLiteContext());
}
