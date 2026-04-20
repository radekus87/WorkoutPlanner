import { getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  FIREBASE_API_KEY,
  FIREBASE_APP_ID,
  FIREBASE_AUTH_DOMAIN,
  FIREBASE_MESSAGING_SENDER_ID,
  FIREBASE_PROJECT_ID,
  FIREBASE_STORAGE_BUCKET,
} from '@env';

const firebaseConfig = {
  apiKey: FIREBASE_API_KEY,
  authDomain: FIREBASE_AUTH_DOMAIN,
  projectId: FIREBASE_PROJECT_ID,
  storageBucket: FIREBASE_STORAGE_BUCKET,
  messagingSenderId: FIREBASE_MESSAGING_SENDER_ID,
  appId: FIREBASE_APP_ID,
};

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

export function ensureFirebaseConfigured() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Add FIREBASE_* env vars.');
  }
}

export function getFirebaseApp() {
  ensureFirebaseConfigured();
  return getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
}

let firebaseAuth;

export function getFirebaseAuth() {
  if (firebaseAuth) return firebaseAuth;

  const app = getFirebaseApp();

  if (Platform.OS === 'web') {
    firebaseAuth = getAuth(app);
    return firebaseAuth;
  }

  try {
    firebaseAuth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    // initializeAuth can throw when Auth was already initialized for this app.
    firebaseAuth = getAuth(app);
  }

  return firebaseAuth;
}

export function getFirebaseFirestore() {
  return getFirestore(getFirebaseApp());
}
