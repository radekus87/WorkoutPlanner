import { getExercisesForEquipment, saveWorkoutPlan } from '../db/database';

const repsByGoal = {
  'build-muscle': { sets: 4, reps: '8-12' },
  'fat-loss': { sets: 3, reps: '12-15' },
};

const levelOrder = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

function canUseExercise(exercise, experience) {
  return levelOrder[exercise.difficulty] <= levelOrder[experience];
}

function normalizeMuscle(name) {
  return String(name).toLowerCase();
}

function normalizeTrainingDays(trainingDays, workoutsPerWeek) {
  const sanitized = (trainingDays ?? [])
    .map((day) => Number(day))
    .filter((day) => Number.isInteger(day) && day >= 1 && day <= 7);

  if (sanitized.length > 0) {
    return Array.from(new Set(sanitized));
  }

  const fallbackCount = Math.max(2, Math.min(6, Number(workoutsPerWeek) || 3));
  return Array.from({ length: fallbackCount }, (_, idx) => idx + 1);
}

export async function generateAndSaveWorkoutPlan(profileId, profile) {
  const availableExercises = await getExercisesForEquipment(profile.equipment);
  const goalSetup = repsByGoal[profile.goal] ?? repsByGoal['build-muscle'];
  const focusSet = new Set(profile.focusAreas.map(normalizeMuscle));

  const matching = availableExercises.filter(
    (exercise) =>
      canUseExercise(exercise, profile.experience) &&
      focusSet.has(normalizeMuscle(exercise.primary_muscle))
  );

  const fallback = availableExercises.filter((exercise) =>
    canUseExercise(exercise, profile.experience)
  );

  const pool = matching.length > 0 ? matching : fallback;
  const trainingDays = normalizeTrainingDays(profile.trainingDays, profile.workoutsPerWeek);
  const exercisesPerDay = 5;

  const planRows = [];
  let cursor = 0;
  for (const day of trainingDays) {
    for (let slot = 0; slot < exercisesPerDay; slot += 1) {
      const exercise = pool[(cursor + slot) % pool.length];
      if (!exercise) continue;

      planRows.push({
        dayNumber: day,
        exerciseName: exercise.name,
        sets: goalSetup.sets,
        reps: goalSetup.reps,
      });
    }
    cursor += exercisesPerDay;
  }

  await saveWorkoutPlan(profileId, planRows);
}
