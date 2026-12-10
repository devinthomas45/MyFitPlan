/**
 * Days-per-week picker. Choosing a count pre-selects a sensible spread of
 * weekdays; tapping individual days fine-tunes it (the count follows).
 */
import { StyleSheet, View } from 'react-native';
import { OptionGroup } from '@/components/OptionGroup';
import { AppText } from '@/components/Text';
import { WEEK_ORDER, WEEKDAY_SHORT } from '@/logic/dates';
import { suggestTrainingDays } from '@/logic/planGenerator';
import { spacing } from '@/theme/colors';
import type { Weekday } from '@/types/models';

export function ScheduleField({
  days,
  onChange,
}: {
  days: Weekday[];
  onChange: (days: Weekday[]) => void;
}) {
  const toggle = (d: Weekday) => {
    if (days.includes(d)) {
      if (days.length > 1) onChange(days.filter((x) => x !== d)); // keep at least one
    } else {
      onChange([...days, d]);
    }
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="subheading">Days per week</AppText>
      <OptionGroup
        layout="chips"
        options={[1, 2, 3, 4, 5, 6, 7].map((n) => ({ value: n, label: String(n) }))}
        value={days.length}
        onChange={(n) => onChange(suggestTrainingDays(n))}
      />
      <AppText variant="subheading">Which days?</AppText>
      <OptionGroup
        layout="chips"
        options={WEEK_ORDER.map((d) => ({ value: d, label: WEEKDAY_SHORT[d] }))}
        values={days}
        onChange={toggle}
      />
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: spacing.md } });
