import type { SQLiteDatabase } from 'expo-sqlite';

import { PROGRAM_LIBRARY } from '@/logic/programLibrary';

type SeedExercise = readonly [name: string, startWeightKg: number, targetReps: number];

/** The sample program from docs/prototype-today.html. Weight 0 marks a bodyweight exercise. */
const PUSH_PULL_LEGS: readonly { name: string; exercises: readonly SeedExercise[] }[] = [
  {
    name: 'Push',
    exercises: [
      ['Bench press', 60, 8],
      ['Overhead press', 35, 8],
      ['Incline dumbbell press', 22.5, 10],
      ['Lateral raise', 8, 12],
      ['Triceps pushdown', 25, 12],
    ],
  },
  {
    name: 'Pull',
    exercises: [
      ['Deadlift', 100, 5],
      ['Pull-up', 0, 8],
      ['Barbell row', 50, 8],
      ['Face pull', 15, 15],
      ['Bicep curl', 12.5, 10],
    ],
  },
  {
    name: 'Legs',
    exercises: [
      ['Squat', 80, 6],
      ['Romanian deadlift', 70, 8],
      ['Leg press', 120, 10],
      ['Leg curl', 35, 12],
      ['Calf raise', 60, 15],
    ],
  },
];

const SEED_TARGET_SETS = 3;

/** Migration 2. Runs once, so emptying the app later never brings the sample back. */
export async function seedPushPullLegs(sqlite: SQLiteDatabase): Promise<void> {
  const program = await sqlite.runAsync('INSERT INTO Program (name, isActive) VALUES (?, 1)', 'Push Pull Legs');
  for (const [dayPosition, day] of PUSH_PULL_LEGS.entries()) {
    const dayRow = await sqlite.runAsync(
      'INSERT INTO ProgramDay (programId, name, position) VALUES (?, ?, ?)',
      program.lastInsertRowId,
      day.name,
      dayPosition,
    );
    for (const [position, [name, startWeightKg, targetReps]] of day.exercises.entries()) {
      const exercise = await sqlite.runAsync(
        'INSERT INTO Exercise (name, isBodyweight) VALUES (?, ?)',
        name,
        startWeightKg === 0 ? 1 : 0,
      );
      await sqlite.runAsync(
        `INSERT INTO DayExercise (dayId, exerciseId, position, targetSets, targetReps, startWeightKg)
         VALUES (?, ?, ?, ?, ?, ?)`,
        dayRow.lastInsertRowId,
        exercise.lastInsertRowId,
        position,
        SEED_TARGET_SETS,
        targetReps,
        startWeightKg,
      );
    }
  }
}

/**
 * Migration 3. Adds the ready-made programs, none of them active. An exercise that already exists
 * under the same name is reused as it is, so its history and its bodyweight setting stay.
 */
export async function seedProgramLibrary(sqlite: SQLiteDatabase): Promise<void> {
  for (const libraryProgram of PROGRAM_LIBRARY) {
    const program = await sqlite.runAsync('INSERT INTO Program (name) VALUES (?)', libraryProgram.name);
    for (const [dayPosition, day] of libraryProgram.days.entries()) {
      const dayRow = await sqlite.runAsync(
        'INSERT INTO ProgramDay (programId, name, position) VALUES (?, ?, ?)',
        program.lastInsertRowId,
        day.name,
        dayPosition,
      );
      for (const [position, [name, targetSets, targetReps, startWeightKg]] of day.exercises.entries()) {
        await sqlite.runAsync(
          'INSERT INTO Exercise (name, isBodyweight) VALUES (?, ?) ON CONFLICT (name) DO NOTHING',
          name,
          startWeightKg === 0 ? 1 : 0,
        );
        // A hidden exercise would be missing from the exercise picker while its day still shows it.
        await sqlite.runAsync('UPDATE Exercise SET archivedAt = NULL WHERE name = ?', name);
        const exercise = await sqlite.getFirstAsync<{ id: number; isBodyweight: number }>(
          'SELECT id, isBodyweight FROM Exercise WHERE name = ?',
          name,
        );
        if (exercise === null) throw new Error(`Exercise ${name} is missing.`);
        await sqlite.runAsync(
          `INSERT INTO DayExercise (dayId, exerciseId, position, targetSets, targetReps, startWeightKg)
           VALUES (?, ?, ?, ?, ?, ?)`,
          dayRow.lastInsertRowId,
          exercise.id,
          position,
          targetSets,
          targetReps,
          exercise.isBodyweight === 1 ? 0 : startWeightKg,
        );
      }
    }
  }
}
