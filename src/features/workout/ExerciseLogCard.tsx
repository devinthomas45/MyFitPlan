/**
 * Logging card for one exercise: target, last time's performance, and one
 * row per set with weight / reps inputs and a large ✓ button.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { NumberInput } from '@/components/NumberInput';
import { AppText } from '@/components/Text';
import { getExercise } from '@/data/exercises';
import type { PreviousPerformance } from '@/db';
import { summarizeSets, tracksWeight } from '@/logic/workoutSession';
import { displayToKg, kgToDisplay } from '@/logic/units';
import { radius, spacing, TAP_TARGET } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { LoggedSet, WeightUnit, WorkoutDraft } from '@/types/models';

interface Props {
  exercise: WorkoutDraft['exercises'][number];
  previous?: PreviousPerformance;
  unit: WeightUnit;
  onToggleSet: (setIndex: number) => void;
  onSetReps: (setIndex: number, reps: number) => void;
  onSetWeight: (setIndex: number, weightKg: number) => void;
  onAddSet: () => void;
  onRemoveSet: () => void;
}

export function ExerciseLogCard({
  exercise: ex,
  previous,
  unit,
  onToggleSet,
  onSetReps,
  onSetWeight,
  onAddSet,
  onRemoveSet,
}: Props) {
  const { colors } = useTheme();
  const [showInfo, setShowInfo] = useState(false);
  const info = getExercise(ex.exerciseId);
  const timed = info.measure === 'time';
  const withWeight = tracksWeight(ex.exerciseId, ex);
  const allDone = ex.sets.every((s) => s.completed);

  return (
    <Card style={allDone ? { borderColor: colors.success, borderWidth: 2 } : undefined}>
      <Pressable
        onPress={() => setShowInfo((v) => !v)}
        style={styles.header}
        accessibilityRole="button"
        accessibilityLabel={`${info.name}, show instructions`}
      >
        <View style={styles.flex}>
          <AppText variant="heading">{info.name}</AppText>
          <AppText variant="caption" muted>
            Target {ex.sets.length} × {ex.targetReps}
            {timed ? 's' : ''} · rest {ex.restSec}s
          </AppText>
        </View>
        {allDone ? (
          <Ionicons name="checkmark-circle" size={28} color={colors.success} />
        ) : (
          <Ionicons name="information-circle-outline" size={24} color={colors.textMuted} />
        )}
      </Pressable>

      {showInfo ? <AppText muted>{info.instructions}</AppText> : null}

      <View style={[styles.previous, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name="time-outline" size={16} color={colors.textMuted} />
        <AppText variant="caption" muted style={styles.flex}>
          {previous
            ? `Last time: ${summarizeSets(ex.exerciseId, previous.sets, unit)}`
            : 'First time logging this exercise'}
        </AppText>
      </View>

      {/* Column headings */}
      <View style={styles.row}>
        <AppText variant="caption" muted style={styles.setCol}>
          SET
        </AppText>
        {withWeight ? (
          <AppText variant="caption" muted style={styles.inputCol}>
            {unit.toUpperCase()}
          </AppText>
        ) : null}
        <AppText variant="caption" muted style={styles.inputCol}>
          {timed ? 'SECONDS' : 'REPS'}
        </AppText>
        <View style={styles.checkCol} />
      </View>

      {ex.sets.map((set, i) => (
        <SetRow
          key={i}
          set={set}
          index={i}
          withWeight={withWeight}
          unit={unit}
          onToggle={() => onToggleSet(i)}
          onReps={(r) => onSetReps(i, Math.round(r))}
          onWeight={(w) => onSetWeight(i, displayToKg(w, unit))}
          exerciseName={info.name}
        />
      ))}

      <View style={styles.setButtons}>
        <Button title="Add set" icon="add" small variant="ghost" onPress={onAddSet} />
        {ex.sets.length > 1 ? (
          <Button title="Remove set" icon="remove" small variant="ghost" onPress={onRemoveSet} />
        ) : null}
      </View>
    </Card>
  );
}

function SetRow({
  set,
  index,
  withWeight,
  unit,
  onToggle,
  onReps,
  onWeight,
  exerciseName,
}: {
  set: LoggedSet;
  index: number;
  withWeight: boolean;
  unit: WeightUnit;
  onToggle: () => void;
  onReps: (reps: number) => void;
  onWeight: (weight: number) => void;
  exerciseName: string;
}) {
  const { colors } = useTheme();
  const label = `${exerciseName} set ${index + 1}`;
  return (
    <View style={[styles.row, set.completed && { opacity: 0.85 }]}>
      <AppText variant="subheading" style={styles.setCol}>
        {index + 1}
      </AppText>
      {withWeight ? (
        <View style={styles.inputCol}>
          <NumberInput
            value={kgToDisplay(set.weightKg, unit)}
            onChange={onWeight}
            decimal
            accessibilityLabel={`${label} weight`}
          />
        </View>
      ) : null}
      <View style={styles.inputCol}>
        <NumberInput value={set.reps} onChange={onReps} accessibilityLabel={`${label} reps`} />
      </View>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.completed }}
        aria-checked={set.completed}
        accessibilityLabel={`${label} done`}
        style={({ pressed }) => [
          styles.check,
          {
            backgroundColor: set.completed ? colors.success : colors.surfaceAlt,
            borderColor: set.completed ? colors.success : colors.border,
          },
          pressed && { transform: [{ scale: 0.94 }] },
        ]}
      >
        <Ionicons name="checkmark" size={30} color={set.completed ? '#FFFFFF' : colors.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  previous: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  setCol: { width: 32, textAlign: 'center' },
  inputCol: { flex: 1, textAlign: 'center' },
  checkCol: { width: TAP_TARGET + 4 },
  check: {
    width: TAP_TARGET + 4,
    height: TAP_TARGET + 4,
    borderRadius: radius.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setButtons: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
});
