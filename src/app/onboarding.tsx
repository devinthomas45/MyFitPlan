/**
 * First-launch onboarding wizard. Collects the profile one question per
 * step, then generates the first weekly plan. Saving the profile flips the
 * root layout's guard, which navigates into the tabs automatically.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { OptionGroup } from '@/components/OptionGroup';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { BodyStatsField } from '@/features/profile/BodyStatsField';
import { completeProfile, type ProfileDraft } from '@/features/profile/draft';
import {
  EQUIPMENT_OPTIONS,
  GOAL_OPTIONS,
  LEVEL_OPTIONS,
  SESSION_OPTIONS,
} from '@/features/profile/options';
import { ScheduleField } from '@/features/profile/ScheduleField';
import { generatePlan, suggestTrainingDays } from '@/logic/planGenerator';
import { useAppData } from '@/state/AppDataProvider';
import { radius, spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';

interface Step {
  title: string;
  subtitle: string;
  /** Whether the user may continue from this step. */
  isValid: (d: ProfileDraft) => boolean;
  optional?: boolean;
}

const STEPS: Step[] = [
  { title: "What's your main goal?", subtitle: 'This shapes your reps, rest times and plan style.', isValid: (d) => !!d.goal },
  { title: 'When can you train?', subtitle: 'Pick how many days, then which ones.', isValid: (d) => !!d.trainingDays?.length },
  { title: 'How long per session?', subtitle: "We'll fit the number of exercises to your time.", isValid: (d) => !!d.sessionMinutes },
  { title: "What's your experience?", subtitle: 'Sets, reps and rest scale with your level.', isValid: (d) => !!d.level },
  { title: 'What equipment do you have?', subtitle: 'Only exercises you can do will be included.', isValid: (d) => !!d.equipment },
  { title: 'About you (optional)', subtitle: 'Used only to suggest a daily calorie goal. Stored on this device.', isValid: () => true, optional: true },
];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const { saveProfile, savePlan, settings, updateSettings } = useAppData();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>({
    trainingDays: suggestTrainingDays(3),
    sessionMinutes: 45,
  });

  const update = (patch: ProfileDraft) => setDraft((d) => ({ ...d, ...patch }));
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const finish = async () => {
    const profile = completeProfile(draft);
    if (!profile) return;
    setSaving(true);
    // Save the plan first: saving the profile triggers navigation to the tabs.
    await savePlan(generatePlan(profile));
    await saveProfile(profile);
  };

  const next = () => (isLast ? finish() : setStep((s) => s + 1));

  return (
    <Screen
      edges={['top', 'bottom']}
      footer={
        <View style={styles.footer}>
          {step > 0 ? (
            <Button title="Back" variant="ghost" onPress={() => setStep((s) => s - 1)} style={styles.back} />
          ) : null}
          <Button
            title={isLast ? 'Build my plan' : 'Next'}
            icon={isLast ? 'sparkles' : 'arrow-forward'}
            onPress={next}
            disabled={!current.isValid(draft)}
            loading={saving}
            style={styles.next}
          />
        </View>
      }
    >
      {/* Progress bar */}
      <View style={styles.progress}>
        {STEPS.map((_, i) => (
          <View
            key={i}
            style={[styles.segment, { backgroundColor: i <= step ? colors.primary : colors.border }]}
          />
        ))}
      </View>

      <View style={styles.header}>
        {step === 0 ? (
          <AppText variant="caption" color={colors.primary} style={styles.brand}>
            WELCOME TO FITPLAN
          </AppText>
        ) : null}
        <AppText variant="title">{current.title}</AppText>
        <AppText muted>{current.subtitle}</AppText>
      </View>

      {step === 0 && <OptionGroup options={GOAL_OPTIONS} value={draft.goal} onChange={(goal) => update({ goal })} />}
      {step === 1 && (
        <ScheduleField days={draft.trainingDays ?? []} onChange={(trainingDays) => update({ trainingDays })} />
      )}
      {step === 2 && (
        <OptionGroup
          options={SESSION_OPTIONS}
          value={draft.sessionMinutes}
          onChange={(sessionMinutes) => update({ sessionMinutes })}
        />
      )}
      {step === 3 && <OptionGroup options={LEVEL_OPTIONS} value={draft.level} onChange={(level) => update({ level })} />}
      {step === 4 && (
        <OptionGroup options={EQUIPMENT_OPTIONS} value={draft.equipment} onChange={(equipment) => update({ equipment })} />
      )}
      {step === 5 && (
        <BodyStatsField
          value={draft}
          onChange={update}
          unit={settings.weightUnit}
          onUnitChange={(weightUnit) => updateSettings({ weightUnit })}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: spacing.xs },
  segment: { flex: 1, height: 6, borderRadius: radius.pill },
  header: { gap: spacing.sm, marginTop: spacing.sm },
  brand: { fontWeight: '800', letterSpacing: 1.5 },
  footer: { flexDirection: 'row', gap: spacing.md },
  back: { flex: 1 },
  next: { flex: 2 },
});
