/** Stage 4: calorie goal maths. */
import { effectiveCalorieGoal, goalForDate, suggestCalorieGoal } from '@/logic/calories';
import type { Profile } from '@/types/models';

const profile: Profile = {
  goal: 'general_fitness',
  trainingDays: [1, 3, 5],
  sessionMinutes: 45,
  level: 'beginner',
  equipment: 'none',
  sex: 'male',
  age: 30,
  heightCm: 180,
  weightKg: 80,
  activityLevel: 'moderate',
};

describe('suggestCalorieGoal (Mifflin-St Jeor)', () => {
  it('computes BMR and TDEE for a known example', () => {
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780; ×1.55 = 2759
    const s = suggestCalorieGoal(profile)!;
    expect(s.bmr).toBe(1780);
    expect(s.tdee).toBe(2759);
    expect(s.goal).toBe(2750); // rounded to nearest 50
  });

  it('adjusts for goal and uses the female constant', () => {
    expect(suggestCalorieGoal({ ...profile, goal: 'lose_fat' })!.goal).toBe(2250);
    expect(suggestCalorieGoal({ ...profile, goal: 'build_muscle' })!.goal).toBe(3050);
    // 10*60 + 6.25*165 - 5*25 - 161 = 1345.25; ×1.375 = 1849.7; -500 -> floor at BMR 1345 -> 1350
    const f = suggestCalorieGoal({
      ...profile, sex: 'female', weightKg: 60, heightCm: 165, age: 25,
      activityLevel: 'light', goal: 'lose_fat',
    })!;
    expect(f.bmr).toBe(1345);
    expect(f.goal).toBe(1350);
  });

  it('returns null without body stats, and falls back to override/default', () => {
    const bare = { ...profile, age: undefined };
    expect(suggestCalorieGoal(bare)).toBeNull();
    const settings = { weightUnit: 'kg', theme: 'system', calorieGoalOverride: null } as const;
    expect(effectiveCalorieGoal(bare, settings)).toBe(2000);
    expect(effectiveCalorieGoal(profile, { ...settings, calorieGoalOverride: 1800 })).toBe(1800);
  });
});

describe('goalForDate', () => {
  const history = [
    { effectiveDate: '2026-12-01', goal: 2200 },
    { effectiveDate: '2026-12-05', goal: 1900 },
  ];
  it('uses the goal in effect on each date', () => {
    expect(goalForDate(history, '2026-11-20', 2000)).toBe(2200);
    expect(goalForDate(history, '2026-12-04', 2000)).toBe(2200);
    expect(goalForDate(history, '2026-12-05', 2000)).toBe(1900);
    expect(goalForDate(history, '2027-01-01', 2000)).toBe(1900);
    expect(goalForDate([], '2027-01-01', 2000)).toBe(2000);
  });
});
