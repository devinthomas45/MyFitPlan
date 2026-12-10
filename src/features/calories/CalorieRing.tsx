/** Ring showing total vs goal with "remaining" / "over" text in the middle. */
import { AppText } from '@/components/Text';
import { ProgressRing } from '@/components/ProgressRing';
import { useTheme } from '@/theme/ThemeProvider';

export function CalorieRing({ total, goal, size = 210 }: { total: number; goal: number; size?: number }) {
  const { colors } = useTheme();
  const remaining = goal - total;
  const small = size < 150;
  return (
    <ProgressRing progress={goal > 0 ? total / goal : 0} size={size} strokeWidth={small ? 12 : 18} color={colors.accent}>
      <AppText variant={small ? 'heading' : 'stat'} accessibilityLabel={`${total} of ${goal} calories`}>
        {total.toLocaleString()}
      </AppText>
      <AppText variant="caption" muted>
        of {goal.toLocaleString()} kcal
      </AppText>
      {!small ? (
        <AppText variant="subheading" color={remaining >= 0 ? colors.success : colors.danger} style={{ marginTop: 4 }}>
          {remaining >= 0 ? `${remaining.toLocaleString()} left` : `${(-remaining).toLocaleString()} over`}
        </AppText>
      ) : null}
    </ProgressRing>
  );
}
