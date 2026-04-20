import * as SQLite from 'expo-sqlite';
import { exerciseLibrary } from '../data/exerciseLibrary';

let dbPromise;

function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('workout.db');
  }
  return dbPromise;
}

export async function initializeDatabase() {
  const db = await getDb();

  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS user_profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_code TEXT,
      gender TEXT NOT NULL,
      height INTEGER NOT NULL,
      weight INTEGER NOT NULL,
      age INTEGER NOT NULL,
      goal TEXT NOT NULL,
      focus_areas TEXT NOT NULL,
      experience TEXT NOT NULL,
      workouts_per_week INTEGER NOT NULL,
      training_days TEXT NOT NULL DEFAULT '[]',
      equipment TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      equipment TEXT NOT NULL,
      primary_muscle TEXT NOT NULL,
      difficulty TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workout_plan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL,
      day_number INTEGER NOT NULL,
      exercise_name TEXT NOT NULL,
      sets INTEGER NOT NULL,
      reps TEXT NOT NULL,
      FOREIGN KEY(profile_id) REFERENCES user_profile(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL,
      day_number INTEGER NOT NULL,
      completed_at TEXT NOT NULL,
      FOREIGN KEY(profile_id) REFERENCES user_profile(id) ON DELETE CASCADE
    );
  `);

  await db.execAsync(
    `ALTER TABLE user_profile ADD COLUMN account_code TEXT;`
  ).catch(() => {});
  await db.execAsync(
    `ALTER TABLE user_profile ADD COLUMN training_days TEXT NOT NULL DEFAULT '[]';`
  ).catch(() => {});

  await seedExercises();
}

async function seedExercises() {
  const db = await getDb();
  const row = await db.getFirstAsync('SELECT COUNT(*) as count FROM exercises;');
  const count = row?.count ?? 0;

  if (count > 0) return;

  for (const exercise of exerciseLibrary) {
    await db.runAsync(
      `INSERT INTO exercises (name, equipment, primary_muscle, difficulty)
       VALUES (?, ?, ?, ?);`,
      [exercise.name, exercise.equipment, exercise.primaryMuscle, exercise.difficulty]
    );
  }
}

export async function saveOnboardingProfile(profile) {
  const db = await getDb();
  await db.runAsync('DELETE FROM workout_plan;');
  await db.runAsync('DELETE FROM user_profile;');

  const createdAt = new Date().toISOString();
  const result = await db.runAsync(
    `INSERT INTO user_profile
    (account_code, gender, height, weight, age, goal, focus_areas, experience, workouts_per_week, training_days, equipment, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      profile.accountCode ?? null,
      profile.gender,
      Number(profile.height),
      Number(profile.weight),
      Number(profile.age),
      profile.goal,
      JSON.stringify(profile.focusAreas),
      profile.experience,
      Number(profile.workoutsPerWeek),
      JSON.stringify(profile.trainingDays ?? []),
      profile.equipment,
      createdAt,
    ]
  );

  return result.lastInsertRowId;
}

export async function getLatestProfile() {
  const db = await getDb();
  const row = await db.getFirstAsync(
    `SELECT * FROM user_profile ORDER BY id DESC LIMIT 1;`
  );

  if (!row) return null;

  return {
    ...row,
    focus_areas: JSON.parse(row.focus_areas ?? '[]'),
    training_days: JSON.parse(row.training_days ?? '[]'),
  };
}

export async function updateProfileAccountCode(profileId, accountCode) {
  const db = await getDb();
  await db.runAsync(`UPDATE user_profile SET account_code = ? WHERE id = ?;`, [
    accountCode,
    profileId,
  ]);
}

export async function getExercisesForEquipment(equipment) {
  const db = await getDb();

  if (equipment === 'home-gym' || equipment === 'full-gym') {
    return db.getAllAsync(
      `SELECT * FROM exercises WHERE equipment IN ('bodyweight', 'dumbbells', 'full-gym');`
    );
  }

  return db.getAllAsync(
    `SELECT * FROM exercises WHERE equipment IN ('bodyweight', ?);`,
    [equipment]
  );
}

export async function saveWorkoutPlan(profileId, planRows) {
  const db = await getDb();
  await db.runAsync('DELETE FROM workout_plan WHERE profile_id = ?;', [profileId]);

  for (const row of planRows) {
    await db.runAsync(
      `INSERT INTO workout_plan (profile_id, day_number, exercise_name, sets, reps)
       VALUES (?, ?, ?, ?, ?);`,
      [profileId, row.dayNumber, row.exerciseName, row.sets, row.reps]
    );
  }
}

export async function getWorkoutPlan(profileId) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT day_number, exercise_name, sets, reps
     FROM workout_plan
     WHERE profile_id = ?
     ORDER BY day_number ASC, id ASC;`,
    [profileId]
  );
}

export async function markWorkoutDayCompleted(profileId, dayNumber) {
  const db = await getDb();
  const completedAt = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO workout_sessions (profile_id, day_number, completed_at)
     VALUES (?, ?, ?);`,
    [profileId, dayNumber, completedAt]
  );
}

export async function getWorkoutSessions(profileId) {
  const db = await getDb();
  return db.getAllAsync(
    `SELECT day_number, completed_at
     FROM workout_sessions
     WHERE profile_id = ?
     ORDER BY completed_at DESC;`,
    [profileId]
  );
}

export async function replaceLocalDataFromCloud(payload) {
  const db = await getDb();
  await db.runAsync('DELETE FROM workout_sessions;');
  await db.runAsync('DELETE FROM workout_plan;');
  await db.runAsync('DELETE FROM user_profile;');

  const profileResult = await db.runAsync(
    `INSERT INTO user_profile
    (account_code, gender, height, weight, age, goal, focus_areas, experience, workouts_per_week, training_days, equipment, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      payload.profile.account_code ?? null,
      payload.profile.gender,
      Number(payload.profile.height),
      Number(payload.profile.weight),
      Number(payload.profile.age),
      payload.profile.goal,
      JSON.stringify(payload.profile.focus_areas ?? []),
      payload.profile.experience,
      Number(payload.profile.workouts_per_week),
      JSON.stringify(payload.profile.training_days ?? []),
      payload.profile.equipment,
      payload.profile.created_at ?? new Date().toISOString(),
    ]
  );

  const profileId = profileResult.lastInsertRowId;

  for (const row of payload.plan ?? []) {
    await db.runAsync(
      `INSERT INTO workout_plan (profile_id, day_number, exercise_name, sets, reps)
       VALUES (?, ?, ?, ?, ?);`,
      [profileId, row.day_number, row.exercise_name, row.sets, row.reps]
    );
  }

  for (const session of payload.sessions ?? []) {
    await db.runAsync(
      `INSERT INTO workout_sessions (profile_id, day_number, completed_at)
       VALUES (?, ?, ?);`,
      [profileId, session.day_number, session.completed_at]
    );
  }

  return profileId;
}
