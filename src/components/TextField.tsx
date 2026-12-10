/** Labeled text input with themed styling and a large touch area. */
import { StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, TAP_TARGET, webNoOutline } from '@/theme/colors';
import { AppText } from './Text';

interface Props extends TextInputProps {
  label?: string;
  suffix?: string;
  /** Style for the outer wrapper, e.g. `{ flex: 1 }` when placed in a row. */
  containerStyle?: StyleProp<ViewStyle>;
}

export function TextField({ label, suffix, style, containerStyle, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <AppText variant="caption" muted>
          {label}
        </AppText>
      ) : null}
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          {...rest}
          style={[styles.input, webNoOutline, { color: colors.text }, style]}
        />
        {suffix ? <AppText muted>{suffix}</AppText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  box: {
    minHeight: TAP_TARGET,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: { flex: 1, fontSize: 18, paddingVertical: spacing.sm },
});
