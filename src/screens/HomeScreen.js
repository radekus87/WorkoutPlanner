import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import strings from '../localization/strings';
import {
  getLatestProfile,
  getWorkoutPlan,
  getWorkoutSessions,
  markWorkoutDayCompleted,
} from '../db/database';
import { syncLatestProfileToCloud } from '../services/cloudSyncService';

export function HomeScreen() {
  const [planRows, setPlanRows] = useState([]);
  const [completedDays, setCompletedDays] = useState(new Set());
  const [profileId, setProfileId] = useState(null);

  const loadPlan = useCallback(async () => {
    const profile = await getLatestProfile();
    if (!profile) return;
    setProfileId(profile.id);
    const [rows, sessions] = await Promise.all([
      getWorkoutPlan(profile.id),
      getWorkoutSessions(profile.id),
    ]);
    setPlanRows(rows);
    setCompletedDays(new Set(sessions.map((item) => item.day_number)));
  }, []);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  useFocusEffect(
    useCallback(() => {
      loadPlan();
    }, [loadPlan])
  );

  const groupedPlan = planRows.reduce((acc, row) => {
    if (!acc[row.day_number]) {
      acc[row.day_number] = [];
    }
    acc[row.day_number].push(row);
    return acc;
  }, {});

  const dayKeys = Object.keys(groupedPlan).map(Number).sort((a, b) => a - b);
  const weekdayLabels = {
    1: strings.common.weekdays.monday,
    2: strings.common.weekdays.tuesday,
    3: strings.common.weekdays.wednesday,
    4: strings.common.weekdays.thursday,
    5: strings.common.weekdays.friday,
    6: strings.common.weekdays.saturday,
    7: strings.common.weekdays.sunday,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{strings.home.title}</Text>
        <Text style={styles.subtitle}>{strings.home.subtitle}</Text>

        {dayKeys.length === 0 ? (
          <Text style={styles.empty}>{strings.home.noPlan}</Text>
        ) : (
          dayKeys.map((day) => (
            <View key={day} style={styles.dayCard}>
              <Text style={styles.dayTitle}>
                {weekdayLabels[day] ?? `${strings.home.day} ${day}`}
              </Text>
              <Pressable
                style={[
                  styles.doneButton,
                  completedDays.has(day) && styles.doneButtonCompleted,
                ]}
                onPress={async () => {
                  if (!profileId) return;
                  await markWorkoutDayCompleted(profileId, day);
                  try {
                    await syncLatestProfileToCloud();
                  } catch {
                    // Keep the app usable even if cloud sync is temporarily unavailable.
                  }
                  await loadPlan();
                }}
              >
                <Text style={styles.doneButtonText}>
                  {completedDays.has(day) ? strings.common.completed : strings.common.done}
                </Text>
              </Pressable>
              {groupedPlan[day].map((item, index) => (
                <Text key={`${item.exercise_name}-${index}`} style={styles.exercise}>
                  - {item.exercise_name} ({item.sets} x {item.reps})
                </Text>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 24,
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
  empty: {
    color: '#64748b',
    marginTop: 8,
  },
  dayCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    gap: 6,
    marginTop: 8,
  },
  dayTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
  },
  doneButton: {
    marginTop: 4,
    marginBottom: 4,
    backgroundColor: '#2563eb',
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  doneButtonCompleted: {
    backgroundColor: '#16a34a',
  },
  doneButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  exercise: {
    color: '#334155',
  },
});
