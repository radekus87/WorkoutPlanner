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
  const workoutsPerWeek = Math.max(2, Math.min(6, Number(profile.workoutsPerWeek) || 3));
  const exercisesPerDay = 5;

  const planRows = [];
  let cursor = 0;
  for (let day = 1; day <= workoutsPerWeek; day += 1) {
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
