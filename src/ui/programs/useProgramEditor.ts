import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useDb } from '@/db/database';
import { NameTakenError } from '@/db/errors';
import { createExercise, deleteExercise, listExercises, updateExercise } from '@/db/exercises';
import { loadProgramEditor, saveProgram } from '@/db/programs';
import {
  applyBodyweightSwitch,
  readyToSave,
  removeExerciseEverywhere,
  type ProgramDraft,
} from '@/logic/programDraft';
import type { Exercise, ExerciseId, ProgramId } from '@/logic/types';

export type ProgramEditorState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'ready'; draft: ProgramDraft; exercises: readonly Exercise[] };

/**
 * The program editor's draft. It is loaded when the screen gains focus and saved when the screen
 * is left, by going back or by switching tabs. programId null starts a new program.
 */
/** Exercise changes are stored at once, unlike the draft: an exercise is shared by every program. */
export type ExerciseActions = {
  /** Gives back the exercise with this name if there already is one. */
  create: (input: { name: string; isBodyweight: boolean }) => Promise<Exercise>;
  update: (exercise: Exercise, patch: { name: string; isBodyweight: boolean }) => Promise<'saved' | 'nameTaken'>;
  /** Hides the exercise when it has logged sets, else deletes it and takes it out of the draft. */
  remove: (id: ExerciseId) => Promise<void>;
};

export function useProgramEditor(programId: ProgramId | null): {
  state: ProgramEditorState;
  edit: (change: (draft: ProgramDraft) => ProgramDraft) => void;
  exerciseActions: ExerciseActions;
} {
  const db = useDb();
  const [state, setState] = useState<ProgramEditorState>({ kind: 'loading' });
  // The cleanup that saves must see the newest draft, which a state value in its closure would not be.
  const draft = useRef<ProgramDraft | null>(null);
  const changed = useRef(false);
  // A new program gets its id from the first save; later loads and saves use it.
  const storedId = useRef(programId);
  const lastSave = useRef<Promise<void>>(Promise.resolve());

  useFocusEffect(
    useCallback(() => {
      let left = false;
      void (async () => {
        await lastSave.current;
        try {
          const loaded = await loadProgramEditor(db, storedId.current);
          if (left) return;
          draft.current = loaded.draft;
          changed.current = false;
          setState({ kind: 'ready', draft: loaded.draft, exercises: loaded.exercises });
        } catch (error) {
          console.warn('Loading the program failed', error);
          if (!left) setState({ kind: 'missing' });
        }
      })();

      return () => {
        left = true;
        const toSave = changed.current && draft.current !== null ? readyToSave(draft.current) : null;
        draft.current = null;
        changed.current = false;
        setState({ kind: 'loading' });
        if (toSave === null) return;
        lastSave.current = saveProgram(db, { ...toSave, id: storedId.current }).then(
          (saved) => {
            storedId.current = saved.programId;
          },
          (error: unknown) => console.warn('Saving the program failed', error),
        );
      };
    }, [db]),
  );

  const edit = (change: (draft: ProgramDraft) => ProgramDraft) => {
    if (draft.current === null) return;
    const next = change(draft.current);
    draft.current = next;
    changed.current = true;
    setState((s) => (s.kind === 'ready' ? { ...s, draft: next } : s));
  };

  const reloadExercises = async () => {
    const exercises = await listExercises(db, { includeHidden: true });
    setState((s) => (s.kind === 'ready' ? { ...s, exercises } : s));
  };

  return {
    state,
    edit,
    exerciseActions: {
      async create(input) {
        const exercise = await createExercise(db, input);
        await reloadExercises();
        return exercise;
      },
      async update(exercise, patch) {
        try {
          await updateExercise(db, exercise.id, patch);
        } catch (error) {
          if (error instanceof NameTakenError) return 'nameTaken';
          throw error;
        }
        if (patch.isBodyweight !== exercise.isBodyweight) {
          edit((d) => applyBodyweightSwitch(d, exercise.id, patch.isBodyweight));
        }
        await reloadExercises();
        return 'saved';
      },
      async remove(id) {
        // Deleting the exercise deletes its stored day links, so the draft must lose them too.
        if ((await deleteExercise(db, id)) === 'deleted') edit((d) => removeExerciseEverywhere(d, id));
        await reloadExercises();
      },
    },
  };
}
