/**
 * Exercise picker, used to add an exercise to a day (`dayId`) or to swap the
 * exercise in a slot (`dayId` + `slotId`). Swaps list suggested alternatives
 * (same movement pattern / muscle) first.
 */
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { OptionGroup } from '@/components/OptionGroup';
import { AppText } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { getExercise } from '@/data/exercises';
import { EQUIPMENT_LABEL, prettyMuscle } from '@/features/plan/SlotRow';
import { addExercise, findDay, searchExercises, swapExercise, swapSuggestions } from '@/logic/planEditing';
import { useAppData } from '@/state/AppDataProvider';
import { radius, spacing, TAP_TARGET } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { Exercise, MuscleGroup } from '@/types/models';

const MUSCLES: (MuscleGroup | 'all')[] = [
  'all', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings',
  'glutes', 'calves', 'core', 'full_body', 'cardio',
];

export default function ExercisePickerScreen() {
  const { colors } = useTheme();
  const { dayId, slotId } = useLocalSearchParams<{ dayId: string; slotId?: string }>();
  const { plan, profile, savePlan } = useAppData();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all');
  const [allEquipment, setAllEquipment] = useState(false);

  const day = findDay(plan, dayId);
  const slot = day?.exercises.find((s) => s.id === slotId);
  const isSwap = !!slot;

  const suggestedIds = useMemo(
    () =>
      new Set(
        slot && profile
          ? swapSuggestions(slot.exerciseId, allEquipment ? 'full_gym' : profile.equipment).map((e) => e.id)
          : [],
      ),
    [slot, profile, allEquipment],
  );

  const results = useMemo(() => {
    if (!profile) return [];
    const filtered = searchExercises(query, muscle, allEquipment ? 'any' : profile.equipment);
    if (!slot || query || muscle !== 'all') return filtered;
    // Default swap view: suggested alternatives first, then everything else.
    const suggested = swapSuggestions(slot.exerciseId, allEquipment ? 'full_gym' : profile.equipment);
    const ids = new Set(suggested.map((e) => e.id));
    return [...suggested, ...filtered.filter((e) => !ids.has(e.id) && e.id !== slot.exerciseId)];
  }, [query, muscle, allEquipment, profile, slot]);

  if (!plan || !profile || !day) return null;

  const choose = async (exercise: Exercise) => {
    const next = slot
      ? swapExercise(plan, day.id, slot.id, exercise.id, profile)
      : addExercise(plan, day.id, exercise.id, profile);
    await savePlan(next);
    router.back();
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{ title: isSwap ? `Swap ${getExercise(slot.exerciseId).name}` : `Add to ${day.name}` }}
      />
      <View style={styles.filters}>
        <TextField placeholder="Search exercises" value={query} onChangeText={setQuery} autoCorrect={false} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <OptionGroup
            layout="chips"
            wrap={false}
            options={MUSCLES.map((m) => ({ value: m, label: m === 'all' ? 'All' : prettyMuscle(m) }))}
            value={muscle}
            onChange={setMuscle}
          />
        </ScrollView>
        <View style={styles.switchRow}>
          <AppText muted style={styles.flex}>
            Show exercises for all equipment
          </AppText>
          <Switch value={allEquipment} onValueChange={setAllEquipment} />
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<AppText muted style={styles.center}>No matching exercises.</AppText>}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => choose(item)}
            accessibilityRole="button"
            accessibilityLabel={`Choose ${item.name}`}
            style={({ pressed }) => [
              styles.item,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <View style={styles.flex}>
              <AppText variant="subheading">{item.name}</AppText>
              <AppText variant="caption" muted>
                {prettyMuscle(item.muscleGroup)} · {EQUIPMENT_LABEL[item.equipment]}
                {suggestedIds.has(item.id) ? ' · Suggested' : ''}
              </AppText>
            </View>
            <Ionicons name={isSwap ? 'swap-horizontal' : 'add-circle'} size={26} color={colors.primary} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  filters: { padding: spacing.lg, gap: spacing.md },
  chipRow: { paddingRight: spacing.lg },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.sm },
  item: {
    minHeight: TAP_TARGET + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  flex: { flex: 1 },
  center: { textAlign: 'center', marginTop: spacing.xl },
});
