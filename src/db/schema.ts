/** Migration 1: the six tables. Timestamps are milliseconds since epoch. */
export const SCHEMA_V1 = `
CREATE TABLE Exercise (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  isBodyweight INTEGER NOT NULL CHECK (isBodyweight IN (0, 1)),
  archivedAt INTEGER
);

CREATE TABLE Program (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  isActive INTEGER NOT NULL DEFAULT 0 CHECK (isActive IN (0, 1)),
  archivedAt INTEGER,
  CHECK (isActive = 0 OR archivedAt IS NULL)
);
CREATE UNIQUE INDEX program_one_active ON Program(isActive) WHERE isActive = 1;

CREATE TABLE ProgramDay (
  id INTEGER PRIMARY KEY,
  programId INTEGER NOT NULL REFERENCES Program(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  archivedAt INTEGER
);
CREATE INDEX programday_program ON ProgramDay(programId, position);

CREATE TABLE DayExercise (
  dayId INTEGER NOT NULL REFERENCES ProgramDay(id) ON DELETE CASCADE,
  exerciseId INTEGER NOT NULL REFERENCES Exercise(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  targetSets INTEGER NOT NULL CHECK (targetSets >= 1),
  targetReps INTEGER NOT NULL CHECK (targetReps >= 1),
  startWeightKg REAL NOT NULL CHECK (startWeightKg >= 0),
  PRIMARY KEY (dayId, exerciseId)
);

CREATE TABLE Session (
  id INTEGER PRIMARY KEY,
  dayId INTEGER NOT NULL REFERENCES ProgramDay(id) ON DELETE RESTRICT,
  programName TEXT NOT NULL,
  dayName TEXT NOT NULL,
  startedAt INTEGER NOT NULL,
  finishedAt INTEGER
);
CREATE UNIQUE INDEX session_one_open ON Session((finishedAt IS NULL)) WHERE finishedAt IS NULL;
CREATE INDEX session_day_finished ON Session(dayId, finishedAt);

CREATE TABLE SetLog (
  id INTEGER PRIMARY KEY,
  sessionId INTEGER NOT NULL REFERENCES Session(id) ON DELETE CASCADE,
  exerciseId INTEGER NOT NULL REFERENCES Exercise(id) ON DELETE RESTRICT,
  setIndex INTEGER NOT NULL CHECK (setIndex >= 0),
  weightKg REAL NOT NULL CHECK (weightKg >= 0),
  reps INTEGER NOT NULL CHECK (reps >= 1),
  completedAt INTEGER NOT NULL,
  UNIQUE (sessionId, exerciseId, setIndex)
);
CREATE INDEX setlog_exercise ON SetLog(exerciseId);
`;
