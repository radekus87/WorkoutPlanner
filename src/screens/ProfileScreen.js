import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signOut } from 'firebase/auth';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GOOGLE_WEB_CLIENT_ID } from '@env';
import strings from '../localization/strings';
import { getLatestProfile } from '../db/database';
import { generateAndSaveWorkoutPlan } from '../services/workoutPlanService';
import {
  pullFromCloudByEmail,
  syncLatestProfileToCloud,
} from '../services/cloudSyncService';
import { getFirebaseAuth, isFirebaseConfigured } from '../services/firebaseClient';

function GoogleSignInButton({ onSignedIn }) {
  const auth = getFirebaseAuth();

  const signInWithGoogle = async () => {
    try {
      const webClientId = GOOGLE_WEB_CLIENT_ID;
      if (!webClientId) {
        Alert.alert('Google login failed', 'Missing GOOGLE_WEB_CLIENT_ID.');
        return;
      }
      GoogleSignin.configure({
        webClientId,
      });
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const result = await GoogleSignin.signIn();
      const idToken = result?.data?.idToken ?? result?.idToken;

      if (!idToken) {
        Alert.alert('Google login failed', 'Missing Google id token.');
        return;
      }
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, credential);
      await syncLatestProfileToCloud();
      onSignedIn?.(auth.currentUser ?? null);
      Alert.alert('Signed in', 'Google login successful. Data synced to cloud.');
    } catch (error) {
      Alert.alert('Google login failed', error.message);
    }
  };

  return (
    <Pressable style={styles.actionButton} onPress={signInWithGoogle}>
      <Text style={styles.actionButtonText}>Sign in with Google</Text>
    </Pressable>
  );
}

export function ProfileScreen({ onLogout }) {
  const [profile, setProfile] = useState(null);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const hasFirebaseConfig = isFirebaseConfigured();
  const auth = hasFirebaseConfig ? getFirebaseAuth() : null;
  const hasGoogleClientId = Boolean(GOOGLE_WEB_CLIENT_ID) && hasFirebaseConfig;

  useEffect(() => {
    const load = async () => {
      const latest = await getLatestProfile();
      if (latest) {
        setProfile(latest);
      }
    };

    load();
  }, []);

  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, setFirebaseUser);
  }, [auth]);

  const regeneratePlan = async () => {
    if (!profile) return;
    await generateAndSaveWorkoutPlan(profile.id, {
      gender: profile.gender,
      height: String(profile.height),
      weight: String(profile.weight),
      age: String(profile.age),
      goal: profile.goal,
      focusAreas: profile.focus_areas ?? [],
      experience: profile.experience,
      workoutsPerWeek: String(profile.workouts_per_week),
      trainingDays: profile.training_days ?? [],
      restSeconds: String(profile.rest_seconds ?? 60),
      equipment: profile.equipment,
    });
    try {
      await syncLatestProfileToCloud();
    } catch {
      // Plan remains saved locally if cloud sync fails.
    }
    Alert.alert('Done', 'Workout plan regenerated.');
  };

  const syncToCloud = async () => {
    if (!firebaseUser?.email) {
      Alert.alert('Google login required', 'Sign in with Google first.');
      return;
    }
    try {
      await syncLatestProfileToCloud();
      Alert.alert('Synced', 'Data uploaded to Firestore.');
    } catch (error) {
      Alert.alert('Sync failed', error.message);
    }
  };

  const restoreFromCloud = async () => {
    if (!firebaseUser?.email) {
      Alert.alert('Google login required', 'Sign in with Google first.');
      return;
    }
    try {
      await pullFromCloudByEmail(firebaseUser.email);
      const latest = await getLatestProfile();
      setProfile(latest);
      Alert.alert('Restored', 'Data downloaded from Firestore.');
    } catch (error) {
      Alert.alert('Restore failed', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Text style={styles.title}>{strings.profile.title}</Text>
      <Text style={styles.subtitle}>{strings.profile.subtitle}</Text>
      <Text style={styles.hint}>
        {firebaseUser?.email
          ? `Signed in as ${firebaseUser.email}`
          : 'Not signed in. Sign in with Google to sync.'}
      </Text>
      {hasGoogleClientId ? (
        <GoogleSignInButton onSignedIn={setFirebaseUser} />
      ) : (
        <View style={styles.missingConfigBox}>
          <Text style={styles.missingConfigTitle}>Google sign-in not configured</Text>
          <Text style={styles.hint}>
            Add FIREBASE_* and GOOGLE_WEB_CLIENT_ID to `.env`, then restart the app.
          </Text>
        </View>
      )}
      {firebaseUser ? (
        <Pressable
          style={[styles.actionButton, styles.secondaryActionButton]}
          onPress={async () => {
            await GoogleSignin.signOut().catch(() => {});
            if (auth) {
              await signOut(auth);
            }
            Alert.alert('Signed out', 'Google session ended.');
          }}
        >
          <Text style={styles.actionButtonText}>Sign out from Google</Text>
        </Pressable>
      ) : null}
      <Pressable style={styles.actionButton} onPress={regeneratePlan}>
        <Text style={styles.actionButtonText}>{strings.common.regenerate}</Text>
      </Pressable>
      <Pressable style={styles.actionButton} onPress={syncToCloud}>
        <Text style={styles.actionButtonText}>{strings.common.sync}</Text>
      </Pressable>
      <Pressable style={styles.actionButton} onPress={restoreFromCloud}>
        <Text style={styles.actionButtonText}>{strings.common.restore}</Text>
      </Pressable>
      <Button title={strings.common.logout} onPress={onLogout} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  hint: {
    color: '#64748b',
    fontSize: 12,
  },
  actionButton: {
    width: '100%',
    backgroundColor: '#2563eb',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  secondaryActionButton: {
    backgroundColor: '#475569',
  },
  missingConfigBox: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    padding: 12,
    gap: 6,
    backgroundColor: '#f8fafc',
  },
  missingConfigTitle: {
    fontWeight: '700',
    color: '#0f172a',
  },
});
