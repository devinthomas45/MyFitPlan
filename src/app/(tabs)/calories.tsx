/**
 * Calories tab: daily total vs goal (progress ring), quick-add with optional
 * label, editable entry list, and a day-by-day history. Use the arrows (or
 * tap a history row) to view / edit any past day.
 */
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button, IconButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { confirm } from '@/components/confirm';
import { OptionGroup } from '@/components/OptionGroup';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { TextField } from '@/components/TextField';
import {
  addCalorieEntry,
  deleteCalorieEntry,
  getDailyTotals,
  listEntriesForDate,
  listGoalHistory,
  updateCalorieEntry,
  type GoalChange,
} from '@/db';
import { CalorieRing } from '@/features/calories/CalorieRing';
import { EntryRow } from '@/features/calories/EntryRow';
import { goalForDate } from '@/logic/calories';
import { addDays, dateRange, formatDayLabel, todayKey } from '@/logic/dates';
import { parseNumber } from '@/logic/units';
import { useAppData } from '@/state/AppDataProvider';
import { radius, spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { CalorieEntry } from '@/types/models';

const HISTORY_DAYS = 14;
const LABEL_PRESETS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export default function CaloriesScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { calorieGoal } = useAppData();
  const today = todayKey();

  const [date, setDate] = useState(today);
  const [entries, setEntries] = useState<CalorieEntry[]>([]);
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [goals, setGoals] = useState<GoalChange[]>([]);
  const [amount, setAmount] = useState('');
  const [label, setLabel] = useState('');

  const refresh = useCallback(async () => {
    const [e, t, g] = await Promise.all([
      listEntriesForDate(db, date),
      getDailyTotals(db, addDays(today, -(HISTORY_DAYS - 1)), today),
      listGoalHistory(db),
    ]);
    setEntries(e);
    setTotals(t);
    setGoals(g);
  }, [db, date, today]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  // Today uses the live goal; past days use the goal that applied then.
  const goalOn = (d: string) => (d === today ? calorieGoal : goalForDate(goals, d, calorieGoal));
  const total = entries.reduce((sum, e) => sum + e.calories, 0);
  const parsed = parseNumber(amount);
  const canAdd = parsed !== null && parsed > 0 && parsed < 20000;

  const add = async () => {
    if (!canAdd) return;
    // Clear the form before the async write so anything typed meanwhile is kept.
    const [kcal, lbl] = [parsed!, label];
    setAmount('');
    setLabel('');
    await addCalorieEntry(db, date, kcal, lbl);
    refresh();
  };

  const remove = async (entry: CalorieEntry) => {
    const ok = await confirm('Delete entry?', `${entry.label ?? 'Entry'} – ${entry.calories} kcal`, 'Delete', true);
    if (!ok) return;
    await deleteCalorieEntry(db, entry.id);
    refresh();
  };

  return (
    <Screen>
      {/* Day selector */}
      <View style={styles.dayNav}>
        <IconButton icon="chevron-back" label="Previous day" onPress={() => setDate(addDays(date, -1))} />
        <AppText variant="heading" style={styles.dayLabel}>
          {formatDayLabel(date)}
        </AppText>
        <IconButton
          icon="chevron-forward"
          label="Next day"
          onPress={() => setDate(addDays(date, 1))}
          disabled={date >= today}
        />
      </View>

      <View style={styles.ring}>
        <CalorieRing total={total} goal={goalOn(date)} />
      </View>

      {/* Quick add */}
      <Card>
        <AppText variant="subheading">Quick add</AppText>
        <View style={styles.row}>
          <TextField
            containerStyle={styles.flex2}
            placeholder="Label (optional)"
            value={label}
            onChangeText={setLabel}
            returnKeyType="next"
          />
          <TextField
            containerStyle={styles.flex1}
            placeholder="kcal"
            value={amount}
            onChangeText={setAmount}
            keyboardType="number-pad"
            returnKeyType="done"
            onSubmitEditing={add}
          />
        </View>
        <OptionGroup
          layout="chips"
          options={LABEL_PRESETS.map((l) => ({ value: l, label: l }))}
          value={label}
          onChange={setLabel}
        />
        <Button title="Add" icon="add" onPress={add} disabled={!canAdd} />
      </Card>

      {/* Entries */}
      <View style={styles.section}>
        <AppText variant="subheading">Entries</AppText>
        {entries.length === 0 ? <AppText muted>Nothing logged for this day yet.</AppText> : null}
        {entries.map((e) => (
          <EntryRow
            key={e.id}
            entry={e}
            onSave={async (cal, lbl) => {
              await updateCalorieEntry(db, e.id, cal, lbl);
              refresh();
            }}
            onDelete={() => remove(e)}
          />
        ))}
      </View>

      {/* History */}
      <View style={styles.section}>
        <AppText variant="subheading">Last {HISTORY_DAYS} days</AppText>
        <Card>
          {dateRange(addDays(today, -(HISTORY_DAYS - 1)), today)
            .reverse()
            .map((d) => {
              const t = totals[d] ?? 0;
              const g = goalOn(d);
              const over = t > g;
              return (
                <View key={d} style={styles.historyRow}>
                  <Button
                    title={formatDayLabel(d)}
                    small
                    variant={d === date ? 'secondary' : 'ghost'}
                    onPress={() => setDate(d)}
                    style={styles.historyDay}
                  />
                  <View style={[styles.bar, { backgroundColor: colors.surfaceAlt }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${Math.min(100, g ? (t / g) * 100 : 0)}%`,
                          backgroundColor: over ? colors.danger : colors.accent,
                        },
                      ]}
                    />
                  </View>
                  <AppText variant="caption" muted={!t} style={styles.historyTotal}>
                    {t ? t.toLocaleString() : '—'}
                  </AppText>
                </View>
              );
            })}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dayNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayLabel: { flex: 1, textAlign: 'center' },
  ring: { alignItems: 'center' },
  row: { flexDirection: 'row', gap: spacing.md },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  section: { gap: spacing.sm },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  historyDay: { width: 124, paddingHorizontal: spacing.sm },
  bar: { flex: 1, height: 10, borderRadius: radius.pill, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radius.pill },
  historyTotal: { width: 52, textAlign: 'right' },
});
