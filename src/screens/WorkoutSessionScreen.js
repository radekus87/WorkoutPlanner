import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Video from 'react-native-video';
import {
  clearWorkoutProgress,
  markWorkoutDayCompleted,
  saveWorkoutHistory,
  saveWorkoutProgress,
} from '../db/database';
import { syncLatestProfileToCloud } from '../services/cloudSyncService';
import { exerciseLibrary } from '../data/exerciseLibrary';
import { exerciseMediaByName } from '../data/exerciseMedia';

function formatSeconds(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function normalizeRestSeconds(value) {
  return Math.max(30, Math.min(120, Number(value) || 60));
}

const DIFFICULTY_MET = {
  beginner: 5.0,
  intermediate: 6.0,
  advanced: 7.0,
};

function computeCaloriesFromMet({ weightKg, activeSecondsByExercise, totalRestSeconds }) {
  const safeWeight = Number(weightKg) > 0 ? Number(weightKg) : 75;
  let activeCalories = 0;
  Object.entries(activeSecondsByExercise).forEach(([exerciseName, seconds]) => {
    const meta = exerciseLibrary.find((item) => item.name === exerciseName);
    const met = DIFFICULTY_MET[meta?.difficulty] ?? 5.5;
    activeCalories += met * safeWeight * (Number(seconds) / 3600);
  });
  const restCalories = 1.5 * safeWeight * (Number(totalRestSeconds) / 3600);
  return Math.round(activeCalories + restCalories);
}

function getExerciseMeta(name) {
  const details = exerciseLibrary.find((item) => item.name === name);
  const media = exerciseMediaByName[name] ?? exerciseMediaByName['Push-ups'];
  const primaryMuscle = details?.primaryMuscle ?? 'Chest';
  const difficulty = details?.difficulty ?? 'beginner';

  return {
    primaryMuscle,
    difficulty,
    gif: media.gif,
    video: media.video,
    description:
      media.description ??
      `Keep controlled tempo in ${name}. Stay stable through core and spine, full range of motion, and exhale on effort.`,
  };
}

export function WorkoutSessionScreen({ route, navigation }) {
  const {
    exercises = [],
    dayNumber,
    dayLabel,
    profileId,
    restSeconds = 60,
    profileWeight = 75,
    savedProgress = null,
  } = route.params ?? {};
  const plannedRestSeconds = normalizeRestSeconds(restSeconds);
  const [exerciseIndex, setExerciseIndex] = useState(savedProgress?.exerciseIndex ?? 0);
  const [setIndex, setSetIndex] = useState(savedProgress?.setIndex ?? 1);
  const [isResting, setIsResting] = useState(savedProgress?.isResting ?? false);
  const [restRemaining, setRestRemaining] = useState(savedProgress?.restRemaining ?? plannedRestSeconds);
  const [workoutSeconds, setWorkoutSeconds] = useState(savedProgress?.workoutSeconds ?? 0);
  const [exerciseSeconds, setExerciseSeconds] = useState(savedProgress?.exerciseSeconds ?? 0);
  const [totalRestSeconds, setTotalRestSeconds] = useState(savedProgress?.totalRestSeconds ?? 0);
  const [activeSecondsByExercise, setActiveSecondsByExercise] = useState(
    savedProgress?.activeSecondsByExercise ?? {}
  );
  const [isFinished, setIsFinished] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  const currentExercise = exercises[exerciseIndex];
  const totalSets = Number(currentExercise?.sets) || 1;
  const setsDone = useMemo(
    () =>
      exercises.reduce((sum, ex, idx) => {
        if (idx < exerciseIndex) return sum + (Number(ex.sets) || 0);
        if (idx === exerciseIndex) return sum + (setIndex - 1);
        return sum;
      }, 0),
    [exerciseIndex, exercises, setIndex]
  );
  const caloriesBurned = useMemo(
    () =>
      computeCaloriesFromMet({
        weightKg: profileWeight,
        activeSecondsByExercise,
        totalRestSeconds,
      }),
    [activeSecondsByExercise, profileWeight, totalRestSeconds]
  );

  useEffect(() => {
    if (isFinished || !currentExercise) return undefined;
    const timer = setInterval(() => {
      setWorkoutSeconds((prev) => prev + 1);
      if (!isResting) {
        setExerciseSeconds((prev) => prev + 1);
        setActiveSecondsByExercise((prev) => ({
          ...prev,
          [currentExercise.exercise_name]: (prev[currentExercise.exercise_name] ?? 0) + 1,
        }));
      } else {
        setTotalRestSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [currentExercise, currentExercise?.exercise_name, isFinished, isResting]);

  useEffect(() => {
    if (!isResting || isFinished) return undefined;
    const timer = setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsResting(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isResting, isFinished]);

  const completeWorkout = async () => {
    if (!profileId || !dayNumber) return;
    await saveWorkoutHistory(profileId, {
      dayNumber,
      status: 'completed',
      durationSeconds: workoutSeconds,
      totalRestSeconds,
      completedSets: setsDone,
      caloriesBurned,
    });
    await markWorkoutDayCompleted(profileId, dayNumber);
    try {
      await syncLatestProfileToCloud();
    } catch {
      // Local completion is enough if cloud sync fails.
    }
    setIsFinished(true);
    setShowSummary(true);
  };

  const finishCurrentSet = () => {
    if (isFinished || !currentExercise) return;
    const hasMoreSetsInExercise = setIndex < totalSets;
    if (hasMoreSetsInExercise) {
      setSetIndex((prev) => prev + 1);
      setIsResting(true);
      setRestRemaining(plannedRestSeconds);
      return;
    }

    const hasNextExercise = exerciseIndex < exercises.length - 1;
    if (hasNextExercise) {
      setExerciseIndex((prev) => prev + 1);
      setSetIndex(1);
      setExerciseSeconds(0);
      return;
    }

    completeWorkout();
  };

  const saveAndExit = async () => {
    if (!profileId || !dayNumber) return;
    await saveWorkoutProgress(profileId, dayNumber, {
      exerciseIndex,
      setIndex,
      isResting,
      restRemaining,
      workoutSeconds,
      exerciseSeconds,
      totalRestSeconds,
      activeSecondsByExercise,
    });
    Alert.alert('Saved', 'Workout progress saved. You can resume later.');
    navigation.goBack();
  };

  const endWorkout = async () => {
    if (!profileId || !dayNumber) return;
    await saveWorkoutHistory(profileId, {
      dayNumber,
      status: 'ended',
      durationSeconds: workoutSeconds,
      totalRestSeconds,
      completedSets: setsDone,
      caloriesBurned,
    });
    await clearWorkoutProgress(profileId, dayNumber);
    Alert.alert('Workout ended', 'Progress was saved to history and stats.');
    navigation.goBack();
  };

  if (!currentExercise) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.emptyState}>
          <Text style={styles.title}>Workout</Text>
          <Text style={styles.subtitle}>No exercises planned for this day.</Text>
          <Pressable style={styles.secondaryButton} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryButtonText}>Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }
  const exerciseMeta = getExerciseMeta(currentExercise.exercise_name);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.dayLabel}>{dayLabel}</Text>
        <Text style={styles.title}>Workout in progress</Text>

        <View style={styles.timeCard}>
          <Text style={styles.timeLabel}>Global time: {formatSeconds(workoutSeconds)}</Text>
          <Text style={styles.timeLabel}>Exercise time: {formatSeconds(exerciseSeconds)}</Text>
        </View>

        <View style={styles.exerciseCard}>
          <Text style={styles.exerciseName}>{currentExercise.exercise_name}</Text>
          <Video
            source={exerciseMeta.video}
            style={styles.exerciseVideo}
            resizeMode="cover"
            repeat
            paused={false}
            muted
            controls={false}
          />
          <Text style={styles.description}>{exerciseMeta.description}</Text>
          <Text style={styles.meta}>Target muscle: {exerciseMeta.primaryMuscle}</Text>
          <Text style={styles.meta}>Difficulty: {exerciseMeta.difficulty}</Text>
          <Text style={styles.meta}>Reps: {currentExercise.reps}</Text>
          <Text style={styles.meta}>
            Set {setIndex} / {totalSets}
          </Text>
          <Text style={styles.meta}>
            Exercise {exerciseIndex + 1} / {exercises.length}
          </Text>
        </View>

        {isResting ? (
          <View style={styles.restCard}>
            <Text style={styles.restTitle}>Rest time</Text>
            <Text style={styles.restTimer}>{formatSeconds(restRemaining)}</Text>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => {
                setIsResting(false);
                setRestRemaining(0);
              }}
            >
              <Text style={styles.secondaryButtonText}>Finish rest early</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.primaryButton} onPress={finishCurrentSet}>
            <Text style={styles.primaryButtonText}>Finish set</Text>
          </Pressable>
        )}
        <Pressable style={styles.secondaryButton} onPress={saveAndExit}>
          <Text style={styles.secondaryButtonText}>Pause (save to resume)</Text>
        </Pressable>
        <Pressable style={styles.endButton} onPress={endWorkout}>
          <Text style={styles.endButtonText}>End workout</Text>
        </Pressable>

      </ScrollView>

      {showSummary ? (
        <View style={styles.summaryOverlay}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Great job! Workout completed</Text>
            <Text style={styles.summaryText}>Total time: {formatSeconds(workoutSeconds)}</Text>
            <Text style={styles.summaryText}>
              Calories burned: {caloriesBurned} kcal
            </Text>
            <Text style={styles.summaryText}>Completed sets: {setsDone}</Text>
            <Text style={styles.summaryText}>Rest time: {formatSeconds(totalRestSeconds)}</Text>
            <Pressable
              style={styles.primaryButton}
              onPress={() => {
                setShowSummary(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.primaryButtonText}>Close summary</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 24, gap: 14 },
  dayLabel: { color: '#475569', fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', color: '#0f172a' },
  subtitle: { color: '#64748b' },
  timeCard: {
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    padding: 12,
    gap: 4,
  },
  timeLabel: { color: '#1d4ed8', fontWeight: '700' },
  exerciseCard: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  exerciseName: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  exerciseVideo: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    backgroundColor: '#0f172a',
  },
  description: { color: '#334155', lineHeight: 20 },
  meta: { color: '#475569', fontWeight: '600' },
  restCard: {
    borderRadius: 12,
    backgroundColor: '#fef9c3',
    padding: 12,
    alignItems: 'center',
    gap: 8,
  },
  restTitle: { fontWeight: '700', color: '#713f12' },
  restTimer: { fontSize: 30, fontWeight: '800', color: '#854d0e' },
  primaryButton: {
    backgroundColor: '#2563eb',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryButtonText: { color: '#fff', fontWeight: '700' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#94a3b8',
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  secondaryButtonText: { color: '#334155', fontWeight: '700' },
  endButton: {
    backgroundColor: '#dc2626',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  endButtonText: { color: '#fff', fontWeight: '700' },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  summaryOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  summaryCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  summaryTitle: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  summaryText: { color: '#334155', fontWeight: '600' },
});
