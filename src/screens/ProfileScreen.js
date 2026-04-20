import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signOut } from 'firebase/auth';
import { SafeAreaView } from 'react-native-safe-area-context';
import strings from '../localization/strings';
import { getLatestProfile } from '../db/database';
import { generateAndSaveWorkoutPlan } from '../services/workoutPlanService';
import {
  pullFromCloudByEmail,
  syncLatestProfileToCloud,
} from '../services/cloudSyncService';
import { getFirebaseAuth } from '../services/firebaseClient';

WebBrowser.maybeCompleteAuthSession();

function GoogleSignInButton({ onSignedIn }) {
  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });

  const auth = getFirebaseAuth();

  useEffect(() => {
    const loginWithGoogle = async () => {
      if (response?.type !== 'success') return;
      const idToken = response.params?.id_token;
      if (!idToken) {
        Alert.alert('Google login failed', 'Missing Google id token.');
        return;
      }

      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(auth, credential);
      await syncLatestProfileToCloud();
      onSignedIn?.(auth.currentUser ?? null);
      Alert.alert('Signed in', 'Google login successful. Data synced to cloud.');
    };

    loginWithGoogle().catch((error) => {
      Alert.alert('Google login failed', error.message);
    });
  }, [auth, onSignedIn, response]);

  return (
    <Pressable
      style={styles.actionButton}
      onPress={() => promptAsync()}
      disabled={!request}
    >
      <Text style={styles.actionButtonText}>Sign in with Google</Text>
    </Pressable>
  );
}

export function ProfileScreen({ onLogout }) {
  const [profile, setProfile] = useState(null);
  const [firebaseUser, setFirebaseUser] = useState(null);
  const auth = getFirebaseAuth();
  const hasGoogleClientId =
    Platform.OS === 'android'
      ? Boolean(process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID)
      : Platform.OS === 'ios'
        ? Boolean(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID)
        : Boolean(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);

  useEffect(() => {
    const load = async () => {
      const latest = await getLatestProfile();
      if (latest) {
        setProfile(latest);
      }
    };

    load();
  }, []);

  useEffect(() => onAuthStateChanged(auth, setFirebaseUser), [auth]);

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
            Add
            {Platform.OS === 'android'
              ? ' EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID'
              : Platform.OS === 'ios'
                ? ' EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID'
                : ' EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID'}{' '}
            to `.env`, then restart the app.
          </Text>
        </View>
      )}
      {firebaseUser ? (
        <Pressable
          style={[styles.actionButton, styles.secondaryActionButton]}
          onPress={async () => {
            await signOut(auth);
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
