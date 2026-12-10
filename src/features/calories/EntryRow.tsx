/** A calorie entry that can be edited inline or deleted. */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { AppText } from '@/components/Text';
import { TextField } from '@/components/TextField';
import { parseNumber } from '@/logic/units';
import { radius, spacing, TAP_TARGET } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';
import type { CalorieEntry } from '@/types/models';

interface Props {
  entry: CalorieEntry;
  onSave: (calories: number, label: string | null) => void;
  onDelete: () => void;
}

export function EntryRow({ entry, onSave, onDelete }: Props) {
  const { colors } = useTheme();
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(String(entry.calories));
  const [label, setLabel] = useState(entry.label ?? '');
  const parsed = parseNumber(amount);
  const valid = parsed !== null && parsed > 0 && parsed < 20000;
  const time = new Date(entry.createdAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  if (editing) {
    return (
      <View style={[styles.box, styles.editBox, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <View style={styles.row}>
          <TextField containerStyle={styles.flex2} label="Label" value={label} onChangeText={setLabel} placeholder="e.g. Lunch" />
          <TextField
            containerStyle={styles.flex1}
            label="kcal"
            value={amount}
            onChangeText={setAmount}
            keyboardType="number-pad"
          />
        </View>
        <View style={styles.row}>
          <Button title="Delete" icon="trash-outline" variant="danger" small onPress={onDelete} />
          <View style={styles.flex1} />
          <Button title="Cancel" variant="ghost" small onPress={() => setEditing(false)} />
          <Button
            title="Save"
            small
            disabled={!valid}
            onPress={() => {
              onSave(parsed!, label.trim() || null);
              setEditing(false);
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => setEditing(true)}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${entry.label ?? 'entry'} ${entry.calories} calories`}
      style={({ pressed }) => [
        styles.box,
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons name="restaurant-outline" size={20} color={colors.accent} />
      <View style={styles.flex1}>
        <AppText variant="subheading">{entry.label ?? 'Quick add'}</AppText>
        <AppText variant="caption" muted>
          {time}
        </AppText>
      </View>
      <AppText variant="subheading">{entry.calories.toLocaleString()} kcal</AppText>
      <Ionicons name="create-outline" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: TAP_TARGET + 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  editBox: { borderWidth: 2, gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
});
