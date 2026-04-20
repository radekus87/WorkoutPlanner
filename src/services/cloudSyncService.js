import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  getLatestProfile,
  getWorkoutPlan,
  getWorkoutSessions,
  replaceLocalDataFromCloud,
} from '../db/database';
import {
  ensureFirebaseConfigured,
  getFirebaseAuth,
  getFirebaseFirestore,
  isFirebaseConfigured,
} from './firebaseClient';

export async function pushToCloudByEmail(email) {
  ensureFirebaseConfigured();
  const profile = await getLatestProfile();
  if (!profile) throw new Error('No local profile to sync.');

  const plan = await getWorkoutPlan(profile.id);
  const sessions = await getWorkoutSessions(profile.id);
  const db = getFirebaseFirestore();
  const documentId = email.trim().toLowerCase();

  await setDoc(doc(db, 'accounts', documentId), {
    profile: {
      email: documentId,
      gender: profile.gender,
      height: profile.height,
      weight: profile.weight,
      age: profile.age,
      goal: profile.goal,
      focus_areas: profile.focus_areas,
      experience: profile.experience,
      workouts_per_week: profile.workouts_per_week,
      training_days: profile.training_days ?? [],
      rest_seconds: profile.rest_seconds ?? 60,
      equipment: profile.equipment,
      created_at: profile.created_at,
    },
    plan,
    sessions,
    updatedAt: new Date().toISOString(),
  });
}

export async function pullFromCloudByEmail(email) {
  ensureFirebaseConfigured();
  const db = getFirebaseFirestore();
  const documentId = email.trim().toLowerCase();
  const snapshot = await getDoc(doc(db, 'accounts', documentId));
  if (!snapshot.exists()) {
    throw new Error('Account not found in cloud.');
  }

  const payload = snapshot.data();
  if (!payload.profile) {
    throw new Error('Cloud account has no profile data.');
  }

  await replaceLocalDataFromCloud(payload);
}

export async function syncLatestProfileToCloud() {
  if (!isFirebaseConfigured()) {
    return;
  }
  const auth = getFirebaseAuth();
  const email = auth.currentUser?.email;
  if (!email) {
    return;
  }

  await pushToCloudByEmail(email);
}
