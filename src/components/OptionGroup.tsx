/**
 * Selectable chips / cards used in onboarding and settings.
 * Works as single-select (`value`) or multi-select (`values`).
 */
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, TAP_TARGET } from '@/theme/colors';
import { AppText } from './Text';

export interface Option<T> {
  value: T;
  label: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface BaseProps<T> {
  options: Option<T>[];
  /** 'list' = full-width cards with descriptions; 'chips' = wrapped pills. */
  layout?: 'list' | 'chips';
  /** Chips only: set false for a single row (e.g. inside a horizontal ScrollView). */
  wrap?: boolean;
}

type Props<T> = BaseProps<T> &
  (
    | { value: T | undefined; onChange: (v: T) => void; values?: never }
    | { values: T[]; onChange: (v: T) => void; value?: never }
  );

export function OptionGroup<T extends string | number>(props: Props<T>) {
  const { options, layout = 'list', wrap = true, onChange } = props;
  const { colors } = useTheme();
  const isSelected = (v: T) => (props.values ? props.values.includes(v) : props.value === v);

  return (
    <View style={layout === 'chips' ? [styles.chips, !wrap && styles.noWrap] : styles.list}>
      {options.map((opt) => {
        const selected = isSelected(opt.value);
        return (
          <Pressable
            key={String(opt.value)}
            onPress={() => onChange(opt.value)}
            accessibilityRole={props.values ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: selected }}
            aria-checked={selected}
            accessibilityLabel={opt.label}
            style={({ pressed }) => [
              layout === 'chips' ? styles.chip : styles.item,
              {
                backgroundColor: selected ? colors.primarySoft : colors.surface,
                borderColor: selected ? colors.primary : colors.border,
              },
              pressed && { opacity: 0.75 },
            ]}
          >
            {opt.icon ? (
              <Ionicons name={opt.icon} size={24} color={selected ? colors.primary : colors.textMuted} />
            ) : null}
            <View style={layout === 'list' ? styles.itemText : undefined}>
              <AppText variant="subheading" color={selected ? colors.primary : colors.text}>
                {opt.label}
              </AppText>
              {opt.description && layout === 'list' ? (
                <AppText variant="caption" muted>
                  {opt.description}
                </AppText>
              ) : null}
            </View>
            {layout === 'list' && selected ? (
              <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  noWrap: { flexWrap: 'nowrap' },
  item: {
    minHeight: TAP_TARGET + 8,
    borderWidth: 2,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemText: { flex: 1, gap: 2 },
  chip: {
    minHeight: 48,
    minWidth: 56,
    borderWidth: 2,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
});
