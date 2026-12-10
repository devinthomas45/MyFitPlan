/**
 * Built-in exercise library (seed data).
 *
 * Every movement pattern used by the plan generator has at least one
 * bodyweight option, so a user with no equipment still gets a balanced plan.
 * Exercise ids are stable strings because logged workouts reference them –
 * never rename an id once shipped.
 */
import type { EquipmentAccess, Exercise, ExerciseEquipment } from '@/types/models';

/** Small helper so each entry stays on a few readable lines. */
function ex(
  id: string,
  name: string,
  muscleGroup: Exercise['muscleGroup'],
  equipment: ExerciseEquipment,
  pattern: Exercise['pattern'],
  instructions: string,
  opts: Partial<Pick<Exercise, 'compound' | 'measure' | 'weighted'>> = {},
): Exercise {
  return {
    id,
    name,
    muscleGroup,
    equipment,
    pattern,
    instructions,
    compound: opts.compound ?? false,
    measure: opts.measure ?? 'reps',
    // Bodyweight moves are unweighted unless stated otherwise.
    weighted: opts.weighted ?? equipment !== 'bodyweight',
  };
}

const C = { compound: true } as const;
const TIMED = { measure: 'time', weighted: false } as const;

export const EXERCISES: Exercise[] = [
  // ----- Squat pattern -----------------------------------------------------
  ex('bw-squat', 'Bodyweight Squat', 'quads', 'bodyweight', 'squat',
    'Feet shoulder-width apart. Sit hips back and down until thighs are parallel, chest up, then drive up through your heels.', C),
  ex('jump-squat', 'Jump Squat', 'quads', 'bodyweight', 'squat',
    'Squat to parallel, then explode upward into a jump. Land softly with bent knees and go straight into the next rep.', C),
  ex('goblet-squat', 'Goblet Squat', 'quads', 'dumbbells', 'squat',
    'Hold one dumbbell vertically at your chest. Squat between your knees keeping elbows inside the knees and torso upright.', C),
  ex('db-front-squat', 'Dumbbell Front Squat', 'quads', 'dumbbells', 'squat',
    'Rest two dumbbells on your shoulders, elbows high. Squat to parallel keeping your chest tall, then stand up.', C),
  ex('back-squat', 'Barbell Back Squat', 'quads', 'gym', 'squat',
    'Bar on upper back, brace your core. Sit down and back to at least parallel, knees tracking over toes, then drive up.', C),
  ex('leg-press', 'Leg Press', 'quads', 'gym', 'squat',
    'Feet hip-width on the platform. Lower until knees reach ~90°, keep lower back flat against the pad, then press away.', C),

  // ----- Hinge pattern -----------------------------------------------------
  ex('glute-bridge', 'Glute Bridge', 'glutes', 'bodyweight', 'hinge',
    'Lie on your back, knees bent, feet flat. Squeeze glutes to lift hips until your body forms a straight line, pause, lower.'),
  ex('single-leg-bridge', 'Single-Leg Glute Bridge', 'glutes', 'bodyweight', 'hinge',
    'Like a glute bridge but with one leg extended. Drive through the planted heel and keep hips level.'),
  ex('db-rdl', 'Dumbbell Romanian Deadlift', 'hamstrings', 'dumbbells', 'hinge',
    'Hold dumbbells in front of thighs. Push hips back with soft knees, lowering weights along your legs until you feel a hamstring stretch, then stand tall.', C),
  ex('db-hip-thrust', 'Dumbbell Hip Thrust', 'glutes', 'dumbbells', 'hinge',
    'Upper back on a bench, dumbbell on hips. Drive hips up until thighs are parallel to the floor, squeeze, and lower.'),
  ex('deadlift', 'Barbell Deadlift', 'hamstrings', 'gym', 'hinge',
    'Bar over mid-foot. Hinge to grip it, flat back, chest up. Push the floor away and stand tall, then lower under control.', C),
  ex('barbell-rdl', 'Barbell Romanian Deadlift', 'hamstrings', 'gym', 'hinge',
    'Start standing with the bar. Push hips back, bar close to legs, until hamstrings are stretched; return by driving hips forward.', C),
  ex('leg-curl', 'Lying Leg Curl', 'hamstrings', 'gym', 'hinge',
    'Lie face down on the machine, pad above your heels. Curl heels toward glutes, pause, and lower slowly.'),

  // ----- Lunge / single-leg ------------------------------------------------
  ex('reverse-lunge', 'Reverse Lunge', 'quads', 'bodyweight', 'lunge',
    'Step one foot back and lower until both knees are at ~90°. Push through the front heel to return. Alternate legs.', C),
  ex('bulgarian-split-squat', 'Bulgarian Split Squat', 'quads', 'bodyweight', 'lunge',
    'Rear foot on a bench or chair. Lower straight down until the front thigh is parallel, then drive up. Add dumbbells to progress.', C),
  ex('step-up', 'Step-Up', 'glutes', 'bodyweight', 'lunge',
    'Place one foot on a sturdy step or bench. Drive through that heel to stand on top, then step down with control.', C),
  ex('db-walking-lunge', 'Dumbbell Walking Lunge', 'quads', 'dumbbells', 'lunge',
    'Holding dumbbells at your sides, lunge forward and bring the back foot through into the next step.', C),

  // ----- Calves ------------------------------------------------------------
  ex('calf-raise', 'Standing Calf Raise', 'calves', 'bodyweight', 'calf',
    'Stand on the edge of a step. Rise onto your toes as high as possible, pause, then lower your heels below the step.'),
  ex('db-calf-raise', 'Dumbbell Calf Raise', 'calves', 'dumbbells', 'calf',
    'Hold dumbbells at your sides and perform slow, full-range calf raises.'),
  ex('machine-calf-raise', 'Machine Calf Raise', 'calves', 'gym', 'calf',
    'Shoulders under the pads, balls of feet on the platform. Rise high, pause, and stretch fully at the bottom.'),

  // ----- Horizontal push ---------------------------------------------------
  ex('push-up', 'Push-Up', 'chest', 'bodyweight', 'horizontal_push',
    'Hands slightly wider than shoulders, body in a straight line. Lower chest to just above the floor and press back up.', C),
  ex('incline-push-up', 'Incline Push-Up', 'chest', 'bodyweight', 'horizontal_push',
    'Hands on a bench or counter. Easier than a floor push-up – great for beginners. Keep your body rigid.', C),
  ex('decline-push-up', 'Decline Push-Up', 'chest', 'bodyweight', 'horizontal_push',
    'Feet elevated on a bench or chair. Lower your chest to the floor and press up; targets upper chest and shoulders.', C),
  ex('db-bench-press', 'Dumbbell Bench Press', 'chest', 'dumbbells', 'horizontal_push',
    'Lie on a bench with dumbbells over your chest. Lower to chest level with elbows at ~45°, then press up.', C),
  ex('db-incline-press', 'Incline Dumbbell Press', 'chest', 'dumbbells', 'horizontal_push',
    'Bench at 30–45°. Lower the dumbbells to upper chest and press them back up over your shoulders.', C),
  ex('db-floor-press', 'Dumbbell Floor Press', 'chest', 'dumbbells', 'horizontal_push',
    'Lie on the floor, knees bent. Lower dumbbells until upper arms touch the floor, pause, press up. No bench needed.', C),
  ex('bench-press', 'Barbell Bench Press', 'chest', 'gym', 'horizontal_push',
    'Eyes under the bar, shoulder blades pinched. Lower the bar to mid-chest and press up, feet planted.', C),
  ex('machine-chest-press', 'Machine Chest Press', 'chest', 'gym', 'horizontal_push',
    'Adjust seat so handles are at chest height. Press forward without locking elbows hard, return slowly.', C),

  // ----- Vertical push -----------------------------------------------------
  ex('pike-push-up', 'Pike Push-Up', 'shoulders', 'bodyweight', 'vertical_push',
    'Hips high in an inverted V. Bend elbows to lower your head toward the floor between your hands, then press up.', C),
  ex('db-shoulder-press', 'Dumbbell Shoulder Press', 'shoulders', 'dumbbells', 'vertical_push',
    'Seated or standing, dumbbells at shoulder height. Press overhead until arms are straight, lower under control.', C),
  ex('arnold-press', 'Arnold Press', 'shoulders', 'dumbbells', 'vertical_push',
    'Start with palms facing you at shoulder height. Rotate palms forward as you press overhead; reverse on the way down.', C),
  ex('overhead-press', 'Barbell Overhead Press', 'shoulders', 'gym', 'vertical_push',
    'Bar on front shoulders, glutes and core tight. Press straight overhead, moving your head back slightly to clear the bar.', C),

  // ----- Horizontal pull ---------------------------------------------------
  ex('table-row', 'Inverted Table Row', 'back', 'bodyweight', 'horizontal_pull',
    'Lie under a sturdy table, grip the edge. Keep body straight and pull your chest to the table, then lower slowly.', C),
  ex('db-row', 'One-Arm Dumbbell Row', 'back', 'dumbbells', 'horizontal_pull',
    'One hand and knee on a bench. Row the dumbbell toward your hip, squeezing your shoulder blade back, then lower.', C),
  ex('db-bent-row', 'Dumbbell Bent-Over Row', 'back', 'dumbbells', 'horizontal_pull',
    'Hinge forward ~45°, flat back. Row both dumbbells to your lower ribs and lower with control.', C),
  ex('barbell-row', 'Barbell Row', 'back', 'gym', 'horizontal_pull',
    'Hinge forward with a flat back. Pull the bar to your lower chest, elbows back, then lower.', C),
  ex('cable-row', 'Seated Cable Row', 'back', 'gym', 'horizontal_pull',
    'Sit tall, feet on the platform. Pull the handle to your stomach, squeeze shoulder blades, extend arms slowly.', C),

  // ----- Vertical pull -----------------------------------------------------
  ex('superman-pulldown', 'Superman Pulldown', 'back', 'bodyweight', 'vertical_pull',
    'Lie face down, arms overhead, chest slightly lifted. Pull elbows down to your sides squeezing your lats, then reach back out.'),
  ex('db-pullover', 'Dumbbell Pullover', 'back', 'dumbbells', 'vertical_pull',
    'Lie across a bench holding one dumbbell over your chest. Lower it behind your head with slightly bent arms, then pull back over.'),
  ex('lat-pulldown', 'Lat Pulldown', 'back', 'gym', 'vertical_pull',
    'Grip the bar wider than shoulders. Pull it to your upper chest, leading with elbows, and return slowly.', C),
  ex('pull-up', 'Pull-Up', 'back', 'gym', 'vertical_pull',
    'Hang from a bar, palms away. Pull until your chin clears the bar, then lower fully. Use a band or machine for assistance.', { compound: true, weighted: false }),
  ex('chin-up', 'Chin-Up', 'back', 'gym', 'vertical_pull',
    'Like a pull-up but palms facing you, which brings in more biceps.', { compound: true, weighted: false }),

  // ----- Chest isolation ---------------------------------------------------
  ex('db-fly', 'Dumbbell Fly', 'chest', 'dumbbells', 'chest_iso',
    'Lie on a bench, dumbbells over chest, slight elbow bend. Open arms wide until you feel a stretch, then hug them back together.'),
  ex('cable-fly', 'Cable Fly', 'chest', 'gym', 'chest_iso',
    'Stand between cable stacks with handles at shoulder height. Bring hands together in a wide arc in front of your chest.'),

  // ----- Shoulder isolation ------------------------------------------------
  ex('prone-yt-raise', 'Prone Y-T Raise', 'shoulders', 'bodyweight', 'shoulder_iso',
    'Lie face down. Lift arms into a "Y" shape, lower, then into a "T". Thumbs up, squeeze shoulder blades.'),
  ex('lateral-raise', 'Dumbbell Lateral Raise', 'shoulders', 'dumbbells', 'shoulder_iso',
    'Raise dumbbells out to the sides to shoulder height with a slight elbow bend. Lower slowly.'),
  ex('rear-delt-fly', 'Rear Delt Fly', 'shoulders', 'dumbbells', 'shoulder_iso',
    'Hinge forward, dumbbells hanging. Raise arms out to the sides, squeezing the back of your shoulders.'),
  ex('face-pull', 'Cable Face Pull', 'shoulders', 'gym', 'shoulder_iso',
    'Rope at head height. Pull toward your face, separating the ends and driving elbows high and back.'),

  // ----- Biceps ------------------------------------------------------------
  ex('db-curl', 'Dumbbell Biceps Curl', 'biceps', 'dumbbells', 'biceps',
    'Elbows pinned at your sides. Curl the dumbbells up, squeeze, and lower slowly without swinging.'),
  ex('hammer-curl', 'Hammer Curl', 'biceps', 'dumbbells', 'biceps',
    'Palms facing each other. Curl the dumbbells up keeping wrists neutral.'),
  ex('barbell-curl', 'Barbell Curl', 'biceps', 'gym', 'biceps',
    'Shoulder-width underhand grip. Curl the bar to your shoulders without leaning back, lower under control.'),

  // ----- Triceps -----------------------------------------------------------
  ex('bench-dip', 'Bench Dip', 'triceps', 'bodyweight', 'triceps',
    'Hands on a bench behind you, legs out front. Bend elbows to lower your hips, then press back up.'),
  ex('diamond-push-up', 'Diamond Push-Up', 'triceps', 'bodyweight', 'triceps',
    'Push-up with hands together under your chest forming a diamond. Keep elbows close to your body.'),
  ex('db-overhead-extension', 'Overhead Triceps Extension', 'triceps', 'dumbbells', 'triceps',
    'Hold one dumbbell overhead with both hands. Lower it behind your head by bending elbows, then extend.'),
  ex('cable-pushdown', 'Cable Triceps Pushdown', 'triceps', 'gym', 'triceps',
    'Elbows at your sides, push the bar or rope down until arms are straight, then let it rise slowly.'),

  // ----- Core --------------------------------------------------------------
  ex('plank', 'Plank', 'core', 'bodyweight', 'core',
    'Forearms on the floor, body in a straight line from head to heels. Brace your abs and glutes and hold.', TIMED),
  ex('side-plank', 'Side Plank', 'core', 'bodyweight', 'core',
    'On one forearm with feet stacked, lift hips into a straight line. Hold, then switch sides.', TIMED),
  ex('hollow-hold', 'Hollow Body Hold', 'core', 'bodyweight', 'core',
    'Lie on your back, lower back pressed down. Lift shoulders and legs a few inches and hold.', TIMED),
  ex('dead-bug', 'Dead Bug', 'core', 'bodyweight', 'core',
    'On your back, arms up and knees at 90°. Slowly extend opposite arm and leg, keeping your lower back flat. Alternate.'),
  ex('bicycle-crunch', 'Bicycle Crunch', 'core', 'bodyweight', 'core',
    'Hands by your head, bring opposite elbow toward opposite knee while extending the other leg. Alternate smoothly.'),
  ex('russian-twist', 'Russian Twist', 'core', 'dumbbells', 'core',
    'Sit leaning back with feet raised, holding a dumbbell. Rotate your torso side to side, touching the weight beside each hip.'),
  ex('hanging-knee-raise', 'Hanging Knee Raise', 'core', 'gym', 'core',
    'Hang from a bar. Raise your knees toward your chest without swinging, then lower slowly.', { weighted: false }),
  ex('cable-woodchop', 'Cable Woodchop', 'core', 'gym', 'core',
    'Cable at shoulder height to one side. Rotate through your torso to pull the handle diagonally across your body.'),

  // ----- Conditioning ------------------------------------------------------
  ex('burpee', 'Burpee', 'full_body', 'bodyweight', 'conditioning',
    'Squat, kick feet back into a plank, do a push-up, jump feet in, and leap up with arms overhead.', { compound: true, weighted: false }),
  ex('mountain-climber', 'Mountain Climbers', 'cardio', 'bodyweight', 'conditioning',
    'From a high plank, drive knees toward your chest one at a time as fast as you can while keeping hips low.', TIMED),
  ex('jumping-jack', 'Jumping Jacks', 'cardio', 'bodyweight', 'conditioning',
    'Jump feet out while raising arms overhead, then jump back together. Keep a steady, quick rhythm.', TIMED),
  ex('high-knees', 'High Knees', 'cardio', 'bodyweight', 'conditioning',
    'Run in place, driving knees up to hip height and pumping your arms.', TIMED),
  ex('db-thruster', 'Dumbbell Thruster', 'full_body', 'dumbbells', 'conditioning',
    'Dumbbells at shoulders, squat down, then stand explosively and press the weights overhead in one motion.', C),
  ex('db-swing', 'Dumbbell Swing', 'full_body', 'dumbbells', 'conditioning',
    'Hold one dumbbell with both hands. Hinge and snap hips forward to swing it to chest height; let it fall back between your legs.', C),
  ex('rower-intervals', 'Rowing Machine Intervals', 'cardio', 'gym', 'conditioning',
    'Row hard for the interval: push with legs, then lean back slightly and pull the handle to your ribs.', TIMED),
  ex('bike-intervals', 'Bike Intervals', 'cardio', 'gym', 'conditioning',
    'On a stationary or air bike, sprint at high effort for the interval, then recover during rest.', TIMED),
];

/** Lookup map for O(1) access by id. */
export const EXERCISE_BY_ID: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((e) => [e.id, e]),
);

/** Safe lookup that never crashes the UI if an old id disappears. */
export function getExercise(id: string): Exercise {
  return (
    EXERCISE_BY_ID[id] ?? {
      id,
      name: 'Unknown exercise',
      muscleGroup: 'full_body',
      equipment: 'bodyweight',
      pattern: 'conditioning',
      compound: false,
      measure: 'reps',
      weighted: false,
      instructions: '',
    }
  );
}

/** Which exercise equipment tiers a user's equipment access unlocks. */
const ALLOWED_EQUIPMENT: Record<EquipmentAccess, ExerciseEquipment[]> = {
  none: ['bodyweight'],
  dumbbells: ['bodyweight', 'dumbbells'],
  full_gym: ['bodyweight', 'dumbbells', 'gym'],
};

export function isExerciseAvailable(exercise: Exercise, access: EquipmentAccess): boolean {
  return ALLOWED_EQUIPMENT[access].includes(exercise.equipment);
}

export function exercisesForEquipment(access: EquipmentAccess): Exercise[] {
  return EXERCISES.filter((e) => isExerciseAvailable(e, access));
}
