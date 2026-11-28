import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useDb } from '@/db/database';
import { loadProgramEditor, saveProgram } from '@/db/programs';
import { readyToSave, type ProgramDraft } from '@/logic/programDraft';
import type { Exercise, ProgramId } from '@/logic/types';

export type ProgramEditorState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'ready'; draft: ProgramDraft; exercises: readonly Exercise[] };

/**
 * The program editor's draft. It is loaded when the screen gains focus and saved when the screen
 * is left, by going back or by switching tabs. programId null starts a new program.
 */
export function useProgramEditor(programId: ProgramId | null): {
  state: ProgramEditorState;
  edit: (change: (draft: ProgramDraft) => ProgramDraft) => void;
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

  return {
    state,
    edit(change) {
      if (draft.current === null) return;
      const next = change(draft.current);
      draft.current = next;
      changed.current = true;
      setState((s) => (s.kind === 'ready' ? { ...s, draft: next } : s));
    },
  };
}
