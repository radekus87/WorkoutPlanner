import SQLite from 'react-native-sqlite-storage';
import { exerciseLibrary } from '../data/exerciseLibrary';

let dbPromise;

function getDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      SQLite.enablePromise(false);
      SQLite.openDatabase(
        { name: 'workout.db', location: 'default' },
        (db) => resolve(db),
        (error) => reject(error)
      );
    });
  }
  return dbPromise;
}

function execSql(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.transaction(
      (tx) => {
        tx.executeSql(
          sql,
          params,
          (_, result) => resolve(result),
          (_, error) => {
            reject(error);
            return false;
          }
        );
      },
      (error) => reject(error)
    );
  });
}

function splitStatements(sql) {
  return String(sql)
    .split(';')
    .map((stmt) => stmt.trim())
    .filter(Boolean);
}

async function execBatch(db, sql) {
  const statements = splitStatements(sql);
  for (const statement of statements) {
    await execSql(db, `${statement};`);
  }
}

function rowsToArray(result) {
  const items = [];
  const length = result?.rows?.length ?? 0;
  for (let i = 0; i < length; i += 1) {
    items.push(result.rows.item(i));
  }
  return items;
}

function clampRestSeconds(value) {
  return Math.max(30, Math.min(120, Number(value) || 60));
}

function deriveRestSecondsFromProfile(profile) {
  let seconds = 75;

  if (profile.experience === 'beginner') seconds = 90;
  if (profile.experience === 'intermediate') seconds = 75;
  if (profile.experience === 'advanced') seconds = 60;

  if (profile.goal === 'fat-loss') seconds -= 10;

  const workoutsPerWeek = Number(profile.workoutsPerWeek) || 3;
  if (workoutsPerWeek >= 5) seconds -= 5;

  const age = Number(profile.age) || 30;
  if (age >= 45) seconds += 10;

  return clampRestSeconds(Math.round(seconds / 5) * 5);
}

export async function initializeDatabase() {
  const db = await getDb();

  await execBatch(db, `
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
      rest_seconds INTEGER NOT NULL DEFAULT 60,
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

    CREATE TABLE IF NOT EXISTS workout_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL,
      day_number INTEGER NOT NULL,
      status TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL,
      total_rest_seconds INTEGER NOT NULL,
      completed_sets INTEGER NOT NULL,
      calories_burned INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(profile_id) REFERENCES user_profile(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS workout_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_id INTEGER NOT NULL,
      day_number INTEGER NOT NULL,
      exercise_index INTEGER NOT NULL,
      set_index INTEGER NOT NULL,
      is_resting INTEGER NOT NULL,
      rest_remaining INTEGER NOT NULL,
      workout_seconds INTEGER NOT NULL,
      exercise_seconds INTEGER NOT NULL,
      total_rest_seconds INTEGER NOT NULL,
      active_seconds_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(profile_id, day_number),
      FOREIGN KEY(profile_id) REFERENCES user_profile(id) ON DELETE CASCADE
    );
  `);

  await execSql(
    db,
    `ALTER TABLE user_profile ADD COLUMN account_code TEXT;`
  ).catch(() => {});
  await execSql(
    db,
    `ALTER TABLE user_profile ADD COLUMN training_days TEXT NOT NULL DEFAULT '[]';`
  ).catch(() => {});
  await execSql(
    db,
    `ALTER TABLE user_profile ADD COLUMN rest_seconds INTEGER NOT NULL DEFAULT 60;`
  ).catch(() => {});

  await seedExercises();
}

async function seedExercises() {
  const db = await getDb();
  const result = await execSql(db, 'SELECT COUNT(*) as count FROM exercises;');
  const row = rowsToArray(result)[0];
  const count = row?.count ?? 0;

  if (count > 0) return;

  for (const exercise of exerciseLibrary) {
    await execSql(
      db,
      `INSERT INTO exercises (name, equipment, primary_muscle, difficulty)
       VALUES (?, ?, ?, ?);`,
      [exercise.name, exercise.equipment, exercise.primaryMuscle, exercise.difficulty]
    );
  }
}

export async function saveOnboardingProfile(profile) {
  const db = await getDb();
  await execSql(db, 'DELETE FROM workout_plan;');
  await execSql(db, 'DELETE FROM user_profile;');

  const createdAt = new Date().toISOString();
  const result = await execSql(
    db,
    `INSERT INTO user_profile
    (account_code, gender, height, weight, age, goal, focus_areas, experience, workouts_per_week, training_days, rest_seconds, equipment, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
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
      deriveRestSecondsFromProfile(profile),
      profile.equipment,
      createdAt,
    ]
  );

  return result.insertId;
}

export async function getLatestProfile() {
  const db = await getDb();
  const result = await execSql(
    db,
    `SELECT * FROM user_profile ORDER BY id DESC LIMIT 1;`
  );
  const row = rowsToArray(result)[0];

  if (!row) return null;

  return {
    ...row,
    focus_areas: JSON.parse(row.focus_areas ?? '[]'),
    training_days: JSON.parse(row.training_days ?? '[]'),
  };
}

export async function updateProfileAccountCode(profileId, accountCode) {
  const db = await getDb();
  await execSql(db, `UPDATE user_profile SET account_code = ? WHERE id = ?;`, [
    accountCode,
    profileId,
  ]);
}

export async function getExercisesForEquipment(equipment) {
  const db = await getDb();

  if (equipment === 'home-gym' || equipment === 'full-gym') {
    const result = await execSql(
      db,
      `SELECT * FROM exercises WHERE equipment IN ('bodyweight', 'dumbbells', 'full-gym');`
    );
    return rowsToArray(result);
  }

  const result = await execSql(
    db,
    `SELECT * FROM exercises WHERE equipment IN ('bodyweight', ?);`,
    [equipment]
  );
  return rowsToArray(result);
}

export async function saveWorkoutPlan(profileId, planRows) {
  const db = await getDb();
  await execSql(db, 'DELETE FROM workout_plan WHERE profile_id = ?;', [profileId]);

  for (const row of planRows) {
    await execSql(
      db,
      `INSERT INTO workout_plan (profile_id, day_number, exercise_name, sets, reps)
       VALUES (?, ?, ?, ?, ?);`,
      [profileId, row.dayNumber, row.exerciseName, row.sets, row.reps]
    );
  }
}

export async function getWorkoutPlan(profileId) {
  const db = await getDb();
  const result = await execSql(
    db,
    `SELECT day_number, exercise_name, sets, reps
     FROM workout_plan
     WHERE profile_id = ?
     ORDER BY day_number ASC, id ASC;`,
    [profileId]
  );
  return rowsToArray(result);
}

export async function markWorkoutDayCompleted(profileId, dayNumber) {
  const db = await getDb();
  const completedAt = new Date().toISOString();
  await execSql(
    db,
    `DELETE FROM workout_progress WHERE profile_id = ? AND day_number = ?;`,
    [profileId, dayNumber]
  );
  await execSql(
    db,
    `INSERT INTO workout_sessions (profile_id, day_number, completed_at)
     VALUES (?, ?, ?);`,
    [profileId, dayNumber, completedAt]
  );
}

export async function getWorkoutSessions(profileId) {
  const db = await getDb();
  const result = await execSql(
    db,
    `SELECT day_number, completed_at
     FROM workout_sessions
     WHERE profile_id = ?
     ORDER BY completed_at DESC;`,
    [profileId]
  );
  return rowsToArray(result);
}

export async function saveWorkoutProgress(profileId, dayNumber, progress) {
  const db = await getDb();
  await execSql(
    db,
    `DELETE FROM workout_progress WHERE profile_id = ? AND day_number <> ?;`,
    [profileId, dayNumber]
  );
  await execSql(
    db,
    `INSERT INTO workout_progress
    (profile_id, day_number, exercise_index, set_index, is_resting, rest_remaining, workout_seconds, exercise_seconds, total_rest_seconds, active_seconds_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(profile_id, day_number)
    DO UPDATE SET
      exercise_index = excluded.exercise_index,
      set_index = excluded.set_index,
      is_resting = excluded.is_resting,
      rest_remaining = excluded.rest_remaining,
      workout_seconds = excluded.workout_seconds,
      exercise_seconds = excluded.exercise_seconds,
      total_rest_seconds = excluded.total_rest_seconds,
      active_seconds_json = excluded.active_seconds_json,
      updated_at = excluded.updated_at;`,
    [
      profileId,
      dayNumber,
      Number(progress.exerciseIndex) || 0,
      Number(progress.setIndex) || 1,
      progress.isResting ? 1 : 0,
      Number(progress.restRemaining) || 0,
      Number(progress.workoutSeconds) || 0,
      Number(progress.exerciseSeconds) || 0,
      Number(progress.totalRestSeconds) || 0,
      JSON.stringify(progress.activeSecondsByExercise ?? {}),
      new Date().toISOString(),
    ]
  );
}

export async function getWorkoutProgress(profileId, dayNumber) {
  const db = await getDb();
  const result = await execSql(
    db,
    `SELECT * FROM workout_progress WHERE profile_id = ? AND day_number = ? LIMIT 1;`,
    [profileId, dayNumber]
  );
  const row = rowsToArray(result)[0];
  if (!row) return null;
  return {
    exerciseIndex: row.exercise_index,
    setIndex: row.set_index,
    isResting: Boolean(row.is_resting),
    restRemaining: row.rest_remaining,
    workoutSeconds: row.workout_seconds,
    exerciseSeconds: row.exercise_seconds,
    totalRestSeconds: row.total_rest_seconds,
    activeSecondsByExercise: JSON.parse(row.active_seconds_json ?? '{}'),
  };
}

export async function getPausedWorkoutProgress(profileId) {
  const db = await getDb();
  const result = await execSql(
    db,
    `SELECT * FROM workout_progress WHERE profile_id = ? ORDER BY updated_at DESC LIMIT 1;`,
    [profileId]
  );
  const row = rowsToArray(result)[0];
  if (!row) return null;
  return {
    dayNumber: row.day_number,
    exerciseIndex: row.exercise_index,
    setIndex: row.set_index,
    isResting: Boolean(row.is_resting),
    restRemaining: row.rest_remaining,
    workoutSeconds: row.workout_seconds,
    exerciseSeconds: row.exercise_seconds,
    totalRestSeconds: row.total_rest_seconds,
    activeSecondsByExercise: JSON.parse(row.active_seconds_json ?? '{}'),
    updatedAt: row.updated_at,
  };
}

export async function clearWorkoutProgress(profileId, dayNumber) {
  const db = await getDb();
  await execSql(
    db,
    `DELETE FROM workout_progress WHERE profile_id = ? AND day_number = ?;`,
    [profileId, dayNumber]
  );
}

export async function saveWorkoutHistory(profileId, payload) {
  const db = await getDb();
  await execSql(
    db,
    `INSERT INTO workout_history
    (profile_id, day_number, status, duration_seconds, total_rest_seconds, completed_sets, calories_burned, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      profileId,
      Number(payload.dayNumber) || 0,
      payload.status ?? 'ended',
      Number(payload.durationSeconds) || 0,
      Number(payload.totalRestSeconds) || 0,
      Number(payload.completedSets) || 0,
      Number(payload.caloriesBurned) || 0,
      payload.createdAt ?? new Date().toISOString(),
    ]
  );
}

export async function getWorkoutHistory(profileId, limit = 30) {
  const db = await getDb();
  const result = await execSql(
    db,
    `SELECT day_number, status, duration_seconds, total_rest_seconds, completed_sets, calories_burned, created_at
     FROM workout_history
     WHERE profile_id = ?
     ORDER BY created_at DESC
     LIMIT ?;`,
    [profileId, Number(limit) || 30]
  );
  return rowsToArray(result);
}

export async function replaceLocalDataFromCloud(payload) {
  const db = await getDb();
  await execSql(db, 'DELETE FROM workout_sessions;');
  await execSql(db, 'DELETE FROM workout_plan;');
  await execSql(db, 'DELETE FROM user_profile;');

  const profileResult = await execSql(
    db,
    `INSERT INTO user_profile
    (account_code, gender, height, weight, age, goal, focus_areas, experience, workouts_per_week, training_days, rest_seconds, equipment, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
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
      clampRestSeconds(payload.profile.rest_seconds),
      payload.profile.equipment,
      payload.profile.created_at ?? new Date().toISOString(),
    ]
  );

  const profileId = profileResult.insertId;

  for (const row of payload.plan ?? []) {
    await execSql(
      db,
      `INSERT INTO workout_plan (profile_id, day_number, exercise_name, sets, reps)
       VALUES (?, ?, ?, ?, ?);`,
      [profileId, row.day_number, row.exercise_name, row.sets, row.reps]
    );
  }

  for (const session of payload.sessions ?? []) {
    await execSql(
      db,
      `INSERT INTO workout_sessions (profile_id, day_number, completed_at)
       VALUES (?, ?, ?);`,
      [profileId, session.day_number, session.completed_at]
    );
  }

  return profileId;
}
