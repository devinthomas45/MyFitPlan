/** History tab: past workouts, newest first. Tap for details. */
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { AppText } from '@/components/Text';
import { listWorkoutSummaries } from '@/db';
import { formatDateTime, formatDuration } from '@/logic/dates';
import { formatWeight } from '@/logic/units';
import { useAppData } from '@/state/AppDataProvider';
import { spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { WorkoutSummary } from '@/types/models';

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const { settings } = useAppData();
  const [items, setItems] = useState<WorkoutSummary[] | null>(null);

  // Refresh whenever the tab gains focus (e.g. after finishing a workout).
  useFocusEffect(
    useCallback(() => {
      listWorkoutSummaries(db).then(setItems);
    }, [db]),
  );

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      data={items ?? []}
      keyExtractor={(w) => String(w.id)}
      ListEmptyComponent={
        items ? (
          <EmptyState
            icon="barbell-outline"
            title="No workouts yet"
            message="Finish your first workout and it will show up here."
          />
        ) : undefined
      }
      renderItem={({ item }) => (
        <Card onPress={() => router.push(`/history/${item.id}`)} accessibilityLabel={`${item.name} workout details`}>
          <View style={styles.row}>
            <View style={styles.flex}>
              <AppText variant="subheading">{item.name}</AppText>
              <AppText variant="caption" muted>
                {formatDateTime(item.startedAt)}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </View>
          <View style={styles.stats}>
            <Stat icon="time-outline" text={formatDuration(item.durationSec)} />
            <Stat icon="barbell-outline" text={`${item.exerciseCount} exercises`} />
            <Stat icon="checkmark-done" text={`${item.completedSets} sets`} />
            {item.volumeKg > 0 ? (
              <Stat icon="trending-up" text={formatWeight(item.volumeKg, settings.weightUnit)} />
            ) : null}
          </View>
        </Card>
      )}
    />
  );
}

function Stat({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={14} color={colors.textMuted} />
      <AppText variant="caption" muted>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
