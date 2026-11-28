/** One exercise of a ready-made day. Start weight 0 marks a bodyweight exercise. */
export type LibraryExercise = readonly [name: string, sets: number, reps: number, startWeightKg: number];

export type LibraryProgram = {
  name: string;
  days: readonly { name: string; exercises: readonly LibraryExercise[] }[];
};

/**
 * Well-known programs, added next to the sample program so there is something to pick from.
 * Only programs with the same sets and reps every week fit here; ones that change them week by
 * week (5/3/1, GZCLP, nSuns) cannot be stored as a fixed day. Start weights are light defaults
 * to edit. An exercise shared with another program uses the same name, so its history is shared.
 */
export const PROGRAM_LIBRARY: readonly LibraryProgram[] = [
  {
    name: 'StrongLifts 5×5',
    days: [
      {
        name: 'Workout A',
        exercises: [
          ['Squat', 5, 5, 20],
          ['Bench press', 5, 5, 20],
          ['Barbell row', 5, 5, 30],
        ],
      },
      {
        name: 'Workout B',
        exercises: [
          ['Squat', 5, 5, 20],
          ['Overhead press', 5, 5, 20],
          ['Deadlift', 1, 5, 40],
        ],
      },
    ],
  },
  {
    name: 'Starting Strength',
    days: [
      {
        name: 'Workout A',
        exercises: [
          ['Squat', 3, 5, 20],
          ['Bench press', 3, 5, 20],
          ['Deadlift', 1, 5, 40],
        ],
      },
      {
        name: 'Workout B',
        exercises: [
          ['Squat', 3, 5, 20],
          ['Overhead press', 3, 5, 20],
          ['Power clean', 5, 3, 20],
        ],
      },
    ],
  },
  {
    name: 'Ice Cream Fitness 5×5',
    days: [
      {
        name: 'Workout A',
        exercises: [
          ['Squat', 5, 5, 20],
          ['Bench press', 5, 5, 20],
          ['Barbell row', 5, 5, 30],
          ['Barbell shrug', 3, 8, 30],
          ['Skull crusher', 3, 8, 15],
          ['Barbell curl', 3, 8, 15],
          ['Back extension', 2, 10, 0],
          ['Cable crunch', 3, 10, 20],
        ],
      },
      {
        name: 'Workout B',
        exercises: [
          ['Squat', 5, 5, 20],
          ['Deadlift', 1, 5, 40],
          ['Overhead press', 5, 5, 20],
          ['Barbell row', 5, 5, 27.5],
          ['Close-grip bench press', 3, 8, 20],
          ['Barbell curl', 3, 8, 15],
          ['Cable crunch', 3, 10, 20],
        ],
      },
    ],
  },
  {
    name: 'Full Body 3 Day',
    days: [
      {
        name: 'Day A',
        exercises: [
          ['Squat', 3, 8, 40],
          ['Bench press', 3, 8, 40],
          ['Barbell row', 3, 8, 40],
          ['Lateral raise', 3, 12, 6],
          ['Bicep curl', 3, 12, 8],
        ],
      },
      {
        name: 'Day B',
        exercises: [
          ['Deadlift', 3, 5, 60],
          ['Overhead press', 3, 8, 25],
          ['Lat pulldown', 3, 10, 35],
          ['Leg press', 3, 12, 80],
          ['Triceps pushdown', 3, 12, 20],
        ],
      },
      {
        name: 'Day C',
        exercises: [
          ['Front squat', 3, 8, 30],
          ['Incline dumbbell press', 3, 10, 14],
          ['Pull-up', 3, 8, 0],
          ['Romanian deadlift', 3, 10, 40],
          ['Face pull', 3, 15, 15],
        ],
      },
    ],
  },
  {
    name: 'Upper Lower',
    days: [
      {
        name: 'Upper A',
        exercises: [
          ['Bench press', 3, 6, 40],
          ['Barbell row', 3, 6, 40],
          ['Overhead press', 3, 8, 25],
          ['Lat pulldown', 3, 10, 35],
          ['Bicep curl', 3, 12, 8],
          ['Triceps pushdown', 3, 12, 20],
        ],
      },
      {
        name: 'Lower A',
        exercises: [
          ['Squat', 3, 6, 50],
          ['Romanian deadlift', 3, 8, 40],
          ['Leg press', 3, 12, 80],
          ['Leg curl', 3, 12, 25],
          ['Calf raise', 4, 12, 40],
        ],
      },
      {
        name: 'Upper B',
        exercises: [
          ['Incline dumbbell press', 3, 10, 14],
          ['Pull-up', 3, 8, 0],
          ['Dumbbell shoulder press', 3, 10, 12],
          ['Seated cable row', 3, 10, 35],
          ['Lateral raise', 3, 15, 6],
          ['Face pull', 3, 15, 15],
        ],
      },
      {
        name: 'Lower B',
        exercises: [
          ['Deadlift', 3, 5, 60],
          ['Front squat', 3, 8, 30],
          ['Walking lunge', 3, 12, 10],
          ['Leg extension', 3, 15, 25],
          ['Calf raise', 4, 15, 40],
        ],
      },
    ],
  },
  {
    name: 'PHUL',
    days: [
      {
        name: 'Upper Power',
        exercises: [
          ['Bench press', 4, 5, 40],
          ['Incline dumbbell press', 3, 8, 14],
          ['Barbell row', 4, 5, 40],
          ['Lat pulldown', 3, 8, 35],
          ['Overhead press', 3, 6, 25],
          ['Barbell curl', 3, 8, 15],
          ['Skull crusher', 3, 8, 15],
        ],
      },
      {
        name: 'Lower Power',
        exercises: [
          ['Squat', 4, 5, 50],
          ['Deadlift', 4, 5, 60],
          ['Leg press', 4, 12, 80],
          ['Leg curl', 3, 8, 25],
          ['Calf raise', 4, 8, 40],
        ],
      },
      {
        name: 'Upper Hypertrophy',
        exercises: [
          ['Incline bench press', 4, 10, 30],
          ['Dumbbell fly', 3, 10, 8],
          ['Seated cable row', 4, 10, 35],
          ['One-arm dumbbell row', 3, 10, 14],
          ['Lateral raise', 3, 12, 6],
          ['Incline dumbbell curl', 3, 10, 6],
          ['Cable triceps extension', 3, 10, 15],
        ],
      },
      {
        name: 'Lower Hypertrophy',
        exercises: [
          ['Front squat', 4, 10, 30],
          ['Barbell lunge', 3, 10, 20],
          ['Leg extension', 3, 12, 25],
          ['Leg curl', 3, 12, 25],
          ['Seated calf raise', 3, 10, 20],
          ['Calf raise', 3, 10, 40],
        ],
      },
    ],
  },
  {
    name: 'Arnold Split',
    days: [
      {
        name: 'Chest & Back',
        exercises: [
          ['Bench press', 4, 10, 40],
          ['Incline bench press', 4, 10, 30],
          ['Dumbbell pullover', 3, 12, 10],
          ['Pull-up', 4, 10, 0],
          ['Barbell row', 4, 10, 40],
          ['Deadlift', 3, 8, 60],
        ],
      },
      {
        name: 'Shoulders & Arms',
        exercises: [
          ['Overhead press', 4, 10, 25],
          ['Lateral raise', 4, 12, 6],
          ['Upright row', 3, 10, 20],
          ['Barbell curl', 4, 10, 15],
          ['Incline dumbbell curl', 3, 10, 6],
          ['Close-grip bench press', 4, 10, 20],
          ['Skull crusher', 3, 10, 15],
        ],
      },
      {
        name: 'Legs',
        exercises: [
          ['Squat', 4, 10, 50],
          ['Walking lunge', 3, 12, 10],
          ['Leg curl', 4, 12, 25],
          ['Romanian deadlift', 3, 10, 40],
          ['Calf raise', 4, 15, 40],
          ['Cable crunch', 3, 15, 20],
        ],
      },
    ],
  },
  {
    name: '5 Day Body Part Split',
    days: [
      {
        name: 'Chest',
        exercises: [
          ['Bench press', 4, 8, 40],
          ['Incline dumbbell press', 3, 10, 14],
          ['Dumbbell fly', 3, 12, 8],
          ['Dip', 3, 10, 0],
        ],
      },
      {
        name: 'Back',
        exercises: [
          ['Deadlift', 3, 5, 60],
          ['Pull-up', 3, 8, 0],
          ['Barbell row', 3, 8, 40],
          ['Lat pulldown', 3, 10, 35],
          ['Seated cable row', 3, 12, 35],
        ],
      },
      {
        name: 'Shoulders',
        exercises: [
          ['Overhead press', 4, 8, 25],
          ['Lateral raise', 4, 12, 6],
          ['Face pull', 3, 15, 15],
          ['Barbell shrug', 3, 12, 30],
        ],
      },
      {
        name: 'Legs',
        exercises: [
          ['Squat', 4, 8, 50],
          ['Leg press', 3, 12, 80],
          ['Romanian deadlift', 3, 10, 40],
          ['Leg curl', 3, 12, 25],
          ['Calf raise', 4, 15, 40],
        ],
      },
      {
        name: 'Arms',
        exercises: [
          ['Barbell curl', 3, 10, 15],
          ['Skull crusher', 3, 10, 15],
          ['Hammer curl', 3, 12, 8],
          ['Triceps pushdown', 3, 12, 20],
        ],
      },
    ],
  },
];
