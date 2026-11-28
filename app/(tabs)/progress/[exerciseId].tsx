import { useLocalSearchParams } from 'expo-router';

import type { ExerciseId } from '@/logic/types';
import { MessageScreen } from '@/ui/MessageScreen';
import { ExerciseProgressScreen } from '@/ui/progress/ExerciseProgressScreen';

export default function ExerciseProgressRoute() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  if (!/^[1-9]\d*$/.test(exerciseId)) return <MessageScreen title="Progress" note="There is no such exercise." />;
  return <ExerciseProgressScreen exerciseId={Number(exerciseId) as ExerciseId} />;
}
