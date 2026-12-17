import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { Brand, Pop, Radius, Spacing } from '@/constants/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'accent' | 'primary' | 'secondary';
  disabled?: boolean;
};

// The app's main button. "accent" (amber) is for the most important action on a screen.
export function Button({ label, onPress, variant = 'accent', disabled }: ButtonProps) {
  const theme = useTheme();
  const isAccent = variant === 'accent';
  const isSecondary = variant === 'secondary'; // outlined: for less important actions
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        isSecondary
          ? { backgroundColor: theme.card, borderColor: theme.tint, borderWidth: 2 }
          : { backgroundColor: isAccent ? Brand.accent : Brand.primary },
        pressed && styles.pressed,
        disabled && { backgroundColor: theme.backgroundSelected, borderColor: theme.border, boxShadow: 'none', elevation: 0 },
      ]}>
      <ThemedText
        type="smallBold"
        style={[styles.label, { color: disabled ? theme.textSecondary : isSecondary ? theme.tint : isAccent ? Brand.onAccent : Brand.onPrimary }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: Radius.pill,
    paddingVertical: Spacing.three - Spacing.one,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    cursor: 'pointer',
    ...Pop,
  },
  label: {
    fontSize: 16,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ translateY: 2 }],
    boxShadow: '0px 1px 2px rgba(0,0,0,0.3)',
  },
  disabled: {
    opacity: 0.4,
  },
});
