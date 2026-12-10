/**
 * Settings: profile, units, appearance and data management.
 */
import { useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { loadDemoData } from '@/db/demoData';
import { StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { confirm } from '@/components/confirm';
import { OptionGroup } from '@/components/OptionGroup';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { DEFAULT_CALORIE_GOAL } from '@/logic/calories';
import { parseNumber } from '@/logic/units';
import {
  EQUIPMENT_OPTIONS,
  GOAL_OPTIONS,
  LEVEL_OPTIONS,
} from '@/features/profile/options';
import { WEEK_ORDER, WEEKDAY_SHORT } from '@/logic/dates';
import { useAppData } from '@/state/AppDataProvider';
import { spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { ThemePreference, WeightUnit } from '@/types/models';

const labelOf = <T,>(opts: { value: T; label: string }[], v: T) =>
  opts.find((o) => o.value === v)?.label ?? '';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const { profile, plan, settings, updateSettings, resetProfile, calorieGoal } = useAppData();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const loadDemo = async () => {
    if (!plan) return;
    const ok = await confirm(
      'Load demo data?',
      'Adds ~8 weeks of sample workouts and 30 days of calorie entries so you can explore History and Progress.',
      'Load',
    );
    if (!ok) return;
    setLoadingDemo(true);
    await loadDemoData(db, plan, calorieGoal);
    setLoadingDemo(false);
  };

  const startOver = async () => {
    const ok = await confirm(
      'Start over?',
      'This clears your profile and plan and returns to onboarding. Workout and calorie history are kept.',
      'Start over',
      true,
    );
    if (ok) await resetProfile();
  };

  return (
    <Screen>
      <Section title="Profile">
        {profile ? (
          <Card onPress={() => router.push('/profile-edit')} accessibilityLabel="Edit profile">
            <View style={styles.row}>
              <View style={styles.flex}>
                <AppText variant="subheading">{labelOf(GOAL_OPTIONS, profile.goal)}</AppText>
                <AppText muted>
                  {labelOf(LEVEL_OPTIONS, profile.level)} · {labelOf(EQUIPMENT_OPTIONS, profile.equipment)}
                </AppText>
                <AppText muted>
                  {WEEK_ORDER.filter((d) => profile.trainingDays.includes(d))
                    .map((d) => WEEKDAY_SHORT[d])
                    .join(', ')}{' '}
                  · {profile.sessionMinutes} min
                </AppText>
              </View>
              <Ionicons name="create-outline" size={24} color={colors.primary} />
            </View>
          </Card>
        ) : null}
      </Section>

      <Section title="Daily calorie goal">
        <CalorieGoalSettings />
      </Section>

      <Section title="Units">
        <OptionGroup
          layout="chips"
          options={[
            { value: 'lbs', label: 'Pounds (lbs)' },
            { value: 'kg', label: 'Kilograms (kg)' },
          ]}
          value={settings.weightUnit}
          onChange={(weightUnit) => updateSettings({ weightUnit: weightUnit as WeightUnit })}
        />
      </Section>

      <Section title="Appearance">
        <OptionGroup
          layout="chips"
          options={[
            { value: 'system', label: 'System', icon: 'phone-portrait-outline' },
            { value: 'light', label: 'Light', icon: 'sunny-outline' },
            { value: 'dark', label: 'Dark', icon: 'moon-outline' },
          ]}
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme: theme as ThemePreference })}
        />
      </Section>

      <Section title="Data">
        <AppText variant="caption" muted>
          Everything is stored only on this device. No account, no cloud.
        </AppText>
        {__DEV__ ? (
          <Button
            title="Load demo data (dev only)"
            icon="flask-outline"
            variant="ghost"
            onPress={loadDemo}
            loading={loadingDemo}
          />
        ) : null}
        <Button title="Start over" icon="refresh-circle-outline" variant="danger" onPress={startOver} />
      </Section>
    </Screen>
  );
}

/** Shows the suggested goal (with its breakdown) and an optional override. */
function CalorieGoalSettings() {
  const { colors } = useTheme();
  const { settings, updateSettings, calorieSuggestion, calorieGoal } = useAppData();
  const custom = settings.calorieGoalOverride !== null;
  const [text, setText] = useState(String(settings.calorieGoalOverride ?? calorieGoal));

  const commit = (t: string) => {
    const n = parseNumber(t);
    if (n !== null && n >= 800 && n <= 10000) updateSettings({ calorieGoalOverride: Math.round(n) });
  };

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.flex}>
          <AppText variant="caption" muted>
            CURRENT GOAL
          </AppText>
          <AppText variant="stat" color={colors.accent}>
            {calorieGoal.toLocaleString()} kcal
          </AppText>
        </View>
      </View>
      {calorieSuggestion ? (
        <AppText variant="caption" muted>
          Suggested {calorieSuggestion.goal.toLocaleString()} kcal: BMR {calorieSuggestion.bmr} (Mifflin-St Jeor) ×
          activity = {calorieSuggestion.tdee} maintenance{' '}
          {calorieSuggestion.adjustment ? `${calorieSuggestion.adjustment > 0 ? '+' : '−'} ${Math.abs(calorieSuggestion.adjustment)} for your goal` : ''}
        </AppText>
      ) : (
        <AppText variant="caption" muted>
          Add your age, height and weight in your profile to get a personalised suggestion. Using{' '}
          {DEFAULT_CALORIE_GOAL} kcal until then.
        </AppText>
      )}
      <View style={styles.row}>
        <AppText style={styles.flex}>Use a custom goal</AppText>
        <Switch
          value={custom}
          accessibilityLabel="Use a custom calorie goal"
          onValueChange={(on) =>
            updateSettings({ calorieGoalOverride: on ? parseNumber(text) ?? calorieGoal : null })
          }
        />
      </View>
      {custom ? (
        <TextField
          label="Custom goal"
          suffix="kcal"
          keyboardType="number-pad"
          value={text}
          onChangeText={(t) => {
            setText(t);
            commit(t);
          }}
        />
      ) : null}
    </Card>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="caption" muted style={styles.sectionTitle}>
        {title.toUpperCase()}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  sectionTitle: { fontWeight: '700', letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
});
