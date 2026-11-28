import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useDb } from '@/db/database';
import { finishWorkout, loadToday, logSet, switchDay, unlogSet } from '@/db/workout';
import type { WorkoutSummary } from '@/logic/summary';
import {
  addRow,
  buildTodayView,
  emptyDraft,
  holdNumbers,
  type TodayData,
  type TodayDraft,
  type TodayExercise,
  type TodayRow,
  type TodayView,
} from '@/logic/today';
import type { DayId, SetNumbers } from '@/logic/types';
import { tick } from '@/ui/haptics';

export type TodayState =
  | { kind: 'loading' }
  | { kind: 'noActiveProgram' }
  | { kind: 'noDays'; programName: string }
  | { kind: 'ready'; view: TodayView }
  /** Shown after Finish, until the next day is started. */
  | { kind: 'summary'; summary: WorkoutSummary };

export type TodayActions = {
  /** Marks the row done at its shown numbers, or undoes it if it is done. */
  toggle: (exercise: TodayExercise, row: TodayRow) => void;
  /** Marks the row done at the given numbers. */
  save: (exercise: TodayExercise, row: TodayRow, numbers: SetNumbers) => void;
  addSet: (exercise: TodayExercise) => void;
  /** Shows another day. Checked sets move along with the workout. */
  pickDay: (dayId: DayId) => void;
  finish: () => void;
  /** Leaves the summary; Today already shows the next day. */
  startNext: () => void;
};

/** The Today screen's data and actions: the stored workout joined with the unsaved draft. */
export function useToday(): { state: TodayState; actions: TodayActions } {
  const db = useDb();
  const [data, setData] = useState<TodayData | null>(null);
  const [draft, setDraft] = useState<TodayDraft>(emptyDraft);
  const [summary, setSummary] = useState<WorkoutSummary | null>(null);
  // Only the newest load may land, so a slow early read cannot overwrite a later one.
  const loadCounter = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++loadCounter.current;
    const loaded = await loadToday(db);
    if (mine === loadCounter.current) setData(loaded);
  }, [db]);

  // Reload on every focus: it is the only way edits made in another tab arrive here.
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  // Set while Finish or a day switch is saving. Taps on the old screen are dropped until it lands.
  const changingWorkout = useRef(false);

  /** Runs a write, then reloads. A failed write is reported; the reload shows what was really saved. */
  const write = (task: Promise<unknown>) =>
    task.catch((error: unknown) => console.warn('Saving failed', error)).then(reload);

  const changeWorkout = (task: Promise<unknown>) => {
    changingWorkout.current = true;
    void write(task).finally(() => {
      changingWorkout.current = false;
    });
  };

  const view = data?.kind === 'ready' ? buildTodayView(data, draft) : null;

  const actions: TodayActions = {
    toggle(exercise, row) {
      if (view === null || changingWorkout.current) return;
      if (row.done) {
        // The row keeps its numbers after the undo.
        setDraft((d) => holdNumbers(d, exercise.exerciseId, row.setIndex, row.numbers));
        void write(unlogSet(db, { exerciseId: exercise.exerciseId, setIndex: row.setIndex }));
      } else {
        actions.save(exercise, row, row.numbers);
      }
    },
    save(exercise, row, numbers) {
      if (view === null || changingWorkout.current) return;
      tick();
      void write(
        logSet(db, {
          dayId: view.dayId,
          set: { exerciseId: exercise.exerciseId, setIndex: row.setIndex, numbers },
        }),
      );
    },
    addSet(exercise) {
      if (changingWorkout.current) return;
      const last = exercise.rows[exercise.rows.length - 1];
      setDraft((d) => addRow(d, exercise.exerciseId, last === undefined ? 0 : last.setIndex + 1));
    },
    pickDay(dayId) {
      if (view === null || dayId === view.dayId || changingWorkout.current) return;
      setDraft(emptyDraft);
      changeWorkout(switchDay(db, dayId));
    },
    finish() {
      if (changingWorkout.current) return;
      setDraft(emptyDraft);
      changeWorkout(
        finishWorkout(db).then((result) => {
          if (result.kind === 'finished') {
            tick();
            setSummary(result.summary);
          }
        }),
      );
    },
    startNext() {
      setSummary(null);
    },
  };

  if (summary !== null) return { state: { kind: 'summary', summary }, actions };

  if (data === null) return { state: { kind: 'loading' }, actions };
  if (data.kind === 'noActiveProgram') return { state: { kind: 'noActiveProgram' }, actions };
  if (data.kind === 'noDays') return { state: { kind: 'noDays', programName: data.programName }, actions };
  return view === null ? { state: { kind: 'loading' }, actions } : { state: { kind: 'ready', view }, actions };
}
