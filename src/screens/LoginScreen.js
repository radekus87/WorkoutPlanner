import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const focusAreas = [
  'Klatka',
  'Triceps',
  'Miesnie grzbietu',
  'Biceps',
  'Barki',
  'Brzuch',
  'Przedramie',
  'Kaptury',
  'Posladki',
  'Czworoglowe nog',
  'Dwuglowe nog',
  'Lydki',
];

const steps = [
  'Jaka jest Twoja plec?',
  'Jaki masz wzrost (cm)?',
  'Ile wazysz (kg)?',
  'Ile masz lat?',
  'Jaki jest Twoj glowny cel?',
  'Na ktorych partiach ciala chcesz sie skupic?',
  'Jaki masz poziom zaawansowania?',
  'Ile razy w tygodniu chcesz cwiczyc?',
  'Jakie masz wyposazenie?',
];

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
    workoutsPerWeek: '',
    equipment: '',
  });

  const currentStepLabel = steps[step];
  const canGoBack = step > 0;
  const isLastStep = step === steps.length - 1;
  const progress = `${step + 1}/${steps.length}`;

  const isCurrentStepValid = () => {
    if (step === 0) return form.gender.length > 0;
    if (step === 1) return form.height.length > 0;
    if (step === 2) return form.weight.length > 0;
    if (step === 3) return form.age.length > 0;
    if (step === 4) return form.goal.length > 0;
    if (step === 5) return form.focusAreas.length > 0;
    if (step === 6) return form.experience.length > 0;
    if (step === 7) return form.workoutsPerWeek.length > 0;
    if (step === 8) return form.equipment.length > 0;
    return false;
  };

  const goNext = () => {
    if (!isCurrentStepValid()) return;
    if (isLastStep) {
      onLogin();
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
            label: 'Mezczyzna',
            selected: form.gender === 'male',
            onPress: () => setForm((prev) => ({ ...prev, gender: 'male' })),
          })}
          {renderOptionButton({
            label: 'Kobieta',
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
          placeholder="Np. 180"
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
          placeholder="Np. 82"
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
          placeholder="Np. 28"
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
            label: 'Budowanie miesni',
            selected: form.goal === 'build-muscle',
            onPress: () => setForm((prev) => ({ ...prev, goal: 'build-muscle' })),
          })}
          {renderOptionButton({
            label: 'Chudniecie',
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
            label: 'Poczatkujacy',
            selected: form.experience === 'beginner',
            onPress: () => setForm((prev) => ({ ...prev, experience: 'beginner' })),
          })}
          {renderOptionButton({
            label: 'Sredniozaawansowany',
            selected: form.experience === 'intermediate',
            onPress: () => setForm((prev) => ({ ...prev, experience: 'intermediate' })),
          })}
          {renderOptionButton({
            label: 'Zaawansowany',
            selected: form.experience === 'advanced',
            onPress: () => setForm((prev) => ({ ...prev, experience: 'advanced' })),
          })}
        </View>
      );
    }

    if (step === 7) {
      return (
        <TextInput
          style={styles.input}
          placeholder="Np. 4"
          keyboardType="number-pad"
          value={form.workoutsPerWeek}
          onChangeText={(value) =>
            setForm((prev) => ({ ...prev, workoutsPerWeek: value }))
          }
        />
      );
    }

    if (step === 8) {
      return (
        <View style={styles.optionsContainer}>
          {renderOptionButton({
            label: 'Bez sprzetu',
            selected: form.equipment === 'bodyweight',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'bodyweight' })),
          })}
          {renderOptionButton({
            label: 'Hantle',
            selected: form.equipment === 'dumbbells',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'dumbbells' })),
          })}
          {renderOptionButton({
            label: 'Domowa silownia',
            selected: form.equipment === 'home-gym',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'home-gym' })),
          })}
          {renderOptionButton({
            label: 'Pelna silownia',
            selected: form.equipment === 'full-gym',
            onPress: () => setForm((prev) => ({ ...prev, equipment: 'full-gym' })),
          })}
        </View>
      );
    }

    return null;
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.progress}>Krok {progress}</Text>
      <Text style={styles.title}>{currentStepLabel}</Text>
      {renderStepContent()}
      <View style={styles.actionsRow}>
        <Pressable
          style={[styles.actionButton, !canGoBack && styles.actionButtonDisabled]}
          onPress={goBack}
          disabled={!canGoBack}
        >
          <Text style={styles.actionButtonText}>Wstecz</Text>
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
            {isLastStep ? 'Zakoncz' : 'Dalej'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
