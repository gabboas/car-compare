import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Brand, Radius, Spacing } from '@/constants/theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'accent' | 'primary';
  disabled?: boolean;
};

// The app's main button. "accent" (amber) is for the most important action on a screen.
export function Button({ label, onPress, variant = 'accent', disabled }: ButtonProps) {
  const isAccent = variant === 'accent';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: isAccent ? Brand.accent : Brand.primary },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <ThemedText
        type="smallBold"
        style={[styles.label, { color: isAccent ? Brand.onAccent : Brand.onPrimary }]}>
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
  },
  label: {
    fontSize: 16,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.4,
  },
});
