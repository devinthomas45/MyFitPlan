import { Platform } from 'react-native';

/**
 * Colour palettes for light and dark mode. Components read colours through
 * `useTheme()` and never hard-code them, so both modes stay consistent.
 */
export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  success: string;
  successSoft: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  /** Secondary chart series (e.g. calorie goal line). */
  accent: string;
}

export const lightPalette: Palette = {
  background: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EBEFF7',
  border: '#DCE2EE',
  text: '#0F172A',
  textMuted: '#5B6478',
  primary: '#4F46E5',
  primaryText: '#FFFFFF',
  primarySoft: '#E5E4FC',
  success: '#0E9F6E',
  successSoft: '#D6F5E8',
  warning: '#D97706',
  danger: '#DC2626',
  dangerSoft: '#FDE2E2',
  accent: '#EA580C',
};

export const darkPalette: Palette = {
  background: '#0B1020',
  surface: '#151B2E',
  surfaceAlt: '#1E2640',
  border: '#2A3352',
  text: '#F1F5F9',
  textMuted: '#97A1B8',
  primary: '#818CF8',
  primaryText: '#0B1020',
  primarySoft: '#272F5C',
  success: '#34D399',
  successSoft: '#123B2E',
  warning: '#FBBF24',
  danger: '#F87171',
  dangerSoft: '#3D1A1F',
  accent: '#EA580C',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 18, pill: 999 } as const;
/** Minimum tap target – generous so it's easy to hit mid-workout. */
export const TAP_TARGET = 52;

/**
 * Removes the browser's default focus outline on web text inputs (our inputs
 * show their own focus state). No effect on iOS/Android.
 */
export const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as object;
