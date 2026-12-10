/** −/+ number control with big buttons (sets, reps, rest time…). */
import { StyleSheet, View } from 'react-native';
import { IconButton } from './Button';
import { AppText } from './Text';
import { spacing } from '@/theme/colors';

interface Props {
  label?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (v: number) => string;
}

export function Stepper({ label, value, onChange, min = 0, max = 999, step = 1, format }: Props) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <View style={styles.wrap}>
      {label ? (
        <AppText variant="caption" muted>
          {label}
        </AppText>
      ) : null}
      <View style={styles.row}>
        <IconButton
          icon="remove"
          label={`Decrease ${label ?? ''}`}
          onPress={() => onChange(clamp(value - step))}
          disabled={value <= min}
        />
        <AppText variant="subheading" style={styles.value}>
          {format ? format(value) : value}
        </AppText>
        <IconButton
          icon="add"
          label={`Increase ${label ?? ''}`}
          onPress={() => onChange(clamp(value + step))}
          disabled={value >= max}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  value: { minWidth: 48, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
