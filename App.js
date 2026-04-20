import { useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Alert } from 'react-native';
import { RootNavigator } from './src/navigation/RootNavigator';
import {
  getLatestProfile,
  initializeDatabase,
  saveOnboardingProfile,
} from './src/db/database';
import { generateAndSaveWorkoutPlan } from './src/services/workoutPlanService';
import { syncLatestProfileToCloud } from './src/services/cloudSyncService';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAppReady, setIsAppReady] = useState(false);

  useEffect(() => {
    const boot = async () => {
      await initializeDatabase();
      const profile = await getLatestProfile();
      if (profile) {
        setIsLoggedIn(true);
      }
      setIsAppReady(true);
    };

    boot();
  }, []);

  const handleOnboardingComplete = async (profile) => {
    const profileId = await saveOnboardingProfile(profile);
    await generateAndSaveWorkoutPlan(profileId, profile);

    try {
      await syncLatestProfileToCloud();
    } catch (error) {
      Alert.alert(
        'Cloud sync warning',
        `User data saved locally, but Firestore sync failed: ${error.message}`
      );
    }

    setIsLoggedIn(true);
  };

  if (!isAppReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <RootNavigator
        isLoggedIn={isLoggedIn}
        onLogin={handleOnboardingComplete}
        onLogout={() => setIsLoggedIn(false)}
      />
      <StatusBar barStyle="dark-content" />
    </SafeAreaProvider>
  );
}
