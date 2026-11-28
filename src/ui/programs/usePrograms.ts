import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useDb } from '@/db/database';
import { deleteProgram, listPrograms, setActiveProgram, type ProgramListItem } from '@/db/programs';
import type { ProgramId } from '@/logic/types';

/** The program list and its two actions. null while the first load runs. */
export function usePrograms(): {
  programs: readonly ProgramListItem[] | null;
  makeActive: (id: ProgramId) => void;
  remove: (id: ProgramId) => void;
} {
  const db = useDb();
  const [programs, setPrograms] = useState<readonly ProgramListItem[] | null>(null);

  const reload = useCallback(async () => {
    setPrograms(await listPrograms(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const write = (task: Promise<unknown>) =>
    void task.catch((error: unknown) => console.warn('Saving failed', error)).then(reload);

  return {
    programs,
    makeActive: (id) => write(setActiveProgram(db, id)),
    remove: (id) => write(deleteProgram(db, id)),
  };
}
