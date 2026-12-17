/**
 * The app's look in one place: colours, fonts, spacing and corner sizes.
 * Change a value here and every screen that uses it changes too.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Brand colours that stay the same in light and dark mode.
export const Brand = {
  primary: '#0E4D45', // deep petrol green: header and main buttons
  primaryDark: '#0A3832',
  accent: '#F2B705', // amber: highlights and the "Compare" call to action
  onPrimary: '#FFFFFF', // text that sits on top of the primary colour
  onAccent: '#1B1B1B',
} as const;

export const Colors = {
  light: {
    text: '#14181B',
    textSecondary: '#5B6470',
    background: '#F2F4F5', // light grey page, so white cards stand out
    card: '#FFFFFF',
    border: '#DDE2E6',
    backgroundElement: '#E8ECEE',
    backgroundSelected: '#D6DEE1',
    tint: Brand.primary,
  },
  dark: {
    text: '#F1F4F5',
    textSecondary: '#A3ADB6',
    background: '#0C1012',
    card: '#171D20',
    border: '#2A3236',
    backgroundElement: '#1F272B',
    backgroundSelected: '#2C363B',
    tint: '#5FC1B2',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

// Corner roundness for cards, buttons and pills.
export const Radius = {
  small: 8,
  medium: 12,
  large: 16,
  pill: 999,
} as const;

// Room left at the bottom of scroll screens so the tab bar doesn't cover content.
export const BottomTabInset = Platform.select({ ios: 50, android: 16, web: 88 }) ?? 0;
export const MaxContentWidth = 720;

// Raised look shared by every tappable control, so buttons stand out from flat text and cards.
export const Pop = {
  boxShadow: '0px 3px 6px rgba(0,0,0,0.3)',
  elevation: 4,
} as const;
