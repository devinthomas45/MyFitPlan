/**
 * Home tab: today's scheduled workout (or rest day), a resume banner for an
 * unfinished workout, this week's progress, and today's calorie summary.
 */
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { getExercise } from '@/data/exercises';
import { getDailyTotals, getDoc, listWorkoutStartTimes } from '@/db';
import { CalorieRing } from '@/features/calories/CalorieRing';
import { addDays, parseDateKey, startOfWeek, toDateKey, todayKey, WEEK_ORDER, WEEKDAY_LONG, WEEKDAY_SHORT } from '@/logic/dates';
import { dayForWeekday, formatPrescription, sortedDays } from '@/logic/planEditing';
import { estimateDayMinutes } from '@/logic/planGenerator';
import { useAppData } from '@/state/AppDataProvider';
import { radius, spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { PlanDay, WorkoutDraft } from '@/types/models';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { plan, calorieGoal } = useAppData();
  const [draft, setDraft] = useState<WorkoutDraft | null>(null);
  const [doneDates, setDoneDates] = useState<Set<string>>(new Set());
  const [showOtherDays, setShowOtherDays] = useState(false);
  const [caloriesToday, setCaloriesToday] = useState(0);

  const today = todayKey();
  const weekStart = startOfWeek(today);
  const todayPlan = dayForWeekday(plan, new Date().getDay() as PlanDay['weekday']);

  useFocusEffect(
    useCallback(() => {
      getDoc(db, 'workoutDraft').then(setDraft);
      getDailyTotals(db, today, today).then((t) => setCaloriesToday(t[today] ?? 0));
      listWorkoutStartTimes(db, parseDateKey(weekStart).toISOString()).then((times) =>
        setDoneDates(new Set(times.map((t) => toDateKey(new Date(t))))),
      );
    }, [db, weekStart, today]),
  );

  const start = (day: PlanDay) => router.push(`/workout/${day.id}`);
  const trainedToday = doneDates.has(today);

  return (
    <Screen>
      <View>
        <AppText muted>{parseDateKey(today).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</AppText>
        <AppText variant="title">{greeting()}</AppText>
      </View>

      {draft ? (
        <Card style={{ borderColor: colors.warning, borderWidth: 2 }}>
          <View style={styles.row}>
            <Ionicons name="play-circle" size={28} color={colors.warning} />
            <View style={styles.flex}>
              <AppText variant="subheading">Workout in progress</AppText>
              <AppText muted>{draft.name}</AppText>
            </View>
          </View>
          <Button title="Resume workout" icon="play" onPress={() => router.push(`/workout/${draft.planDayId}`)} />
        </Card>
      ) : null}

      {/* Today's workout */}
      {todayPlan ? (
        <Card>
          <AppText variant="caption" color={colors.primary} style={styles.kicker}>
            {"TODAY'S WORKOUT"}
          </AppText>
          <AppText variant="title">{todayPlan.name}</AppText>
          <AppText muted>
            {todayPlan.exercises.length} exercises · ~{estimateDayMinutes(todayPlan)} min
          </AppText>
          <View style={styles.exerciseList}>
            {todayPlan.exercises.map((s, i) => (
              <View key={s.id} style={styles.exerciseRow}>
                <AppText muted style={styles.num}>
                  {i + 1}
                </AppText>
                <AppText style={styles.flex} numberOfLines={1}>
                  {getExercise(s.exerciseId).name}
                </AppText>
                <AppText muted>{formatPrescription(s)}</AppText>
              </View>
            ))}
          </View>
          {trainedToday ? (
            <View style={[styles.doneBanner, { backgroundColor: colors.successSoft }]}>
              <Ionicons name="checkmark-circle" size={22} color={colors.success} />
              <AppText color={colors.success} variant="subheading">
                Done for today – nice!
              </AppText>
            </View>
          ) : null}
          {draft?.planDayId !== todayPlan.id ? (
            <Button
              title={trainedToday ? 'Train again' : 'Start workout'}
              icon="play"
              variant={trainedToday ? 'secondary' : 'primary'}
              onPress={() => start(todayPlan)}
            />
          ) : null}
        </Card>
      ) : (
        <Card>
          <View style={styles.row}>
            <Ionicons name="bed-outline" size={32} color={colors.primary} />
            <View style={styles.flex}>
              <AppText variant="heading">Rest day</AppText>
              <AppText muted>{nextWorkoutText(plan?.days ?? [])}</AppText>
            </View>
          </View>
          {plan?.days.length ? (
            <Button
              title={showOtherDays ? 'Hide workouts' : 'Train anyway'}
              variant="secondary"
              icon="barbell-outline"
              onPress={() => setShowOtherDays((v) => !v)}
            />
          ) : null}
        </Card>
      )}

      {showOtherDays && plan
        ? sortedDays(plan).map((d) => (
            <Card key={d.id} onPress={() => start(d)} accessibilityLabel={`Start ${d.name}`}>
              <View style={styles.row}>
                <View style={styles.flex}>
                  <AppText variant="subheading">{d.name}</AppText>
                  <AppText variant="caption" muted>
                    {WEEKDAY_LONG[d.weekday]} · {d.exercises.length} exercises
                  </AppText>
                </View>
                <Ionicons name="play-circle" size={32} color={colors.primary} />
              </View>
            </Card>
          ))
        : null}

      {/* Calories today */}
      <Card onPress={() => router.navigate('/calories')} accessibilityLabel="Open calorie tracker">
        <View style={styles.row}>
          <CalorieRing total={caloriesToday} goal={calorieGoal} size={110} />
          <View style={styles.flex}>
            <AppText variant="subheading">Calories today</AppText>
            <AppText muted>
              {caloriesToday <= calorieGoal
                ? `${(calorieGoal - caloriesToday).toLocaleString()} kcal remaining`
                : `${(caloriesToday - calorieGoal).toLocaleString()} kcal over goal`}
            </AppText>
            <AppText variant="caption" color={colors.primary} style={styles.link}>
              Log food →
            </AppText>
          </View>
        </View>
      </Card>

      {/* This week */}
      <Card>
        <AppText variant="subheading">This week</AppText>
        <View style={styles.week}>
          {WEEK_ORDER.map((wd, i) => {
            const key = addDays(weekStart, i);
            const planned = !!dayForWeekday(plan, wd);
            const done = doneDates.has(key);
            const isToday = key === today;
            return (
              <View key={wd} style={styles.weekDay}>
                <AppText variant="caption" muted={!isToday} color={isToday ? colors.primary : undefined}>
                  {WEEKDAY_SHORT[wd].charAt(0)}
                </AppText>
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: done ? colors.success : planned ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: isToday ? colors.primary : 'transparent',
                    },
                  ]}
                  accessibilityLabel={`${WEEKDAY_LONG[wd]}: ${done ? 'workout done' : planned ? 'planned' : 'rest'}`}
                >
                  {done ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
                </View>
              </View>
            );
          })}
        </View>
        <AppText variant="caption" muted>
          {doneDates.size} of {plan?.days.length ?? 0} planned workouts done
        </AppText>
      </Card>
    </Screen>
  );
}

/** "Next: Push A on Thursday" for rest days. */
function nextWorkoutText(days: PlanDay[]): string {
  const todayWd = new Date().getDay();
  for (let offset = 1; offset <= 7; offset++) {
    const wd = (todayWd + offset) % 7;
    const d = days.find((x) => x.weekday === wd);
    if (d) return `Next: ${d.name} ${offset === 1 ? 'tomorrow' : `on ${WEEKDAY_LONG[wd]}`}. Recover well!`;
  }
  return 'Enjoy your rest.';
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  kicker: { fontWeight: '800', letterSpacing: 1 },
  link: { fontWeight: '700', marginTop: spacing.xs },
  exerciseList: { gap: 6, marginVertical: spacing.xs },
  exerciseRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  num: { width: 18 },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: spacing.xs },
  weekDay: { alignItems: 'center', gap: 6 },
  dot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
