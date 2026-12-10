/** Details of one past workout: every exercise and set, plus the note. */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { confirm } from '@/components/confirm';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { getExercise } from '@/data/exercises';
import { deleteWorkout, getWorkout } from '@/db';
import { formatDateTime, formatDuration } from '@/logic/dates';
import { kgToDisplay } from '@/logic/units';
import { useAppData } from '@/state/AppDataProvider';
import { spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutSession } from '@/types/models';

export default function WorkoutDetailScreen() {
  const { id, justFinished } = useLocalSearchParams<{ id: string; justFinished?: string }>();
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { settings } = useAppData();
  const [session, setSession] = useState<WorkoutSession | null | undefined>(undefined);

  useEffect(() => {
    getWorkout(db, Number(id)).then(setSession);
  }, [db, id]);

  if (session === undefined) return <Screen>{null}</Screen>;
  if (session === null) {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title="Workout not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const remove = async () => {
    const ok = await confirm('Delete workout?', 'This permanently removes it from your history and charts.', 'Delete', true);
    if (!ok) return;
    await deleteWorkout(db, session.id);
    router.back();
  };

  const unit = settings.weightUnit;
  return (
    <Screen>
      <Stack.Screen options={{ title: session.name }} />

      {justFinished ? (
        <Card style={{ backgroundColor: colors.successSoft, borderColor: colors.success }}>
          <View style={styles.row}>
            <Ionicons name="trophy" size={28} color={colors.success} />
            <AppText variant="subheading" color={colors.success} style={styles.flex}>
              Workout saved. Great job!
            </AppText>
          </View>
        </Card>
      ) : null}

      <View style={styles.meta}>
        <AppText muted>{formatDateTime(session.startedAt)}</AppText>
        <AppText muted>Duration: {formatDuration(session.durationSec)}</AppText>
      </View>

      {session.note ? (
        <Card>
          <AppText variant="caption" muted>
            NOTE
          </AppText>
          <AppText>{session.note}</AppText>
        </Card>
      ) : null}

      {session.exercises.map((ex, i) => {
        const info = getExercise(ex.exerciseId);
        const timed = info.measure === 'time';
        const showWeight = ex.sets.some((s) => s.weightKg > 0);
        return (
          <Card key={`${ex.exerciseId}-${i}`}>
            <AppText variant="subheading">{info.name}</AppText>
            {ex.sets.map((s) => (
              <View key={s.setNumber} style={[styles.setRow, !s.completed && { opacity: 0.45 }]}>
                <AppText muted style={styles.setNum}>
                  Set {s.setNumber}
                </AppText>
                <AppText style={styles.flex}>
                  {showWeight ? `${kgToDisplay(s.weightKg, unit)} ${unit} × ` : ''}
                  {s.reps}
                  {timed ? 's' : ' reps'}
                </AppText>
                <Ionicons
                  name={s.completed ? 'checkmark-circle' : 'remove-circle-outline'}
                  size={20}
                  color={s.completed ? colors.success : colors.textMuted}
                  accessibilityLabel={s.completed ? 'completed' : 'skipped'}
                />
              </View>
            ))}
          </Card>
        );
      })}

      {justFinished ? (
        <Button title="Back to Home" icon="home" onPress={() => router.dismissTo('/')} />
      ) : null}
      <Button title="Delete workout" icon="trash-outline" variant="danger" onPress={remove} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  meta: { gap: 2 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 32 },
  setNum: { width: 56 },
});
