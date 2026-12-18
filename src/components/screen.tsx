import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArcadeLogo } from '@/components/arcade-logo';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Brand, MaxContentWidth, Spacing } from '@/constants/theme';
import { useIntroDone } from '@/context/intro-context';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = PropsWithChildren<{
  title: string;
  subtitle?: string;
  // Optional extra content inside the coloured header (e.g. the search box).
  header?: ReactNode;
}>;

// The shared layout for every tab: a coloured header at the top,
// then a scrolling grey page where the cards go.
export function Screen({ title, subtitle, header, children }: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const introDone = useIntroDone();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ paddingBottom: insets.bottom + BottomTabInset + Spacing.four }}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.three }]}>
        <View style={styles.width}>
          {/* The arcade logo on top of every tab. Its VS drops in once the intro is over. */}
          <View style={styles.logo}>
            <ArcadeLogo px={2} play={introDone} />
          </View>
          <ThemedText type="title" style={styles.headerTitle}>
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText type="small" style={styles.headerSubtitle}>
              {subtitle}
            </ThemedText>
          ) : null}
          {header}
        </View>
      </View>
      <View style={styles.body}>
        <View style={[styles.width, styles.content]}>{children}</View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Brand.primary,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    alignItems: 'center',
  },
  logo: {
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  headerTitle: {
    color: Brand.onPrimary,
  },
  headerSubtitle: {
    color: Brand.onPrimary,
    opacity: 0.8,
    marginTop: Spacing.half,
  },
  body: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    alignItems: 'center',
  },
  width: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  content: {
    gap: Spacing.four,
  },
});
