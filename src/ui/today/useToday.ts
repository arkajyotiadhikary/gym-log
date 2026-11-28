import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useDb } from '@/db/database';
import { loadToday } from '@/db/workout';
import { buildTodayView, emptyDraft, type TodayData, type TodayDraft, type TodayView } from '@/logic/today';

export type TodayState =
  | { kind: 'loading' }
  | { kind: 'noActiveProgram' }
  | { kind: 'noDays'; programName: string }
  | { kind: 'ready'; view: TodayView };

/** The Today screen's data: stored workout joined with the unsaved draft. */
export function useToday(): { state: TodayState } {
  const db = useDb();
  const [data, setData] = useState<TodayData | null>(null);
  const [draft] = useState<TodayDraft>(emptyDraft);

  // Reload on every focus: it is the only way edits made in another tab arrive here.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void loadToday(db).then((loaded) => {
        if (!cancelled) setData(loaded);
      });
      return () => {
        cancelled = true;
      };
    }, [db]),
  );

  if (data === null) return { state: { kind: 'loading' } };
  if (data.kind === 'noActiveProgram') return { state: { kind: 'noActiveProgram' } };
  if (data.kind === 'noDays') return { state: { kind: 'noDays', programName: data.programName } };
  return { state: { kind: 'ready', view: buildTodayView(data, draft) } };
}
