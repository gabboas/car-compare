import {
  Tabs,
  TabList,
  TabSlot,
  TabTrigger,
  type TabListProps,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Web version of the tab bar. Browsers have no native tab bar, so we build one:
// a bar fixed to the bottom of the screen, like a phone app (good for the PWA).
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      {/* The TabTriggers must be direct children of the TabList's child,
          so expo-router can find them. That's why TabBar takes them as children. */}
      <TabList asChild>
        <TabBar>
          <TabTrigger name="index" href="/" asChild>
            <TabButton icon="search">Search</TabButton>
          </TabTrigger>
          <TabTrigger name="compare" href="/compare" asChild>
            <TabButton icon="compare_arrows">Compare</TabButton>
          </TabTrigger>
          <TabTrigger name="ranking" href="/ranking" asChild>
            <TabButton icon="emoji_events">Top choices</TabButton>
          </TabTrigger>
          <TabTrigger name="guide" href="/guide" asChild>
            <TabButton icon="info">How it works</TabButton>
          </TabTrigger>
        </TabBar>
      </TabList>
    </Tabs>
  );
}

function TabBar({ children, ...props }: TabListProps) {
  const theme = useTheme();
  return (
    <View
      {...props}
      style={StyleSheet.flatten([
        styles.bar,
        { backgroundColor: theme.card, borderTopColor: theme.border },
      ])}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & {
    icon: string; // Material Symbols name
  };

function TabButton({ children, isFocused, icon, ...props }: TabButtonProps) {
  const theme = useTheme();
  const color = isFocused ? theme.tint : theme.textSecondary;
  return (
    <Pressable {...props} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <View style={[styles.iconPill, isFocused && { backgroundColor: theme.backgroundElement }]}>
        <Icon ios={icon} material={icon} size={22} color={color} />
      </View>
      <ThemedText type="caption" style={{ color }}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  inner: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingVertical: Spacing.two,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.half,
  },
  iconPill: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.half,
    borderRadius: 999,
  },
  pressed: {
    opacity: 0.7,
  },
});
