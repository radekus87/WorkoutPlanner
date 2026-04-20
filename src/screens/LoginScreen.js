import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import strings from '../localization/strings';

const focusAreas = [
  strings.onboarding.focusAreas.chest,
  strings.onboarding.focusAreas.triceps,
  strings.onboarding.focusAreas.back,
  strings.onboarding.focusAreas.biceps,
  strings.onboarding.focusAreas.shoulders,
  strings.onboarding.focusAreas.abs,
  strings.onboarding.focusAreas.forearms,
  strings.onboarding.focusAreas.traps,
  strings.onboarding.focusAreas.glutes,
  strings.onboarding.focusAreas.quads,
  strings.onboarding.focusAreas.hamstrings,
  strings.onboarding.focusAreas.calves,
];

const weekdayOptions = [
  { key: 1, label: strings.onboarding.weekdays.monday },
  { key: 2, label: strings.onboarding.weekdays.tuesday },
  { key: 3, label: strings.onboarding.weekdays.wednesday },
  { key: 4, label: strings.onboarding.weekdays.thursday },
  { key: 5, label: strings.onboarding.weekdays.friday },
  { key: 6, label: strings.onboarding.weekdays.saturday },
  { key: 7, label: strings.onboarding.weekdays.sunday },
];

const steps = strings.onboarding.steps;

export function LoginScreen({ onLogin }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    gender: '',
    height: '',
    weight: '',
    age: '',
    goal: '',
    focusAreas: [],
    experience: '',
    trainingDays: [],
    equipment: '',
  });

  const currentStepLabel = steps[step];
  const canGoBack = step > 0;
  const isLastStep = step === steps.length - 1;
  const progress = `${step + 1}/${steps.length}`;
  const progressPercent = ((step + 1) / steps.length) * 100;

  const isCurrentStepValid = () => {
    if (step === 0) return form.gender.length > 0;
    if (step === 1) return form.height.length > 0;
    if (step === 2) return form.weight.length > 0;
    if (step === 3) return form.age.length > 0;
    if (step === 4) return form.goal.length > 0;
    if (step === 5) return form.focusAreas.length > 0;
    if (step === 6) return form.experience.length > 0;
    if (step === 7) return form.trainingDays.length > 0;
    if (step === 8) return form.equipment.length > 0;
    return false;
  };

  const goNext = () => {
    if (!isCurrentStepValid()) return;
    if (isLastStep) {
      onLogin({
        ...form,
        workoutsPerWeek: String(form.trainingDays.length),
      });
      return;
    }
    setStep((prev) => prev + 1);
  };

  const goBack = () => {
    if (!canGoBack) return;
    setStep((prev) => prev - 1);
  };

  const toggleFocusArea = (area) => {
    setForm((prev) => {
      const alreadySelected = prev.focusAreas.includes(area);
      return {
        ...prev,
        focusAreas: alreadySelected
          ? prev.focusAreas.filter((item) => item !== area)
          : [...prev.focusAreas, area],
      };
    });
  };

  const toggleTrainingDay = (dayNumber) => {
    setForm((prev) => {
      const alreadySelected = prev.trainingDays.includes(dayNumber);
      return {
        ...prev,
        trainingDays: alreadySelected
          ? prev.trainingDays.filter((item) => item !== dayNumber)
          : [...prev.trainingDays, dayNumber],
      };
    });
  };

  const renderOptionButton = ({ label, selected, onPress }) => (
    <Pressable
      key={label}
      style={[styles.optionButton, selected && styles.optionButtonSelected]}
      onPress={onPress}
    >
      <Text
        style={[styles.optionButtonText, selected && styles.optionButtonTextSelected]}
      >
        {label}
      </Text>
    </Pressable>
  );

  const renderStepContent = () => {
    if (step === 0) {
      return (
        <View style={styles.optionsContainer}>
          {renderOptionButton({
            label: strings.onboarding.gender.male,
            selected: form.gender === 'male',
            onPress: () => setForm((prev) => ({ ...prev, gender: 'male' })),
          })}
          {renderOptionButton({
            label: strings.onboarding.gender.female,
            selected: form.gender === 'female',
            onPress: () => setForm((prev) => ({ ...prev, gender: 'female' })),
          })}
        </View>
      );
    }

    if (step === 1) {
      return (
        <TextInput
          style={styles.input}
          placeholder={strings.onboarding.placeholders.height}
          keyboardType="number-pad"
          value={form.height}
          onChangeText={(value) => setForm((prev) => ({ ...prev, height: value }))}
        />
      );
    }

    if (step === 2) {
      return (
        <TextInput
          style={styles.input}
          placeholder={strings.onboarding.placeholders.weight}
          keyboardType="number-pad"
          value={form.weight}
          onChangeText={(value) => setForm((prev) => ({ ...prev, weight: value }))}
        />
      );
    }

    if (step === 3) {
      return (
        <TextInput
          style={styles.input}
          placeholder={strings.onboarding.placeholders.age}
          keyboardType="number-pad"
          value={form.age}
          onChangeText={(value) => setForm((prev) => ({ ...prev, age: value }))}
        />
      );
    }

    if (step === 4) {
      return (
        <View style={styles.optionsContainer}>
          {renderOptionButton({
            label: strings.onboarding.goals.buildMuscle,
            selected: form.goal === 'build-muscle',
            onPress: () => setForm((prev) => ({ ...prev, goal: 'build-muscle' })),
          })}
          {renderOptionButton({
            label: strings.onboarding.goals.fatLoss,
            selected: form.goal === 'fat-loss',
            onPress: () => setForm((prev) => ({ ...prev, goal: 'fat-loss' })),
          })}
        </View>
      );
    }

    if (step === 5) {
      return (
        <View style={styles.optionsContainer}>
          {focusAreas.map((area) =>
            renderOptionButton({
              label: area,
              selected: form.focusAreas.includes(area),
              onPress: () => toggleFocusArea(area),
            })
          )}
        </View>
      );
    }

    if (step === 6) {
      return (
        <View style={styles.optionsContainer}>
          {renderOptionButton({
            label: strings.onboarding.experience.beginner,
            selected: form.experience === 'beginner',
            onPress: () => setForm((prev) => ({ ...prev, experience: 'beginner' })),
          })}
          {renderOptionButton({
            label: strings.onboarding.experience.intermediate,
            selected: form.experience === 'intermediate',
            onPress: () => setForm((prev) => ({ ...prev, experience: 'intermediate' })),
          })}
          {renderOptionButton({
            label: strings.onboarding.experience.advanced,
            selected: form.experience === 'advanced',
            onPress: () => setForm((prev) => ({ ...prev, experience: 'advanced' })),
          })}
        </View>
      );
    }

    if (step === 7) {
      return (
        <View style={styles.optionsContainer}>
          {weekdayOptions.map((day) =>
            renderOptionButton({
              label: day.label,
              selected: form.trainingDays.includes(day.key),
              onPress: () => toggleTrainingDay(day.key),
            })
          )}
        </View>
      );
    }

    if (step === 8) {
      return (
        <View style={styles.optionsContainer}>
          {renderOptionButton({
            label: strings.onboarding.equipment.bodyweight,
            selected: form.equipment === 'bodyweight',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'bodyweight' })),
          })}
          {renderOptionButton({
            label: strings.onboarding.equipment.dumbbells,
            selected: form.equipment === 'dumbbells',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'dumbbells' })),
          })}
          {renderOptionButton({
            label: strings.onboarding.equipment.homeGym,
            selected: form.equipment === 'home-gym',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'home-gym' })),
          })}
          {renderOptionButton({
            label: strings.onboarding.equipment.fullGym,
            selected: form.equipment === 'full-gym',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'full-gym' })),
          })}
        </View>
      );
    }

    return null;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.stepperHeader}>
          <View style={styles.stepperTopRow}>
            <Text style={styles.progress}>
              {strings.common.step} {progress}
            </Text>
            <Text style={styles.progressPercent}>{Math.round(progressPercent)}%</Text>
          </View>
          <View style={styles.stepperTrack}>
            <View style={[styles.stepperFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
        <Text style={styles.title}>{currentStepLabel}</Text>
        {renderStepContent()}
        <View style={styles.actionsRow}>
          <Pressable
            style={[styles.actionButton, !canGoBack && styles.actionButtonDisabled]}
            onPress={goBack}
            disabled={!canGoBack}
          >
            <Text style={styles.actionButtonText}>{strings.common.back}</Text>
          </Pressable>
          <Pressable
            style={[
              styles.actionButton,
              styles.actionButtonPrimary,
              !isCurrentStepValid() && styles.actionButtonDisabled,
            ]}
            onPress={goNext}
            disabled={!isCurrentStepValid()}
          >
            <Text style={[styles.actionButtonText, styles.actionButtonPrimaryText]}>
              {isLastStep ? strings.common.finish : strings.common.next}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    minHeight: '100%',
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#fff',
    gap: 16,
  },
  progress: {
    color: '#555',
    fontSize: 14,
    fontWeight: '600',
  },
  stepperHeader: {
    gap: 8,
  },
  stepperTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressPercent: {
    color: '#2563eb',
    fontSize: 13,
    fontWeight: '700',
  },
  stepperTrack: {
    width: '100%',
    height: 8,
    borderRadius: 999,
    backgroundColor: '#e5e7eb',
    overflow: 'hidden',
  },
  stepperFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#3b82f6',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 34,
  },
  optionsContainer: {
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d6d6d6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  optionButton: {
    borderWidth: 1,
    borderColor: '#d6d6d6',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  optionButtonSelected: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  optionButtonText: {
    fontSize: 16,
    color: '#111',
  },
  optionButtonTextSelected: {
    color: '#1d4ed8',
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#e5e7eb',
    paddingVertical: 13,
    alignItems: 'center',
  },
  actionButtonPrimary: {
    backgroundColor: '#2563eb',
  },
  actionButtonDisabled: {
    opacity: 0.45,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  actionButtonPrimaryText: {
    color: '#fff',
  },
});
