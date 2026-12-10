/**
 * Day editor: rename, move to another weekday, and edit the exercise list.
 * Every change is saved immediately.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/Button';
import { confirm } from '@/components/confirm';
import { EmptyState } from '@/components/EmptyState';
import { OptionGroup } from '@/components/OptionGroup';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { getExercise } from '@/data/exercises';
import { SlotRow } from '@/features/plan/SlotRow';
import { WEEK_ORDER, WEEKDAY_SHORT } from '@/logic/dates';
import {
  dayForWeekday,
  findDay,
  moveDay,
  moveExercise,
  removeExercise,
  renameDay,
  updateSlot,
} from '@/logic/planEditing';
import { estimateDayMinutes } from '@/logic/planGenerator';
import { useAppData } from '@/state/AppDataProvider';
import { spacing } from '@/theme/colors';
import type { Weekday } from '@/types/models';

export default function DayEditorScreen() {
  const { dayId } = useLocalSearchParams<{ dayId: string }>();
  const { plan, savePlan } = useAppData();
  const day = findDay(plan, dayId);

  if (!plan || !day) {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title="Day not found" message="It may have been removed when the plan was regenerated." />
      </Screen>
    );
  }

  const onMoveDay = async (weekday: Weekday) => {
    const other = dayForWeekday(plan, weekday);
    if (other && other.id !== day.id) {
      const ok = await confirm(
        'Swap days?',
        `${WEEKDAY_SHORT[weekday]} already has "${other.name}". The two days will swap.`,
        'Swap',
      );
      if (!ok) return;
    }
    await savePlan(moveDay(plan, day.id, weekday));
  };

  const onRemove = async (slotId: string, exerciseId: string) => {
    const ok = await confirm('Remove exercise?', `Remove ${getExercise(exerciseId).name} from ${day.name}?`, 'Remove', true);
    if (ok) await savePlan(removeExercise(plan, day.id, slotId));
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: day.name }} />

      {/* Keyed by the saved name so the field resets if the name changes elsewhere. */}
      <DayNameField key={day.name} initial={day.name} onCommit={(name) => savePlan(renameDay(plan, day.id, name))} />

      <View style={styles.section}>
        <AppText variant="subheading">Training day</AppText>
        <OptionGroup
          layout="chips"
          options={WEEK_ORDER.map((d) => ({ value: d, label: WEEKDAY_SHORT[d] }))}
          value={day.weekday}
          onChange={(d) => onMoveDay(d as Weekday)}
        />
      </View>

      <View style={styles.section}>
        <AppText variant="subheading">
          Exercises · ~{estimateDayMinutes(day)} min
        </AppText>
        {day.exercises.length === 0 ? (
          <AppText muted>No exercises yet – add one below.</AppText>
        ) : null}
        {day.exercises.map((slot, i) => (
          <SlotRow
            key={slot.id}
            slot={slot}
            index={i}
            isFirst={i === 0}
            isLast={i === day.exercises.length - 1}
            onMove={(dir) => savePlan(moveExercise(plan, day.id, slot.id, dir))}
            onSwap={() => router.push({ pathname: '/exercise-picker', params: { dayId: day.id, slotId: slot.id } })}
            onRemove={() => onRemove(slot.id, slot.exerciseId)}
            onChange={(patch) => savePlan(updateSlot(plan, day.id, slot.id, patch))}
          />
        ))}
      </View>

      <Button
        title="Add exercise"
        icon="add-circle-outline"
        variant="secondary"
        onPress={() => router.push({ pathname: '/exercise-picker', params: { dayId: day.id } })}
      />
      <AppText variant="caption" muted style={styles.center}>
        Changes are saved automatically.
      </AppText>
    </Screen>
  );
}

/** Rename field: local text while typing, committed on blur / done. */
function DayNameField({ initial, onCommit }: { initial: string; onCommit: (name: string) => void }) {
  const [name, setName] = useState(initial);
  const commit = () => {
    if (name.trim() && name.trim() !== initial) onCommit(name);
  };
  return (
    <TextField
      label="Day name"
      value={name}
      onChangeText={setName}
      onEndEditing={commit}
      onBlur={commit}
      returnKeyType="done"
    />
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  center: { textAlign: 'center' },
});
