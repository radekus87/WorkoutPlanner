const translations = {
  en: {
    common: {
      logo: 'LOGO',
      logout: 'Log out',
      step: 'Step',
      back: 'Back',
      next: 'Next',
      finish: 'Finish',
      save: 'Save',
      sync: 'Sync to cloud',
      restore: 'Restore from cloud',
      regenerate: 'Regenerate plan',
      done: 'Mark day as done',
      completed: 'Completed',
    },
    tabs: {
      home: 'Home',
      profile: 'Profile',
    },
    welcome: {
      title: 'Build your fitness every day',
      subtitle:
        'Train smarter, build habits, and see results faster than you think.',
      ctaPrimary: "Let's start",
      ctaSecondary: 'I already have an account, log me in',
    },
    home: {
      title: 'Your Training Plan',
      subtitle: 'Generated from your onboarding answers.',
      day: 'Day',
      noPlan: 'No workout plan yet. Complete onboarding to generate one.',
    },
    profile: {
      title: 'Profile',
      subtitle: 'Manage your account and sync.',
      accountCode: 'Account code',
      accountCodeHint: 'Use the same code on another phone.',
    },
    auth: {
      title: 'Restore your account',
      subtitle: 'Enter your account code to download data from cloud.',
      accountCodePlaceholder: 'e.g. my-account-123',
      continue: 'Continue',
    },
    onboarding: {
      steps: [
        'What is your gender?',
        'What is your height (cm)?',
        'What is your weight (kg)?',
        'How old are you?',
        'What is your main goal?',
        'Which body parts do you want to focus on?',
        'What is your experience level?',
        'How many times per week do you want to train?',
        'What equipment do you have?',
      ],
      placeholders: {
        height: 'e.g. 180',
        weight: 'e.g. 82',
        age: 'e.g. 28',
        workoutsPerWeek: 'e.g. 4',
      },
      gender: {
        male: 'Male',
        female: 'Female',
      },
      goals: {
        buildMuscle: 'Build muscle',
        fatLoss: 'Fat loss',
      },
      focusAreas: {
        chest: 'Chest',
        triceps: 'Triceps',
        back: 'Back',
        biceps: 'Biceps',
        shoulders: 'Shoulders',
        abs: 'Abs',
        forearms: 'Forearms',
        traps: 'Traps',
        glutes: 'Glutes',
        quads: 'Quads',
        hamstrings: 'Hamstrings',
        calves: 'Calves',
      },
      experience: {
        beginner: 'Beginner',
        intermediate: 'Intermediate',
        advanced: 'Advanced',
      },
      equipment: {
        bodyweight: 'No equipment',
        dumbbells: 'Dumbbells',
        homeGym: 'Home gym',
        fullGym: 'Full gym',
      },
    },
  },
};

export default translations.en;
