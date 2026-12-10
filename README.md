# FitPlan

A cross-platform (iOS + Android) fitness app built with **React Native, Expo SDK 58 and TypeScript**.
No accounts and no cloud: all data is stored on the device in SQLite (`expo-sqlite`).

- **Onboarding & profile**: goal, schedule, session length, level, equipment, optional body stats
- **Rule-based plan generator**: weekly split, sets, reps and rest scaled to your profile, fully editable
- **Workout logging**: check off sets, enter reps/weight, rest timer, "last time" hints, resume after closing the app
- **History**: every finished workout with full set detail and notes
- **Calories**: Mifflin-St Jeor goal suggestion (or your own), quick-add entries, progress ring, daily history
- **Progress charts**: workouts per week, calories vs goal (7/30 days), strength per exercise
- Light & dark mode, lbs/kg, large tap targets for mid-workout use

---

## Run it on your phone with Expo Go

**Prerequisites:** [Node.js 20+](https://nodejs.org) on your computer, and the **Expo Go** app on your
phone ([iOS App Store](https://apps.apple.com/app/expo-go/id982107779) /
[Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)). Expo Go must support
**SDK 58**; update it if it says the project is incompatible.

```bash
cd fitness-app
npm install
npx expo start
```

1. A QR code appears in the terminal.
2. **Android:** open Expo Go and tap *Scan QR code*. **iOS:** scan it with the Camera app.
3. Your phone and computer must be on the same Wi-Fi network. If they can't connect (for example on
   corporate or guest Wi-Fi), run `npx expo start --tunnel` instead.

Everything the app uses (`expo-sqlite`, `react-native-svg`, `expo-haptics`, `expo-linear-gradient`, …)
is bundled in Expo Go, so no custom native build is needed.

**Tip:** in development builds, *Settings → Load demo data (dev only)* adds about 8 weeks of
workouts and 30 days of calories so you can explore History and Progress straight away.

### Other commands

| Command | What it does |
|---|---|
| `npm test` | Unit tests (Jest). Storage tests run the real SQL against an in-memory SQLite. |
| `npm run typecheck` | TypeScript, strict mode |
| `npx expo lint` | ESLint (Expo config, React Compiler rules) |
| `npx expo start --web` | Run in a browser (uses expo-sqlite's WebAssembly build) |
| `npx expo-doctor` | Check dependency versions against the SDK |

To ship to the stores later, use EAS Build (`npx eas-cli@latest build`). You don't need Xcode or
Android Studio for that.

---

## Project structure

```
src/
├── app/                      # Screens (Expo Router: every file is a route)
│   ├── _layout.tsx           # Root: SQLite provider + migrations, app state, theme, onboarding gate
│   ├── onboarding.tsx        # First-launch wizard → generates the first plan
│   ├── (tabs)/               # Bottom tabs
│   │   ├── index.tsx         #   Home: today's workout, resume banner, calories summary, week strip
│   │   ├── plan.tsx          #   Weekly plan + "Regenerate plan"
│   │   ├── history.tsx       #   Past workouts (newest first)
│   │   ├── calories.tsx      #   Ring, quick add, entries (edit/delete), 14-day history
│   │   └── progress.tsx      #   Charts
│   ├── plan/[dayId].tsx      # Day editor: rename, move day, reorder/swap/add/remove, sets/reps/rest
│   ├── exercise-picker.tsx   # Search/filter library; swap suggestions first
│   ├── workout/[dayId].tsx   # Active session: log sets, rest timer, finish + note
│   ├── history/[id].tsx      # Workout detail
│   ├── settings.tsx          # Profile, calorie goal, units, theme, data
│   └── profile-edit.tsx      # Edit profile (offers to regenerate the plan)
├── components/               # Reusable UI: Button, Card, OptionGroup, Stepper, ProgressRing, …
├── features/                 # Screen-specific components & hooks (plan, workout, calories, profile)
├── data/exercises.ts         # Seed exercise library (71 exercises)
├── db/                       # SQLite schema/migrations + repositories (all SQL lives here)
├── logic/                    # Pure, unit-tested business logic (no React, no SQL)
│   ├── planGenerator.ts      #   Split choice, day templates, prescription, time fitting
│   ├── planEditing.ts        #   Immutable plan edits (swap, move, reorder, …)
│   ├── workoutSession.ts     #   Workout draft → saved session
│   ├── calories.ts           #   Mifflin-St Jeor, goal history lookup
│   ├── stats.ts              #   Chart aggregations
│   └── dates.ts, units.ts    #   Date keys, kg/lbs, cm/ft-in
├── state/AppDataProvider.tsx # Profile, settings, plan, calorie goal (React context)
├── theme/                    # Light/dark palettes, ThemeProvider
└── types/models.ts           # Domain models
__tests__/                    # Jest tests (46 tests)
```

**Layering:** screens → `logic/` (pure functions) and `db/` (repositories). Screens never contain SQL,
and `logic/` never touches React or the database, so the rules are easy to read and to test.

---

## Data models & storage

All types live in [`src/types/models.ts`](src/types/models.ts). Weights are always stored in **kg**
and heights in **cm**; conversion to lbs / ft-in happens only in the UI. Calendar days are local
`YYYY-MM-DD` strings.

| Model | Stored in | Notes |
|---|---|---|
| `Profile` | `kv` table (`profile`) | goal, training weekdays, session length, level, equipment, optional sex/age/height/weight/activity |
| `Settings` | `kv` (`settings`) | weight unit, theme, calorie goal override |
| `WeeklyPlan` → `PlanDay[]` → `PlanExercise[]` | `kv` (`plan`) | a document edited as a whole |
| `WorkoutDraft` | `kv` (`workoutDraft`) | in-progress workout, saved as you go so it survives the app closing |
| `WorkoutSession` | `workout_sessions` + `workout_sets` | one row per set, indexed by exercise for history and charts |
| `CalorieEntry` | `calorie_entries` | indexed by date |
| goal history | `calorie_goals` | the goal in effect from a date onward, so past days chart against the goal at the time |

Schema changes go through versioned migrations in [`src/db/schema.ts`](src/db/schema.ts), tracked
with `PRAGMA user_version`. Append a new migration and never edit a shipped one.

---

## How the plan generator works

[`src/logic/planGenerator.ts`](src/logic/planGenerator.ts) is fully rule-based:

1. **Split** from days per week: 1–2 → full body · 3 → full body, or push/pull/legs for
   intermediate/advanced muscle-builders · 4 → upper/lower · 5–6 → push/pull/legs ·
   7 → PPL ×2 plus an active-recovery day. Repeated day types get A/B/C variants with different exercises.
2. **Day templates** list movement-pattern slots in priority order (e.g. squat, horizontal push,
   horizontal pull, hinge, …), so the big compound lifts come first.
3. **Exercise choice** fills each slot only from exercises your equipment allows, preferring your
   best equipment (barbells in a gym, dumbbells at home). Beginners don't get plyometric or advanced moves.
4. **Prescription** comes from level (sets) and goal (reps and rest). For example, building muscle is
   8–12 reps with 60–90s rest; endurance is 15–20 reps with 30–45s rest. Advanced lifters get heavier
   compound work, and beginners get a little more rest.
5. **Session length**: slots are added while the estimated time (sets × work + rest + transitions +
   warm-up) fits your session length. Fat-loss and endurance goals get a conditioning finisher.

## Calorie goal

`BMR = 10·kg + 6.25·cm − 5·age + (5 male / −161 female / −78 unspecified)`, × activity multiplier
(1.2–1.9), then adjusted for the goal: −500 for fat loss (never below BMR or a safe floor), +300 for
muscle, +200 for endurance. The result is rounded to the nearest 50. You can override it in Settings.
