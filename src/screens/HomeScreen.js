import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import strings from '../localization/strings';
import {
  getLatestProfile,
  getWorkoutHistory,
  getPausedWorkoutProgress,
  getWorkoutProgress,
  getWorkoutPlan,
  getWorkoutSessions,
} from '../db/database';

const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toWeekdayNumber(jsDay) {
  return jsDay === 0 ? 7 : jsDay;
}

function startOfWeek(date) {
  const copy = new Date(date);
  const day = toWeekdayNumber(copy.getDay());
  copy.setDate(copy.getDate() - (day - 1));
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function dateKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function formatDateLabel(date) {
  return date.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
}

function getNextDateForWeekday(dayNumber) {
  const now = new Date();
  const today = toWeekdayNumber(now.getDay());
  const diff = (dayNumber - today + 7) % 7;
  const target = new Date(now);
  target.setDate(now.getDate() + diff);
  return target;
}

function normalizeRestSeconds(value) {
  return Math.max(30, Math.min(120, Number(value) || 60));
}

function formatDuration(seconds) {
  const mins = Math.floor((Number(seconds) || 0) / 60);
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs > 0) return `${hrs}h ${rem}m`;
  return `${rem}m`;
}

export function HomeScreen({ navigation }) {
  const [planRows, setPlanRows] = useState([]);
  const [completedDays, setCompletedDays] = useState(new Set());
  const [pausedWorkout, setPausedWorkout] = useState(null);
  const [profileId, setProfileId] = useState(null);
  const [profileWeight, setProfileWeight] = useState(75);
  const [restSeconds, setRestSeconds] = useState(60);
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarView, setCalendarView] = useState('week');
  const [showDayModal, setShowDayModal] = useState(false);

  const loadPlan = useCallback(async () => {
    const profile = await getLatestProfile();
    if (!profile) return;
    setProfileId(profile.id);
    setProfileWeight(Number(profile.weight) || 75);
    setRestSeconds(normalizeRestSeconds(profile.rest_seconds));
    const [rows, sessions, history, paused] = await Promise.all([
      getWorkoutPlan(profile.id),
      getWorkoutSessions(profile.id),
      getWorkoutHistory(profile.id, 20),
      getPausedWorkoutProgress(profile.id),
    ]);
    setPlanRows(rows);
    setCompletedDays(new Set(sessions.map((item) => item.day_number)));
    setWorkoutHistory(history);
    setPausedWorkout(paused);
  }, []);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  useFocusEffect(
    useCallback(() => {
      loadPlan();
    }, [loadPlan])
  );

  const groupedPlan = useMemo(() => planRows.reduce((acc, row) => {
    if (!acc[row.day_number]) {
      acc[row.day_number] = [];
    }
    acc[row.day_number].push(row);
    return acc;
  }, {}), [planRows]);

  const trainingDays = useMemo(
    () => Object.keys(groupedPlan).map(Number).sort((a, b) => a - b),
    [groupedPlan]
  );

  const visibleDates = useMemo(() => {
    if (calendarView === 'week') {
      const start = startOfWeek(selectedDate);
      return Array.from({ length: 7 }, (_, idx) => {
        const date = new Date(start);
        date.setDate(start.getDate() + idx);
        return date;
      });
    }

    const monthStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const monthEnd = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
    const gridStart = startOfWeek(monthStart);
    const days = [];
    const cursor = new Date(gridStart);
    while (days.length < 42) {
      days.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    const lastVisible = days[days.length - 1];
    if (lastVisible < monthEnd) {
      while (days[days.length - 1] < monthEnd) {
        const next = new Date(days[days.length - 1]);
        next.setDate(next.getDate() + 1);
        days.push(next);
      }
    }
    return days;
  }, [calendarView, selectedDate]);

  const selectedDayNumber = toWeekdayNumber(selectedDate.getDay());
  const selectedDayExercises = groupedPlan[selectedDayNumber] ?? [];

  const nearestWorkout = useMemo(() => {
    if (trainingDays.length === 0) return null;
    const now = new Date();
    for (let offset = 0; offset < 14; offset += 1) {
      const date = new Date(now);
      date.setDate(now.getDate() + offset);
      const day = toWeekdayNumber(date.getDay());
      const isPlanned = trainingDays.includes(day);
      const isCompleted = completedDays.has(day);
      if (isPlanned && !isCompleted) {
        return {
          date,
          dayNumber: day,
          exercises: groupedPlan[day] ?? [],
        };
      }
    }
    return null;
  }, [completedDays, groupedPlan, trainingDays]);

  const pausedWorkoutDetails = useMemo(() => {
    if (!pausedWorkout) return null;
    const dayNumber = Number(pausedWorkout.dayNumber);
    const exercises = groupedPlan[dayNumber] ?? [];
    if (exercises.length === 0) return null;
    return {
      dayNumber,
      exercises,
      date: getNextDateForWeekday(dayNumber),
      savedProgress: pausedWorkout,
    };
  }, [groupedPlan, pausedWorkout]);

  const weeklyStats = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 6);
    weekAgo.setHours(0, 0, 0, 0);

    const weekly = workoutHistory.filter((item) => {
      const ts = new Date(item.created_at);
      return ts >= weekAgo && ts <= now;
    });

    return {
      sessions: weekly.length,
      calories: weekly.reduce((sum, item) => sum + (Number(item.calories_burned) || 0), 0),
      duration: weekly.reduce((sum, item) => sum + (Number(item.duration_seconds) || 0), 0),
    };
  }, [workoutHistory]);

  const openDayDetails = (date) => {
    setSelectedDate(date);
    setShowDayModal(true);
  };

  const startWorkout = async ({ dayNumber, exercises, date, forcedProgress }) => {
    if (!profileId || exercises.length === 0) return;
    const savedProgress = forcedProgress ?? (await getWorkoutProgress(profileId, dayNumber));
    navigation.navigate('WorkoutSession', {
      profileId,
      dayNumber,
      dayLabel: formatDateLabel(date),
      exercises,
      restSeconds: normalizeRestSeconds(restSeconds),
      profileWeight,
      savedProgress,
    });
    setShowDayModal(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Workout Calendar</Text>
        <Text style={styles.subtitle}>Plan your week and launch workouts from here.</Text>

        <View style={styles.switchRow}>
          <Pressable
            style={[styles.switchButton, calendarView === 'week' && styles.switchButtonActive]}
            onPress={() => setCalendarView('week')}
          >
            <Text style={[styles.switchButtonText, calendarView === 'week' && styles.switchButtonTextActive]}>
              Week
            </Text>
          </Pressable>
          <Pressable
            style={[styles.switchButton, calendarView === 'month' && styles.switchButtonActive]}
            onPress={() => setCalendarView('month')}
          >
            <Text style={[styles.switchButtonText, calendarView === 'month' && styles.switchButtonTextActive]}>
              Month
            </Text>
          </Pressable>
        </View>

        <View style={styles.calendarHeader}>
          {WEEKDAY_SHORT.map((day) => (
            <Text key={day} style={styles.weekdayLabel}>{day}</Text>
          ))}
        </View>
        <View style={styles.calendarGrid}>
          {visibleDates.map((date) => {
            const dayNumber = toWeekdayNumber(date.getDay());
            const isTrainingDay = trainingDays.includes(dayNumber);
            const isCompleted = completedDays.has(dayNumber);
            const isSelected = isSameDay(date, selectedDate);
            const inCurrentMonth = date.getMonth() === selectedDate.getMonth();
            return (
              <Pressable
                key={dateKey(date)}
                style={[
                  styles.dayCell,
                  isSelected && styles.dayCellSelected,
                  !inCurrentMonth && calendarView === 'month' && styles.dayCellMuted,
                ]}
                onPress={() => openDayDetails(date)}
              >
                <Text style={[styles.dayCellText, isSelected && styles.dayCellTextSelected]}>
                  {date.getDate()}
                </Text>
                {isTrainingDay ? (
                  <View style={[styles.dot, isCompleted && styles.dotCompleted]} />
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {pausedWorkoutDetails ? (
          <View style={styles.pausedCard}>
            <Text style={styles.pausedTitle}>Paused workout</Text>
            <Text style={styles.nextCardDate}>{formatDateLabel(pausedWorkoutDetails.date)}</Text>
            <Text style={styles.nextCardSubtitle}>
              Resume from exercise {pausedWorkoutDetails.savedProgress.exerciseIndex + 1}, set{' '}
              {pausedWorkoutDetails.savedProgress.setIndex}
            </Text>
            <Pressable
              style={styles.startButton}
              onPress={() =>
                startWorkout({
                  dayNumber: pausedWorkoutDetails.dayNumber,
                  exercises: pausedWorkoutDetails.exercises,
                  date: pausedWorkoutDetails.date,
                  forcedProgress: pausedWorkoutDetails.savedProgress,
                })
              }
            >
              <Text style={styles.startButtonText}>Resume workout</Text>
            </Pressable>
          </View>
        ) : null}

        {!nearestWorkout ? (
          <Text style={styles.empty}>All planned workouts are completed. Great job!</Text>
        ) : (
          <View style={styles.nextCard}>
            <Text style={styles.nextCardTitle}>Nearest workout</Text>
            <Text style={styles.nextCardDate}>{formatDateLabel(nearestWorkout.date)}</Text>
            <Text style={styles.nextCardSubtitle}>
              {nearestWorkout.exercises.length} exercises | Rest {restSeconds}s between sets
            </Text>
            <Pressable
              style={styles.startButton}
              onPress={() =>
                startWorkout({
                  dayNumber: nearestWorkout.dayNumber,
                  exercises: nearestWorkout.exercises,
                  date: nearestWorkout.date,
                })
              }
            >
              <Text style={styles.startButtonText}>Start workout</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Stats (last 7 days)</Text>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{weeklyStats.sessions}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{formatDuration(weeklyStats.duration)}</Text>
              <Text style={styles.statLabel}>Training time</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{weeklyStats.calories}</Text>
              <Text style={styles.statLabel}>kcal</Text>
            </View>
          </View>
        </View>

        <View style={styles.historyCard}>
          <Text style={styles.historyTitle}>Recent sessions</Text>
          {workoutHistory.length === 0 ? (
            <Text style={styles.empty}>No sessions yet.</Text>
          ) : (
            workoutHistory.slice(0, 5).map((item, idx) => (
              <View key={`${item.created_at}-${idx}`} style={styles.historyRow}>
                <Text style={styles.historyPrimary}>
                  Day {item.day_number} - {item.status}
                </Text>
                <Text style={styles.historySecondary}>
                  {formatDuration(item.duration_seconds)} | {item.calories_burned} kcal | sets:{' '}
                  {item.completed_sets}
                </Text>
              </View>
            ))
          )}
        </View>

        <Modal visible={showDayModal} transparent animationType="slide" onRequestClose={() => setShowDayModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{formatDateLabel(selectedDate)}</Text>
              {selectedDayExercises.length === 0 ? (
                <Text style={styles.empty}>No workout planned for this day.</Text>
              ) : (
                <>
                  {selectedDayExercises.map((item, index) => (
                    <Text key={`${item.exercise_name}-${index}`} style={styles.exercise}>
                      - {item.exercise_name} ({item.sets} x {item.reps})
                    </Text>
                  ))}
                  <Pressable
                    style={styles.startButton}
                    onPress={() =>
                      startWorkout({
                        dayNumber: selectedDayNumber,
                        exercises: selectedDayExercises,
                        date: selectedDate,
                      })
                    }
                  >
                    <Text style={styles.startButtonText}>See details & start</Text>
                  </Pressable>
                </>
              )}
              <Pressable style={styles.closeButton} onPress={() => setShowDayModal(false)}>
                <Text style={styles.closeButtonText}>Close</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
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
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
  },
  switchRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  switchButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  switchButtonActive: {
    borderColor: '#2563eb',
    backgroundColor: '#eff6ff',
  },
  switchButtonText: { color: '#334155', fontWeight: '600' },
  switchButtonTextActive: { color: '#1d4ed8' },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  weekdayLabel: { width: `${100 / 7}%`, textAlign: 'center', color: '#64748b', fontSize: 12 },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    marginBottom: 4,
  },
  dayCellSelected: {
    backgroundColor: '#dbeafe',
  },
  dayCellMuted: {
    opacity: 0.45,
  },
  dayCellText: { color: '#0f172a', fontWeight: '600' },
  dayCellTextSelected: { color: '#1d4ed8' },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#2563eb',
    marginTop: 4,
  },
  dotCompleted: {
    backgroundColor: '#16a34a',
  },
  empty: {
    color: '#64748b',
    marginTop: 6,
  },
  nextCard: {
    borderWidth: 1,
    borderColor: '#dbeafe',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    backgroundColor: '#f8fbff',
  },
  pausedCard: {
    borderWidth: 1,
    borderColor: '#f59e0b',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    backgroundColor: '#fffbeb',
  },
  pausedTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#92400e',
  },
  nextCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  nextCardDate: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  nextCardSubtitle: {
    color: '#475569',
  },
  startButton: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  startButtonText: {
    color: '#fff',
    fontWeight: '700',
  },
  exercise: {
    color: '#334155',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 10,
    minHeight: '40%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  closeButton: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  closeButtonText: { color: '#334155', fontWeight: '600' },
  statsCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    backgroundColor: '#fff',
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  historyCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 14,
    gap: 8,
    backgroundColor: '#fff',
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  historyRow: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 8,
    gap: 2,
  },
  historyPrimary: {
    color: '#0f172a',
    fontWeight: '600',
  },
  historySecondary: {
    color: '#64748b',
    fontSize: 12,
  },
});
