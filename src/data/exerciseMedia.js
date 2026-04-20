const sharedTrainingVideo = require('../../assets/exercises/videos/ab-wheel-all-the-way-out.mp4');

export const exerciseMediaByName = {
  'Push-ups': {
    gif: require('../../assets/exercises/gifs/push-ups.gif'),
    video: require('../../assets/exercises/videos/push-ups.mp4'),
    description:
      'Hands under shoulders, body in one line. Lower chest under control and press up while keeping core tight.',
  },
  'Bodyweight Squats': {
    gif: require('../../assets/exercises/gifs/bodyweight-squats.gif'),
    video: require('../../assets/exercises/videos/bodyweight-squats.mp4'),
    description:
      'Sit hips back and down with knees tracking over toes. Drive through mid-foot to stand tall.',
  },
  'Glute Bridge': {
    gif: require('../../assets/exercises/gifs/glute-bridge.gif'),
    video: require('../../assets/exercises/videos/glute-bridge.mp4'),
    description:
      'Feet flat and close to hips. Squeeze glutes to lift hips, avoid arching lower back.',
  },
  Plank: {
    gif: require('../../assets/exercises/gifs/plank.gif'),
    video: require('../../assets/exercises/videos/plank.mp4'),
    description:
      'Elbows below shoulders, ribs down, glutes tight. Keep a straight line from head to heels.',
  },
  'Pike Push-ups': {
    gif: require('../../assets/exercises/gifs/pike-push-ups.gif'),
    video: require('../../assets/exercises/videos/pike-push-ups.mp4'),
    description:
      'Form an inverted V shape, lower crown of head toward floor, then press back up with shoulders.',
  },
  'Superman Hold': {
    gif: require('../../assets/exercises/gifs/superman-hold.gif'),
    video: require('../../assets/exercises/videos/superman-hold.mp4'),
    description:
      'Lift chest, arms, and legs slightly off floor. Hold tension in upper and lower back.',
  },
  'Dumbbell Bench Press': {
    gif: require('../../assets/exercises/gifs/dumbbell-bench-press.gif'),
    video: require('../../assets/exercises/videos/dumbbell-bench-press.mp4'),
    description:
      'Press dumbbells above chest with wrists stacked. Lower with control until elbows reach bench level.',
  },
  'Dumbbell Row': {
    gif: require('../../assets/exercises/gifs/dumbbell-row.gif'),
    video: require('../../assets/exercises/videos/dumbbell-row.mp4'),
    description:
      'Brace torso, pull elbow toward hip, and squeeze shoulder blade. Avoid twisting body.',
  },
  'Dumbbell Shoulder Press': {
    gif: require('../../assets/exercises/gifs/dumbbell-shoulder-press.gif'),
    video: require('../../assets/exercises/videos/dumbbell-shoulder-press.mp4'),
    description:
      'Start at shoulder height and press overhead. Keep core tight and avoid excessive lower-back arch.',
  },
  'Dumbbell Biceps Curl': {
    gif: require('../../assets/exercises/gifs/dumbbell-biceps-curl.gif'),
    video: require('../../assets/exercises/videos/dumbbell-biceps-curl.mp4'),
    description:
      'Keep elbows close to torso and curl up with control. Lower slowly through full range.',
  },
  'Dumbbell Romanian Deadlift': {
    gif: require('../../assets/exercises/gifs/dumbbell-romanian-deadlift.gif'),
    video: require('../../assets/exercises/videos/dumbbell-romanian-deadlift.mp4'),
    description:
      'Hinge hips back with soft knees and neutral spine. Feel stretch in hamstrings, then stand tall.',
  },
  'Dumbbell Walking Lunges': {
    gif: require('../../assets/exercises/gifs/dumbbell-walking-lunges.gif'),
    video: require('../../assets/exercises/videos/dumbbell-walking-lunges.mp4'),
    description:
      'Step forward long enough for 90-degree knees. Push through front heel and keep torso upright.',
  },
  'Barbell Back Squat': {
    gif: require('../../assets/exercises/gifs/barbell-back-squat.gif'),
    video: require('../../assets/exercises/videos/barbell-back-squat.mp4'),
    description:
      'Bar over mid-foot, chest proud, hips and knees bend together. Drive up without knees collapsing inward.',
  },
  'Barbell Bench Press': {
    gif: require('../../assets/exercises/gifs/barbell-bench-press.gif'),
    video: require('../../assets/exercises/videos/barbell-bench-press.mp4'),
    description:
      'Set shoulder blades, lower bar to mid-chest, press up with stable wrists and feet planted.',
  },
  Deadlift: {
    gif: require('../../assets/exercises/gifs/deadlift.gif'),
    video: require('../../assets/exercises/videos/deadlift.mp4'),
    description:
      'Bar close to shins, brace core, push floor away, and lock out with glutes without leaning back.',
  },
  'Lat Pulldown': {
    gif: require('../../assets/exercises/gifs/lat-pulldown.gif'),
    video: require('../../assets/exercises/videos/lat-pulldown.mp4'),
    description:
      'Pull bar to upper chest with elbows down and back. Control return without shrugging shoulders.',
  },
  'Leg Press': {
    gif: require('../../assets/exercises/gifs/leg-press.gif'),
    video: require('../../assets/exercises/videos/leg-press.mp4'),
    description:
      'Place feet shoulder-width, lower sled under control, and press without locking knees hard.',
  },
  'Cable Triceps Pushdown': {
    gif: require('../../assets/exercises/gifs/cable-triceps-pushdown.gif'),
    video: require('../../assets/exercises/videos/cable-triceps-pushdown.mp4'),
    description:
      'Keep elbows by your sides and extend forearms down. Squeeze triceps at full extension.',
  },
};

Object.values(exerciseMediaByName).forEach((item) => {
  item.video = sharedTrainingVideo;
});
