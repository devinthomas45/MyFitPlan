/**
 * Plan tab: the weekly schedule. Tap a day to edit it; "Regenerate plan"
 * rebuilds the whole week from the current profile.
 */
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { confirm } from '@/components/confirm';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { getExercise } from '@/data/exercises';
import { EQUIPMENT_OPTIONS, GOAL_OPTIONS, LEVEL_OPTIONS } from '@/features/profile/options';
import { WEEK_ORDER, WEEKDAY_LONG } from '@/logic/dates';
import { dayForWeekday } from '@/logic/planEditing';
import { estimateDayMinutes, generatePlan } from '@/logic/planGenerator';
import { useAppData } from '@/state/AppDataProvider';
import { radius, spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';

const labelOf = <T,>(opts: { value: T; label: string }[], v: T) =>
  opts.find((o) => o.value === v)?.label ?? '';

export default function PlanScreen() {
  const { colors } = useTheme();
  const { plan, profile, savePlan } = useAppData();
  const today = new Date().getDay();

  const regenerate = async () => {
    if (!profile) return;
    const ok = await confirm(
      'Regenerate plan?',
      'This replaces your current plan, including any edits you made. Your workout history is kept.',
      'Regenerate',
      true,
    );
    if (ok) await savePlan(generatePlan(profile));
  };

  if (!plan || !profile) {
    return (
      <Screen>
        <EmptyState
          icon="calendar-outline"
          title="No plan yet"
          message="Generate a plan from your profile to get started."
          action={profile ? <Button title="Generate plan" onPress={() => savePlan(generatePlan(profile))} /> : null}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.summary}>
        <AppText variant="heading">Your week</AppText>
        <AppText muted>
          {labelOf(GOAL_OPTIONS, profile.goal)} · {labelOf(LEVEL_OPTIONS, profile.level)} ·{' '}
          {labelOf(EQUIPMENT_OPTIONS, profile.equipment)} · {profile.sessionMinutes} min
        </AppText>
      </View>

      {WEEK_ORDER.map((weekday) => {
        const day = dayForWeekday(plan, weekday);
        const isToday = weekday === today;
        if (!day) {
          return (
            <View key={weekday} style={[styles.rest, { borderColor: colors.border }]}>
              <AppText variant="subheading" muted>
                {WEEKDAY_LONG[weekday]}
                {isToday ? ' · Today' : ''}
              </AppText>
              <View style={styles.row}>
                <Ionicons name="bed-outline" size={18} color={colors.textMuted} />
                <AppText muted>Rest</AppText>
              </View>
            </View>
          );
        }
        return (
          <Card
            key={weekday}
            onPress={() => router.push(`/plan/${day.id}`)}
            accessibilityLabel={`Edit ${day.name} on ${WEEKDAY_LONG[weekday]}`}
            style={isToday ? { borderColor: colors.primary, borderWidth: 2 } : undefined}
          >
            <View style={styles.cardHeader}>
              <View style={styles.flex}>
                <AppText variant="caption" color={colors.primary} style={styles.weekday}>
                  {WEEKDAY_LONG[weekday].toUpperCase()}
                  {isToday ? ' · TODAY' : ''}
                </AppText>
                <AppText variant="heading">{day.name}</AppText>
              </View>
              <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
            </View>
            <View style={styles.row}>
              <Pill icon="list" text={`${day.exercises.length} exercises`} />
              <Pill icon="time-outline" text={`~${estimateDayMinutes(day)} min`} />
            </View>
            <AppText muted numberOfLines={2}>
              {day.exercises.map((s) => getExercise(s.exerciseId).name).join(' · ')}
            </AppText>
          </Card>
        );
      })}

      <Button title="Regenerate plan" icon="refresh" variant="secondary" onPress={regenerate} />
      <AppText variant="caption" muted style={styles.hint}>
        Tip: tap a day to swap, add, remove or reorder exercises, or move it to another day.
      </AppText>
    </Screen>
  );
}

function Pill({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: colors.surfaceAlt }]}>
      <Ionicons name={icon} size={14} color={colors.textMuted} />
      <AppText variant="caption" muted>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.xs },
  rest: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  weekday: { fontWeight: '700', letterSpacing: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  hint: { textAlign: 'center' },
});
