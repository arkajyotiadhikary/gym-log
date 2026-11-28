import { useLocalSearchParams } from 'expo-router';

import type { ProgramId } from '@/logic/types';
import { MessageScreen } from '@/ui/MessageScreen';
import { ProgramEditorScreen } from '@/ui/programs/ProgramEditorScreen';

export default function ProgramEditorRoute() {
  const { programId } = useLocalSearchParams<{ programId: string }>();
  if (programId === 'new') return <ProgramEditorScreen programId={null} />;
  if (!/^[1-9]\d*$/.test(programId)) return <MessageScreen title="Programs" note="There is no such program." />;
  return <ProgramEditorScreen programId={Number(programId) as ProgramId} />;
}
