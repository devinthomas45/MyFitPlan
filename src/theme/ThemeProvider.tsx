/**
 * Resolves the active palette from the user's preference ('system' | 'light'
 * | 'dark') and the OS colour scheme, and also feeds the navigation theme so
 * headers and tab bars match.
 */
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import {
  DarkTheme as NavDark,
  DefaultTheme as NavLight,
  ThemeProvider as NavThemeProvider,
} from 'expo-router';
import type { ThemePreference } from '@/types/models';
import { darkPalette, lightPalette, type Palette } from './colors';

interface ThemeValue {
  colors: Palette;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeValue>({ colors: lightPalette, isDark: false });

export function AppThemeProvider({
  preference,
  children,
}: PropsWithChildren<{ preference: ThemePreference }>) {
  const system = useColorScheme();
  const isDark = preference === 'system' ? system === 'dark' : preference === 'dark';
  const colors = isDark ? darkPalette : lightPalette;

  const navTheme = useMemo(() => {
    const base = isDark ? NavDark : NavLight;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [isDark, colors]);

  const value = useMemo(() => ({ colors, isDark }), [colors, isDark]);

  return (
    <ThemeContext.Provider value={value}>
      <NavThemeProvider value={navTheme}>{children}</NavThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}
