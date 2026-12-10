/**
 * Active workout session for a plan day.
 *
 * - The in-progress workout is a `WorkoutDraft` persisted to the kv store
 *   (debounced), so it survives the app being closed and can be resumed.
 * - Checking off a set starts the rest timer for that exercise.
 * - "Finish" asks for an optional note, saves the session and opens it in
 *   history.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { confirm } from '@/components/confirm';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { AppText } from '@/components/Text';
import { TextField } from '@/components/TextField';
import {
  deleteDoc,
  getDoc,
  getPreviousPerformance,
  saveWorkout,
  setDoc,
  type PreviousPerformance,
} from '@/db';
import { ExerciseLogCard } from '@/features/workout/ExerciseLogCard';
import { tapFeedback } from '@/features/workout/feedback';
import { RestTimerPanel } from '@/features/workout/RestTimerPanel';
import { useRestTimer } from '@/features/workout/useRestTimer';
import { useNow } from '@/hooks/useNow';
import { formatClock } from '@/logic/dates';
import { findDay } from '@/logic/planEditing';
import {
  addSet,
  createDraft,
  draftToSession,
  progress,
  removeLastSet,
  setWeightAndPropagate,
  updateSet,
} from '@/logic/workoutSession';
import { useAppData } from '@/state/AppDataProvider';
import { radius, spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutDraft } from '@/types/models';

const DRAFT_SAVE_DELAY_MS = 400;

export default function WorkoutScreen() {
  const { dayId } = useLocalSearchParams<{ dayId: string }>();
  const db = useSQLiteContext();
  const { plan, settings } = useAppData();
  const timer = useRestTimer();

  const [draft, setDraft] = useState<WorkoutDraft | null>(null);
  const [previous, setPrevious] = useState<Record<string, PreviousPerformance>>({});
  const [missing, setMissing] = useState(false);
  /** Time "Finish" was tapped (ms), or null while still training. */
  const [finishingAt, setFinishingAt] = useState<number | null>(null);
  const finishing = finishingAt !== null;
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const savedRef = useRef(false); // set once the workout is saved or discarded

  // ---- Load or create the draft -------------------------------------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const existing = await getDoc(db, 'workoutDraft');
      const day = findDay(plan, dayId);

      let next: WorkoutDraft | null = null;
      let prev: Record<string, PreviousPerformance> = {};
      if (existing?.planDayId === dayId) {
        next = existing; // resume
        prev = await getPreviousPerformance(db, next.exercises.map((e) => e.exerciseId));
      } else if (day) {
        if (existing) {
          const discard = await confirm(
            'Unfinished workout',
            `You have an unfinished "${existing.name}" workout. Discard it and start "${day.name}"?`,
            'Discard & start',
            true,
          );
          if (!discard) {
            router.replace(`/workout/${existing.planDayId}`);
            return;
          }
        }
        prev = await getPreviousPerformance(db, day.exercises.map((e) => e.exerciseId));
        next = createDraft(day, prev);
        await setDoc(db, 'workoutDraft', next);
      }
      if (cancelled) return;
      if (!next) {
        setMissing(true);
        return;
      }
      setDraft(next);
      setPrevious(prev);
    })();
    return () => {
      cancelled = true;
    };
    // Only on mount / when the day changes – not when the plan is edited.
  }, [db, dayId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Persist the draft (debounced) ---------------------------------------
  useEffect(() => {
    if (!draft || savedRef.current) return;
    const id = setTimeout(() => {
      if (!savedRef.current) setDoc(db, 'workoutDraft', draft);
    }, DRAFT_SAVE_DELAY_MS);
    return () => clearTimeout(id);
  }, [db, draft]);

  const edit = useCallback((fn: (d: WorkoutDraft) => WorkoutDraft) => {
    setDraft((d) => (d ? fn(d) : d));
  }, []);

  const toggleSet = (exIndex: number, setIndex: number) => {
    if (!draft) return;
    const ex = draft.exercises[exIndex];
    const completed = !ex.sets[setIndex].completed;
    tapFeedback();
    edit((d) => updateSet(d, exIndex, setIndex, { completed }));
    if (completed) timer.start(ex.restSec);
    else timer.stop();
  };

  // ---- Finish / discard ------------------------------------------------------
  const discard = async () => {
    const ok = await confirm('Discard workout?', 'Nothing from this session will be saved.', 'Discard', true);
    if (!ok) return;
    savedRef.current = true;
    await deleteDoc(db, 'workoutDraft');
    router.back();
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    savedRef.current = true;
    const id = await saveWorkout(db, draftToSession(draft, note));
    await deleteDoc(db, 'workoutDraft');
    router.replace({ pathname: '/history/[id]', params: { id: String(id), justFinished: '1' } });
  };

  const startFinishing = async () => {
    if (!draft) return;
    if (progress(draft).done === 0) {
      const ok = await confirm(
        'No sets completed',
        'Tick off at least one set to save this workout. Discard it instead?',
        'Discard',
        true,
      );
      if (ok) {
        savedRef.current = true;
        await deleteDoc(db, 'workoutDraft');
        router.back();
      }
      return;
    }
    timer.stop();
    setFinishingAt(Date.now());
  };

  // ---- Render ---------------------------------------------------------------
  if (missing) {
    return (
      <Screen>
        <EmptyState icon="alert-circle-outline" title="Workout not found" message="This day is no longer in your plan." />
      </Screen>
    );
  }
  if (!draft) return <Screen>{null}</Screen>;

  const { done, total } = progress(draft);

  return (
    <Screen
      footer={
        finishing ? (
          <View style={styles.footerRow}>
            <Button title="Keep going" variant="ghost" onPress={() => setFinishingAt(null)} style={styles.flex1} />
            <Button title="Save workout" icon="checkmark-done" variant="success" onPress={save} loading={saving} style={styles.flex2} />
          </View>
        ) : (
          <>
            <RestTimerPanel timer={timer} />
            <Button title="Finish workout" icon="flag" onPress={startFinishing} />
          </>
        )
      }
    >
      <Stack.Screen
        options={{
          title: draft.name,
          headerRight: () => <Button title="Discard" small variant="ghost" onPress={discard} />,
        }}
      />

      <ElapsedCard startedAt={draft.startedAt} done={done} total={total} />

      {finishing ? (
        <Card>
          <AppText variant="heading">Nice work! 💪</AppText>
          <AppText muted>
            {done} of {total} sets completed in {formatClock(((finishingAt ?? 0) - Date.parse(draft.startedAt)) / 1000)}.
          </AppText>
          <TextField
            label="Note (optional)"
            placeholder="How did it feel? Any PRs?"
            value={note}
            onChangeText={setNote}
            multiline
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />
        </Card>
      ) : (
        draft.exercises.map((ex, i) => (
          <ExerciseLogCard
            key={`${ex.exerciseId}-${i}`}
            exercise={ex}
            previous={previous[ex.exerciseId]}
            unit={settings.weightUnit}
            onToggleSet={(s) => toggleSet(i, s)}
            onSetReps={(s, reps) => edit((d) => updateSet(d, i, s, { reps }))}
            onSetWeight={(s, kg) => edit((d) => setWeightAndPropagate(d, i, s, kg))}
            onAddSet={() => edit((d) => addSet(d, i))}
            onRemoveSet={() => edit((d) => removeLastSet(d, i))}
          />
        ))
      )}
    </Screen>
  );
}

/** Elapsed time + set progress bar at the top of the session. */
function ElapsedCard({ startedAt, done, total }: { startedAt: string; done: number; total: number }) {
  const { colors } = useTheme();
  const now = useNow(1000);
  const elapsed = (now - Date.parse(startedAt)) / 1000;
  return (
    <Card>
      <View style={styles.elapsedRow}>
        <View>
          <AppText variant="caption" muted>
            ELAPSED
          </AppText>
          <AppText variant="stat">{formatClock(elapsed)}</AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="caption" muted>
            SETS
          </AppText>
          <AppText variant="stat">
            {done}/{total}
          </AppText>
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceAlt }]}>
        <View
          style={[styles.fill, { backgroundColor: colors.success, width: `${total ? (done / total) * 100 : 0}%` }]}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  footerRow: { flexDirection: 'row', gap: spacing.md },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  elapsedRow: { flexDirection: 'row', justifyContent: 'space-between' },
  right: { alignItems: 'flex-end' },
  track: { height: 10, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%' },
});
