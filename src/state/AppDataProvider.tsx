/**
 * App-wide state: profile, settings and the weekly plan.
 *
 * These three documents are small and read by most screens, so they live in
 * React context (loaded once at startup). Larger, screen-specific data –
 * workout history and calorie entries – is queried by each screen directly
 * through the repositories in `src/db`.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { DEFAULT_SETTINGS, deleteDoc, getDoc, getGoalOn, setDoc, setGoalFrom } from '@/db';
import { effectiveCalorieGoal, suggestCalorieGoal, type CalorieSuggestion } from '@/logic/calories';
import { todayKey } from '@/logic/dates';
import type { Profile, Settings, WeeklyPlan } from '@/types/models';

interface AppData {
  ready: boolean;
  profile: Profile | null;
  settings: Settings;
  plan: WeeklyPlan | null;
  /** Today's daily calorie goal (override, else suggestion, else default). */
  calorieGoal: number;
  /** Suggested goal from the profile, or null if body stats are missing. */
  calorieSuggestion: CalorieSuggestion | null;
  saveProfile: (profile: Profile) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  savePlan: (plan: WeeklyPlan) => Promise<void>;
  /** Wipes profile, plan and draft (Settings → "Start over"). History is kept. */
  resetProfile: () => Promise<void>;
}

const AppDataContext = createContext<AppData | null>(null);

export function AppDataProvider({ children }: PropsWithChildren) {
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [plan, setPlan] = useState<WeeklyPlan | null>(null);

  // Initial load.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [p, s, pl] = await Promise.all([
        getDoc(db, 'profile'),
        getDoc(db, 'settings'),
        getDoc(db, 'plan'),
      ]);
      if (cancelled) return;
      setProfile(p);
      // Merge with defaults so newly added settings get sensible values.
      setSettings({ ...DEFAULT_SETTINGS, ...s });
      setPlan(pl);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [db]);

  const calorieSuggestion = useMemo(() => suggestCalorieGoal(profile), [profile]);
  const calorieGoal = effectiveCalorieGoal(profile, settings);

  // Record goal changes in the goal history (from today onward) so past days
  // keep being compared against the goal that applied at the time.
  useEffect(() => {
    if (!ready || !profile) return;
    const today = todayKey();
    getGoalOn(db, today).then((current) => {
      if (current !== calorieGoal) setGoalFrom(db, today, calorieGoal);
    });
  }, [db, ready, profile, calorieGoal]);

  const saveProfile = useCallback(
    async (next: Profile) => {
      await setDoc(db, 'profile', next);
      setProfile(next);
    },
    [db],
  );

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const next = { ...settings, ...patch };
      await setDoc(db, 'settings', next);
      setSettings(next);
    },
    [db, settings],
  );

  const savePlan = useCallback(
    async (next: WeeklyPlan) => {
      await setDoc(db, 'plan', next);
      setPlan(next);
    },
    [db],
  );

  const resetProfile = useCallback(async () => {
    await Promise.all([deleteDoc(db, 'profile'), deleteDoc(db, 'plan'), deleteDoc(db, 'workoutDraft')]);
    setProfile(null);
    setPlan(null);
  }, [db]);

  const value = useMemo<AppData>(
    () => ({
      ready,
      profile,
      settings,
      plan,
      calorieGoal,
      calorieSuggestion,
      saveProfile,
      updateSettings,
      savePlan,
      resetProfile,
    }),
    [ready, profile, settings, plan, calorieGoal, calorieSuggestion, saveProfile, updateSettings, savePlan, resetProfile],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppData {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData must be used inside <AppDataProvider>');
  return ctx;
}
