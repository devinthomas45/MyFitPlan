/**
 * Edit the profile after onboarding. If anything that affects the plan
 * changed, offer to regenerate the plan.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Button } from '@/components/Button';
import { confirm } from '@/components/confirm';
import { OptionGroup } from '@/components/OptionGroup';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { BodyStatsField } from '@/features/profile/BodyStatsField';
import { completeProfile, trainingFieldsChanged, type ProfileDraft } from '@/features/profile/draft';
import {
  EQUIPMENT_OPTIONS,
  GOAL_OPTIONS,
  LEVEL_OPTIONS,
  SESSION_OPTIONS,
} from '@/features/profile/options';
import { ScheduleField } from '@/features/profile/ScheduleField';
import { generatePlan } from '@/logic/planGenerator';
import { useAppData } from '@/state/AppDataProvider';
import { spacing } from '@/theme/colors';

export default function ProfileEditScreen() {
  const { profile, saveProfile, savePlan, settings, updateSettings } = useAppData();
  const [draft, setDraft] = useState<ProfileDraft>(profile ?? {});
  const [saving, setSaving] = useState(false);
  const update = (patch: ProfileDraft) => setDraft((d) => ({ ...d, ...patch }));
  const complete = completeProfile(draft);

  const save = async () => {
    if (!complete || !profile) return;
    setSaving(true);
    if (trainingFieldsChanged(profile, complete)) {
      const regenerate = await confirm(
        'Update your plan?',
        'Your training settings changed. Regenerate the weekly plan to match? (Cancel keeps your current plan.)',
        'Regenerate',
      );
      if (regenerate) await savePlan(generatePlan(complete));
    }
    await saveProfile(complete);
    setSaving(false);
    router.back();
  };

  return (
    <Screen footer={<Button title="Save profile" icon="checkmark" onPress={save} disabled={!complete} loading={saving} />}>
      <Field title="Goal">
        <OptionGroup options={GOAL_OPTIONS} value={draft.goal} onChange={(goal) => update({ goal })} />
      </Field>
      <Field title="Schedule">
        <ScheduleField days={draft.trainingDays ?? []} onChange={(trainingDays) => update({ trainingDays })} />
      </Field>
      <Field title="Time per session">
        <OptionGroup
          layout="chips"
          options={SESSION_OPTIONS}
          value={draft.sessionMinutes}
          onChange={(sessionMinutes) => update({ sessionMinutes })}
        />
      </Field>
      <Field title="Experience">
        <OptionGroup options={LEVEL_OPTIONS} value={draft.level} onChange={(level) => update({ level })} />
      </Field>
      <Field title="Equipment">
        <OptionGroup options={EQUIPMENT_OPTIONS} value={draft.equipment} onChange={(equipment) => update({ equipment })} />
      </Field>
      <Field title="Body stats (optional)">
        <BodyStatsField
          value={draft}
          onChange={update}
          unit={settings.weightUnit}
          onUnitChange={(weightUnit) => updateSettings({ weightUnit })}
        />
      </Field>
    </Screen>
  );
}

function Field({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ field: { gap: spacing.md } });
