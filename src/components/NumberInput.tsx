/**
 * Compact numeric input. Keeps its own text while focused so typing "12." or
 * clearing the field isn't fought by re-renders, and commits parsed numbers.
 */
import { useState } from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { parseNumber } from '@/logic/units';
import { radius, TAP_TARGET, webNoOutline } from '@/theme/colors';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  value: number;
  onChange: (value: number) => void;
  decimal?: boolean;
  accessibilityLabel: string;
  disabled?: boolean;
}

export function NumberInput({ value, onChange, decimal, accessibilityLabel, disabled }: Props) {
  const { colors } = useTheme();
  // While focused, show exactly what the user typed; otherwise show the
  // current value (which may change externally, e.g. weight carried forward).
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      value={focused ? text : String(value)}
      editable={!disabled}
      onChangeText={(t) => {
        setText(t);
        const n = parseNumber(t);
        if (n !== null && n >= 0) onChange(n);
      }}
      onFocus={() => {
        setText(String(value));
        setFocused(true);
      }}
      onBlur={() => setFocused(false)}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.input,
        webNoOutline,
        { color: colors.text, backgroundColor: colors.surfaceAlt, borderColor: focused ? colors.primary : 'transparent' },
        disabled && { opacity: 0.6 },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: TAP_TARGET,
    minWidth: 72,
    borderRadius: radius.md,
    borderWidth: 2,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});
