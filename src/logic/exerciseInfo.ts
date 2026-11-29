/**
 * What each built-in exercise works, how it moves and what it needs. One shared map, so the
 * cat coach (#16) and Smart Swap (#15) read the same facts. Exercises are found by name, the same
 * way the program library and the seed data name them. A user-made exercise has no entry.
 */

export type MuscleId =
  | 'chest'
  | 'frontDelt'
  | 'sideDelt'
  | 'rearDelt'
  | 'traps'
  | 'upperBack'
  | 'lats'
  | 'lowerBack'
  | 'abs'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'calves';

export type MovementPattern =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'horizontalPush'
  | 'verticalPush'
  | 'horizontalPull'
  | 'verticalPull'
  | 'dip'
  | 'fly'
  | 'pullover'
  | 'shoulderRaise'
  | 'shrug'
  | 'elbowFlexion'
  | 'elbowExtension'
  | 'kneeExtension'
  | 'kneeFlexion'
  | 'calfRaise'
  | 'core'
  | 'olympic';

export type Equipment = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight';

export type ExerciseInfo = {
  /** Muscles that do most of the work, shown in the strong colour. */
  main: readonly MuscleId[];
  /** Muscles that help, shown in the lighter colour. */
  helper: readonly MuscleId[];
  pattern: MovementPattern;
  equipment: Equipment;
};

export const muscleNames: Record<MuscleId, string> = {
  chest: 'Chest',
  frontDelt: 'Front shoulders',
  sideDelt: 'Side shoulders',
  rearDelt: 'Rear shoulders',
  traps: 'Traps',
  upperBack: 'Upper back',
  lats: 'Lats',
  lowerBack: 'Lower back',
  abs: 'Core',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
};

const info = (
  main: readonly MuscleId[],
  helper: readonly MuscleId[],
  pattern: MovementPattern,
  equipment: Equipment,
): ExerciseInfo => ({ main, helper, pattern, equipment });

/** Keyed by the exact built-in name. Use exerciseInfo() to look one up. */
export const builtInExercises: Readonly<Record<string, ExerciseInfo>> = {
  'Back extension': info(['lowerBack'], ['glutes', 'hamstrings'], 'hinge', 'bodyweight'),
  'Barbell curl': info(['biceps'], ['forearms', 'frontDelt'], 'elbowFlexion', 'barbell'),
  'Barbell lunge': info(['quads', 'glutes'], ['hamstrings', 'calves', 'abs'], 'lunge', 'barbell'),
  'Barbell row': info(['lats', 'upperBack'], ['rearDelt', 'biceps', 'lowerBack'], 'horizontalPull', 'barbell'),
  'Barbell shrug': info(['traps'], ['forearms'], 'shrug', 'barbell'),
  'Bench press': info(['chest'], ['frontDelt', 'triceps'], 'horizontalPush', 'barbell'),
  'Bicep curl': info(['biceps'], ['forearms'], 'elbowFlexion', 'dumbbell'),
  'Cable crunch': info(['abs'], [], 'core', 'cable'),
  'Cable triceps extension': info(['triceps'], [], 'elbowExtension', 'cable'),
  'Calf raise': info(['calves'], [], 'calfRaise', 'machine'),
  'Close-grip bench press': info(['triceps'], ['chest', 'frontDelt'], 'horizontalPush', 'barbell'),
  Deadlift: info(['glutes', 'hamstrings', 'lowerBack'], ['quads', 'traps', 'lats', 'forearms'], 'hinge', 'barbell'),
  Dip: info(['chest', 'triceps'], ['frontDelt'], 'dip', 'bodyweight'),
  'Dumbbell fly': info(['chest'], ['frontDelt'], 'fly', 'dumbbell'),
  'Dumbbell pullover': info(['lats', 'chest'], ['triceps'], 'pullover', 'dumbbell'),
  'Dumbbell shoulder press': info(['frontDelt', 'triceps'], ['sideDelt', 'traps'], 'verticalPush', 'dumbbell'),
  'Face pull': info(['rearDelt', 'upperBack'], ['traps', 'biceps'], 'horizontalPull', 'cable'),
  'Front squat': info(['quads', 'glutes'], ['abs', 'upperBack'], 'squat', 'barbell'),
  'Hammer curl': info(['biceps', 'forearms'], [], 'elbowFlexion', 'dumbbell'),
  'Incline bench press': info(['chest', 'frontDelt'], ['triceps'], 'horizontalPush', 'barbell'),
  'Incline dumbbell curl': info(['biceps'], ['forearms'], 'elbowFlexion', 'dumbbell'),
  'Incline dumbbell press': info(['chest', 'frontDelt'], ['triceps'], 'horizontalPush', 'dumbbell'),
  'Lat pulldown': info(['lats'], ['biceps', 'upperBack', 'rearDelt'], 'verticalPull', 'cable'),
  'Lateral raise': info(['sideDelt'], ['traps'], 'shoulderRaise', 'dumbbell'),
  'Leg curl': info(['hamstrings'], ['calves'], 'kneeFlexion', 'machine'),
  'Leg extension': info(['quads'], [], 'kneeExtension', 'machine'),
  'Leg press': info(['quads', 'glutes'], ['hamstrings'], 'squat', 'machine'),
  'One-arm dumbbell row': info(['lats', 'upperBack'], ['rearDelt', 'biceps'], 'horizontalPull', 'dumbbell'),
  'Overhead press': info(['frontDelt', 'triceps'], ['sideDelt', 'traps', 'abs'], 'verticalPush', 'barbell'),
  'Power clean': info(['glutes', 'hamstrings', 'quads', 'traps'], ['calves', 'lowerBack', 'frontDelt'], 'olympic', 'barbell'),
  'Pull-up': info(['lats'], ['biceps', 'upperBack', 'forearms'], 'verticalPull', 'bodyweight'),
  'Romanian deadlift': info(['hamstrings', 'glutes'], ['lowerBack', 'forearms'], 'hinge', 'barbell'),
  'Seated cable row': info(['lats', 'upperBack'], ['biceps', 'rearDelt'], 'horizontalPull', 'cable'),
  'Seated calf raise': info(['calves'], [], 'calfRaise', 'machine'),
  'Skull crusher': info(['triceps'], [], 'elbowExtension', 'barbell'),
  Squat: info(['quads', 'glutes'], ['hamstrings', 'lowerBack', 'abs'], 'squat', 'barbell'),
  'Triceps pushdown': info(['triceps'], [], 'elbowExtension', 'cable'),
  'Upright row': info(['sideDelt', 'traps'], ['frontDelt', 'biceps'], 'shoulderRaise', 'barbell'),
  'Walking lunge': info(['quads', 'glutes'], ['hamstrings', 'calves'], 'lunge', 'dumbbell'),
};

const byLowerName = new Map(Object.entries(builtInExercises).map(([name, value]) => [name.toLowerCase(), value]));

/** The facts for a built-in exercise, or null for one the user made. Case and outer spaces do not matter. */
export function exerciseInfo(name: string): ExerciseInfo | null {
  return byLowerName.get(name.trim().toLowerCase()) ?? null;
}

/** "Chest · Front shoulders · Triceps" */
export function muscleList(muscles: readonly MuscleId[]): string {
  return muscles.map((m) => muscleNames[m]).join(' · ');
}
