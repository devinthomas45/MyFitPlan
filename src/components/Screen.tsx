/**
 * Standard screen container: themed background, safe-area padding and
 * (optionally) scrolling content.
 */
import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/colors';

interface Props {
  scroll?: boolean;
  /** Edges to pad. Tab screens with a native header only need none. */
  edges?: Edge[];
  /** Rendered below the scroll area, e.g. a sticky "Finish" button. */
  footer?: ReactNode;
  contentStyle?: ViewStyle;
}

export function Screen({
  scroll = true,
  edges = [],
  footer,
  contentStyle,
  children,
}: PropsWithChildren<Props>) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: colors.background }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
          {footer}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  footer: { padding: spacing.lg, borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.sm },
});
