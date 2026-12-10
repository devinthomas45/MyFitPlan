/**
 * One exercise in the day editor: shows the prescription and offers
 * reorder / swap / edit / remove controls, plus expandable instructions.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IconButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Stepper } from '@/components/Stepper';
import { AppText } from '@/components/Text';
import { getExercise } from '@/data/exercises';
import { formatClock } from '@/logic/dates';
import { formatPrescription } from '@/logic/planEditing';
import { spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { PlanExercise } from '@/types/models';

export const MUSCLE_LABEL: Record<string, string> = {
  full_body: 'Full body',
};
export const prettyMuscle = (m: string) =>
  MUSCLE_LABEL[m] ?? m.charAt(0).toUpperCase() + m.slice(1);
export const EQUIPMENT_LABEL = { bodyweight: 'Bodyweight', dumbbells: 'Dumbbells', gym: 'Gym' } as const;

interface Props {
  slot: PlanExercise;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: -1 | 1) => void;
  onSwap: () => void;
  onRemove: () => void;
  onChange: (patch: Partial<Pick<PlanExercise, 'sets' | 'reps' | 'restSec'>>) => void;
}

export function SlotRow({ slot, index, isFirst, isLast, onMove, onSwap, onRemove, onChange }: Props) {
  const { colors } = useTheme();
  const [editing, setEditing] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const exercise = getExercise(slot.exerciseId);
  const timed = exercise.measure === 'time';

  return (
    <Card>
      <Pressable
        onPress={() => setShowInfo((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel={`${exercise.name}, show instructions`}
        style={styles.header}
      >
        <View style={[styles.index, { backgroundColor: colors.primarySoft }]}>
          <AppText variant="subheading" color={colors.primary}>
            {index + 1}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="subheading">{exercise.name}</AppText>
          <AppText variant="caption" muted>
            {prettyMuscle(exercise.muscleGroup)} · {EQUIPMENT_LABEL[exercise.equipment]} ·{' '}
            {formatPrescription(slot)} · {formatClock(slot.restSec)} rest
          </AppText>
        </View>
        <Ionicons name={showInfo ? 'chevron-up' : 'information-circle-outline'} size={22} color={colors.textMuted} />
      </Pressable>

      {showInfo ? <AppText muted>{exercise.instructions}</AppText> : null}

      {editing ? (
        <View style={[styles.editor, { backgroundColor: colors.surfaceAlt }]}>
          <Stepper label="Sets" value={slot.sets} min={1} max={10} onChange={(sets) => onChange({ sets })} />
          <Stepper
            label={timed ? 'Seconds' : 'Reps'}
            value={slot.reps}
            min={1}
            max={timed ? 600 : 100}
            step={timed ? 5 : 1}
            onChange={(reps) => onChange({ reps })}
          />
          <Stepper
            label="Rest"
            value={slot.restSec}
            min={0}
            max={600}
            step={15}
            format={formatClock}
            onChange={(restSec) => onChange({ restSec })}
          />
        </View>
      ) : null}

      <View style={styles.actions}>
        <IconButton icon="arrow-up" label="Move up" onPress={() => onMove(-1)} disabled={isFirst} />
        <IconButton icon="arrow-down" label="Move down" onPress={() => onMove(1)} disabled={isLast} />
        <IconButton
          icon={editing ? 'checkmark' : 'create-outline'}
          label={editing ? 'Done editing sets and reps' : 'Edit sets and reps'}
          onPress={() => setEditing((v) => !v)}
          color={editing ? colors.success : undefined}
        />
        <IconButton icon="swap-horizontal" label="Swap exercise" onPress={onSwap} />
        <View style={styles.flex} />
        <IconButton icon="trash-outline" label="Remove exercise" onPress={onRemove} color={colors.danger} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  index: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  editor: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
});
