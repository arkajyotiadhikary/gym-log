import { PROGRAM_LIBRARY } from '../programLibrary';

// The library is written to the database by a migration. A row the tables reject would stop the
// app from opening, so the table rules are checked here.
describe('program library', () => {
  const days = PROGRAM_LIBRARY.flatMap((program) =>
    program.days.map((day) => ({ label: `${program.name} / ${day.name}`, exercises: day.exercises })),
  );

  test('program names are unique, and day names are unique inside a program', () => {
    const names = PROGRAM_LIBRARY.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    for (const program of PROGRAM_LIBRARY) {
      const dayNames = program.days.map((d) => d.name);
      expect(new Set(dayNames).size).toBe(dayNames.length);
    }
  });

  test.each(days)('$label lists each exercise once, with valid numbers', ({ exercises }) => {
    expect(exercises.length).toBeGreaterThan(0);
    const names = exercises.map(([name]) => name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    for (const [, sets, reps, startWeightKg] of exercises) {
      expect(Number.isInteger(sets) && sets >= 1).toBe(true);
      expect(Number.isInteger(reps) && reps >= 1).toBe(true);
      expect(startWeightKg).toBeGreaterThanOrEqual(0);
    }
  });

  test('an exercise is bodyweight everywhere or nowhere', () => {
    const bodyweight = new Map<string, boolean>();
    for (const { exercises } of days) {
      for (const [name, , , startWeightKg] of exercises) {
        const key = name.toLowerCase();
        const isBodyweight = startWeightKg === 0;
        expect(bodyweight.get(key) ?? isBodyweight).toBe(isBodyweight);
        bodyweight.set(key, isBodyweight);
      }
    }
  });
});
