/**
 * Progress tab: three charts built with react-native-gifted-charts.
 *   1. Workouts completed per week (bar, last 8 weeks)
 *   2. Daily calories vs goal (line + dashed goal line, 7 / 30 days)
 *   3. Strength progress: max weight per workout for a chosen exercise
 * Tap a bar or drag across a line to see exact values.
 */
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { Card } from '@/components/Card';
import { OptionGroup } from '@/components/OptionGroup';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { getExercise } from '@/data/exercises';
import {
  getDailyTotals,
  getMaxWeightHistory,
  listGoalHistory,
  listWeightedExerciseIds,
  listWorkoutStartTimes,
  type GoalChange,
} from '@/db';
import { addDays, formatDayLabel, formatShortDate, parseDateKey, startOfWeek, todayKey } from '@/logic/dates';
import {
  caloriesVsGoal,
  niceCeiling,
  strengthSeries,
  summarizeCalories,
  workoutsPerWeek,
  tidySections,
  type StrengthPoint,
} from '@/logic/stats';
import { useAppData } from '@/state/AppDataProvider';
import { radius, spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';

const WEEKS = 8;
const Y_AXIS_WIDTH = 40;

export default function ProgressScreen() {
  const db = useSQLiteContext();
  const { calorieGoal, settings } = useAppData();
  const today = todayKey();

  const [startTimes, setStartTimes] = useState<string[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [goals, setGoals] = useState<GoalChange[]>([]);
  const [exerciseIds, setExerciseIds] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      const since = parseDateKey(addDays(startOfWeek(today), -7 * (WEEKS - 1))).toISOString();
      listWorkoutStartTimes(db, since).then(setStartTimes);
      getDailyTotals(db, addDays(today, -29), today).then(setTotals);
      listGoalHistory(db).then(setGoals);
      listWeightedExerciseIds(db).then(setExerciseIds);
    }, [db, today]),
  );

  const weeks = useMemo(() => workoutsPerWeek(startTimes, WEEKS, today), [startTimes, today]);
  const thisWeek = weeks[weeks.length - 1]?.count ?? 0;
  const week7 = summarizeCalories(caloriesVsGoal(totals, goals, calorieGoal, 7, today));

  return (
    <Screen>
      <View style={styles.tiles}>
        <StatTile label="This week" value={String(thisWeek)} unit="workouts" />
        <StatTile label={`Last ${WEEKS} weeks`} value={String(startTimes.length)} unit="workouts" />
        <StatTile label="Avg (7 days)" value={week7.loggedDays ? week7.average.toLocaleString() : '—'} unit="kcal/day" />
      </View>

      <WorkoutsChart weeks={weeks} />
      <CaloriesChart totals={totals} goals={goals} currentGoal={calorieGoal} today={today} />
      <StrengthChart exerciseIds={exerciseIds} unit={settings.weightUnit} />
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Shared pieces
// ---------------------------------------------------------------------------

function useChartWidth(): number {
  const { width } = useWindowDimensions();
  // screen padding + card padding on both sides + y-axis labels
  return Math.min(width, 600) - spacing.lg * 4 - Y_AXIS_WIDTH - 8;
}

/** Recessive axis / grid styling shared by all charts. */
function useAxisProps() {
  const { colors } = useTheme();
  return {
    yAxisLabelWidth: Y_AXIS_WIDTH,
    yAxisColor: 'transparent',
    xAxisColor: colors.border,
    rulesColor: colors.border,
    rulesType: 'dashed' as const,
    yAxisTextStyle: { color: colors.textMuted, fontSize: 11 },
    xAxisLabelTextStyle: { color: colors.textMuted, fontSize: 11 },
    noOfSections: 4,
  };
}

function ChartCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Card>
      <AppText variant="subheading">{title}</AppText>
      {subtitle ? (
        <AppText variant="caption" muted>
          {subtitle}
        </AppText>
      ) : null}
      <View style={styles.chartBody}>{children}</View>
    </Card>
  );
}

function StatTile({ label, value, unit }: { label: string; value: string; unit: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.tile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppText variant="caption" muted numberOfLines={1}>
        {label}
      </AppText>
      <AppText variant="heading">{value}</AppText>
      <AppText variant="caption" muted>
        {unit}
      </AppText>
    </View>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <AppText muted style={styles.empty}>
      {text}
    </AppText>
  );
}

/**
 * X-axis labelling. gifted-charts clips each label to the point spacing, so
 * when points are dense we hide per-point labels and show the date range in
 * a row under the chart instead.
 */
const AXIS_LABEL_WIDTH = 40;
function axisLabel(text: string, color: string, spacingX: number) {
  if (!text || spacingX < AXIS_LABEL_WIDTH) return undefined;
  const AxisLabel = () => (
    <AppText
      variant="caption"
      color={color}
      numberOfLines={1}
      style={{ width: AXIS_LABEL_WIDTH, fontSize: 11, textAlign: 'center', marginLeft: (spacingX - AXIS_LABEL_WIDTH) / 2 }}
    >
      {text}
    </AppText>
  );
  AxisLabel.displayName = 'AxisLabel';
  return AxisLabel;
}

function DateRangeAxis({ from, to, spacingX }: { from: string; to: string; spacingX: number }) {
  if (spacingX >= AXIS_LABEL_WIDTH) return null;
  return (
    <View style={[styles.rangeAxis, { marginLeft: Y_AXIS_WIDTH }]}>
      <AppText variant="caption" muted>
        {formatShortDate(from)}
      </AppText>
      <AppText variant="caption" muted>
        {formatShortDate(to)}
      </AppText>
    </View>
  );
}

/** Floating value label shown while dragging across a line chart. */
function PointerLabel({ title, lines }: { title: string; lines: string[] }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.pointerLabel, { backgroundColor: colors.text }]}>
      <AppText variant="caption" color={colors.background} style={styles.bold}>
        {title}
      </AppText>
      {lines.map((l) => (
        <AppText key={l} variant="caption" color={colors.background}>
          {l}
        </AppText>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 1. Workouts per week
// ---------------------------------------------------------------------------

function WorkoutsChart({ weeks }: { weeks: ReturnType<typeof workoutsPerWeek> }) {
  const { colors } = useTheme();
  const width = useChartWidth();
  const axis = useAxisProps();
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(...weeks.map((w) => w.count));
  const barWidth = Math.max(14, Math.min(28, width / weeks.length - 14));

  const sel = selected !== null ? weeks[selected] : null;
  return (
    <ChartCard title="Workouts completed per week" subtitle={`Last ${WEEKS} weeks · tap a bar for details`}>
      {max === 0 ? (
        <Empty text="Finish a workout to start your streak." />
      ) : (
        <>
          <BarChart
            {...axis}
            data={weeks.map((w, i) => ({
              value: w.count,
              label: w.label,
              frontColor: selected === null || selected === i ? colors.primary : colors.primarySoft,
              onPress: () => setSelected(selected === i ? null : i),
            }))}
            width={width}
            height={160}
            barWidth={barWidth}
            spacing={(width - barWidth * weeks.length) / (weeks.length + 0.5)}
            initialSpacing={8}
            maxValue={Math.max(4, max)}
            noOfSections={Math.max(4, max) <= 7 ? Math.max(4, max) : 4}
            barBorderTopLeftRadius={4}
            barBorderTopRightRadius={4}
            disableScroll
            isAnimated
          />
          <AppText variant="caption" muted style={styles.caption}>
            {sel
              ? `Week of ${formatShortDate(sel.weekStart)}: ${sel.count} workout${sel.count === 1 ? '' : 's'}`
              : `Best week: ${max} workout${max === 1 ? '' : 's'}`}
          </AppText>
        </>
      )}
    </ChartCard>
  );
}

// ---------------------------------------------------------------------------
// 2. Calories vs goal
// ---------------------------------------------------------------------------

function CaloriesChart({
  totals,
  goals,
  currentGoal,
  today,
}: {
  totals: Record<string, number>;
  goals: GoalChange[];
  currentGoal: number;
  today: string;
}) {
  const { colors } = useTheme();
  const width = useChartWidth();
  const axis = useAxisProps();
  const [days, setDays] = useState<7 | 30>(7);

  const points = useMemo(
    () => caloriesVsGoal(totals, goals, currentGoal, days, today),
    [totals, goals, currentGoal, days, today],
  );
  const summary = summarizeCalories(points);
  const maxValue = niceCeiling(Math.max(...points.map((p) => Math.max(p.total, p.goal)), currentGoal) * 1.05);
  // Label roughly 5 points on the x-axis so labels never collide.
  const labelEvery = Math.max(1, Math.ceil(points.length / 5));
  const spacingX = points.length > 1 ? (width - 24) / (points.length - 1) : width / 2;

  return (
    <ChartCard title="Daily calories vs goal" subtitle="Days with entries · drag across the chart for values">
      <OptionGroup
        layout="chips"
        options={[
          { value: 7, label: 'Last 7 days' },
          { value: 30, label: 'Last 30 days' },
        ]}
        value={days}
        onChange={(d) => setDays(d as 7 | 30)}
      />
      {points.length === 0 ? (
        <Empty text={`No calories logged in the last ${days} days.`} />
      ) : (
        <>
          {/* Legend: identity never relies on colour alone (solid vs dashed). */}
          <View style={styles.legend}>
            <LegendItem color={colors.accent} label="Calories" />
            <LegendItem color={colors.primary} label="Goal" dashed />
          </View>
          <LineChart
            {...axis}
            key={`cal-${days}-${points.length}`}
            data={points.map((p, i) => ({
              value: p.total,
              labelComponent: axisLabel(
                i % labelEvery === 0 || i === points.length - 1 ? formatShortDate(p.date) : '',
                colors.textMuted,
                spacingX,
              ),
            }))}
            data2={points.map((p) => ({ value: p.goal }))}
            width={width}
            height={170}
            maxValue={maxValue}
            noOfSections={tidySections(maxValue)}
            spacing={spacingX}
            initialSpacing={12}
            endSpacing={12}
            color1={colors.accent}
            color2={colors.primary}
            thickness1={2}
            thickness2={2}
            strokeDashArray2={[6, 5]}
            dataPointsColor1={colors.accent}
            dataPointsRadius1={4}
            hideDataPoints2
            disableScroll
            pointerConfig={{
              pointerStripColor: colors.textMuted,
              pointerStripWidth: 1,
              pointerColor: colors.accent,
              radius: 6,
              pointerLabelWidth: 130,
              pointerLabelHeight: 64,
              autoAdjustPointerLabelPosition: true,
              activatePointersOnLongPress: false,
              pointerLabelComponent: (_items: unknown, _sec: unknown, index: number) => {
                const p = points[index];
                return p ? (
                  <PointerLabel
                    title={formatDayLabel(p.date)}
                    lines={[`${p.total.toLocaleString()} kcal`, `Goal ${p.goal.toLocaleString()}`]}
                  />
                ) : null;
              },
            }}
          />
          <DateRangeAxis from={points[0].date} to={points[points.length - 1].date} spacingX={spacingX} />
          <AppText variant="caption" muted style={styles.caption}>
            Avg {summary.average.toLocaleString()} kcal over {summary.loggedDays} logged day
            {summary.loggedDays === 1 ? '' : 's'} · at or under goal on {summary.daysWithinGoal}
          </AppText>
        </>
      )}
    </ChartCard>
  );
}

function LegendItem({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <View style={styles.legendItem}>
      <View style={styles.legendSwatch}>
        {dashed ? (
          <>
            <View style={[styles.dash, { backgroundColor: color }]} />
            <View style={[styles.dash, { backgroundColor: color }]} />
          </>
        ) : (
          <View style={[styles.solid, { backgroundColor: color }]} />
        )}
      </View>
      <AppText variant="caption">{label}</AppText>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 3. Strength progress
// ---------------------------------------------------------------------------

function StrengthChart({ exerciseIds, unit }: { exerciseIds: string[]; unit: 'kg' | 'lbs' }) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const width = useChartWidth();
  const axis = useAxisProps();
  const [chosen, setChosen] = useState<string | null>(null);
  const [series, setSeries] = useState<StrengthPoint[]>([]);
  const exerciseId = chosen && exerciseIds.includes(chosen) ? chosen : exerciseIds[0];

  useFocusEffect(
    useCallback(() => {
      if (!exerciseId) return;
      getMaxWeightHistory(db, exerciseId).then((h) => setSeries(strengthSeries(h, unit)));
    }, [db, exerciseId, unit]),
  );

  const values = series.map((s) => s.value);
  const best = values.length ? Math.max(...values) : 0;
  const change = values.length > 1 ? values[values.length - 1] - values[0] : 0;
  const labelEvery = Math.max(1, Math.ceil(series.length / 5));
  const spacingX = series.length > 1 ? (width - 24) / (series.length - 1) : width / 2;

  return (
    <ChartCard title="Strength progress" subtitle={`Heaviest set per workout (${unit})`}>
      {exerciseIds.length === 0 ? (
        <Empty text="Log a weighted exercise to track your strength over time." />
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <OptionGroup
              layout="chips"
              wrap={false}
              options={exerciseIds.map((id) => ({ value: id, label: getExercise(id).name }))}
              value={exerciseId}
              onChange={setChosen}
            />
          </ScrollView>
          {series.length === 0 ? null : (
            <>
              <LineChart
                {...axis}
                key={`str-${exerciseId}-${series.length}`}
                data={series.map((s, i) => ({
                  value: s.value,
                  labelComponent: axisLabel(
                    i % labelEvery === 0 || i === series.length - 1 ? formatShortDate(s.date) : '',
                    colors.textMuted,
                    spacingX,
                  ),
                }))}
                width={width}
                height={170}
                maxValue={niceCeiling(best * 1.1)}
                noOfSections={tidySections(niceCeiling(best * 1.1))}
                spacing={spacingX}
                initialSpacing={12}
                endSpacing={12}
                color={colors.primary}
                thickness={2}
                dataPointsColor={colors.primary}
                dataPointsRadius={4}
                disableScroll
                pointerConfig={{
                  pointerStripColor: colors.textMuted,
                  pointerStripWidth: 1,
                  pointerColor: colors.primary,
                  radius: 6,
                  pointerLabelWidth: 110,
                  pointerLabelHeight: 48,
                  autoAdjustPointerLabelPosition: true,
                  activatePointersOnLongPress: false,
                  pointerLabelComponent: (_items: unknown, _sec: unknown, index: number) => {
                    const p = series[index];
                    return p ? <PointerLabel title={formatDayLabel(p.date)} lines={[`${p.value} ${unit}`]} /> : null;
                  },
                }}
              />
              <DateRangeAxis from={series[0].date} to={series[series.length - 1].date} spacingX={spacingX} />
              <AppText variant="caption" muted style={styles.caption}>
                Best {best} {unit}
                {series.length > 1
                  ? ` · ${change >= 0 ? '+' : '−'}${Math.abs(change)} ${unit} since first logged`
                  : ' · log more workouts to see a trend'}
              </AppText>
            </>
          )}
        </>
      )}
    </ChartCard>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: 2,
  },
  chartBody: { gap: spacing.md, marginTop: spacing.xs, overflow: 'hidden' },
  empty: { textAlign: 'center', paddingVertical: spacing.xl },
  caption: { textAlign: 'center' },
  legend: { flexDirection: 'row', gap: spacing.lg },
  rangeAxis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendSwatch: { flexDirection: 'row', gap: 3, width: 22 },
  solid: { width: 22, height: 3, borderRadius: 2 },
  dash: { width: 9, height: 3, borderRadius: 2 },
  pointerLabel: { padding: spacing.sm, borderRadius: radius.sm, gap: 2 },
  bold: { fontWeight: '700' },
});
