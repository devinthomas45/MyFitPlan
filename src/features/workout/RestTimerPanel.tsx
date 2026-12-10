/** Sticky rest-timer panel with big controls (−15s / +15s / Skip). */
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { AppText } from '@/components/Text';
import { formatClock } from '@/logic/dates';
import { radius, spacing } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { RestTimer } from './useRestTimer';

export function RestTimerPanel({ timer }: { timer: RestTimer }) {
  const { colors } = useTheme();
  if (timer.remaining === null) return null;
  const done = timer.remaining === 0;
  const pct = timer.total ? 1 - timer.remaining / timer.total : 1;

  return (
    <View
      style={[styles.panel, { backgroundColor: done ? colors.successSoft : colors.primarySoft }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.row}>
        <View style={styles.flex}>
          <AppText variant="caption" color={done ? colors.success : colors.primary} style={styles.label}>
            {done ? 'REST OVER – NEXT SET!' : 'REST'}
          </AppText>
          <AppText variant="stat" color={done ? colors.success : colors.primary}>
            {formatClock(timer.remaining)}
          </AppText>
        </View>
        <Button title="−15s" small variant="ghost" onPress={() => timer.adjust(-15)} disabled={done} />
        <Button title="+15s" small variant="ghost" onPress={() => timer.adjust(15)} disabled={done} />
        <Button title={done ? 'OK' : 'Skip'} small onPress={timer.stop} />
      </View>
      <View style={[styles.track, { backgroundColor: colors.surface }]}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(100, pct * 100)}%`, backgroundColor: done ? colors.success : colors.primary },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  label: { fontWeight: '800', letterSpacing: 1 },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
