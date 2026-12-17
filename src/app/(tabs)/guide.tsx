import { StyleSheet } from 'react-native';

import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

// Explains how each number is worked out. Being open about the method
// is a core promise of the app, so this gets its own tab.
const SECTIONS = [
  {
    title: 'Maintenance estimate',
    text: 'We add up current prices for about five parts that are commonly replaced: brake pads, brake discs, tyres, battery, and a clutch kit or timing belt. Prices come from Irish and European parts shops.',
  },
  {
    title: 'Reliability',
    text: 'Based partly on how often those parts fail and what they cost, plus signals from owner reviews. We will always show what went into the score.',
  },
  {
    title: 'Power',
    text: 'A plain number (hp and kW) from the official manufacturer specs.',
  },
  {
    title: 'Comfort',
    text: 'There is no single official number for comfort, so we build our own score from the specs and show exactly how.',
  },
  {
    title: 'Where the numbers come from',
    text: 'Every number shows its source and when it was last checked. For full road tests we link to the original reviews rather than copying them.',
  },
];

export default function GuideScreen() {
  return (
    <Screen title="How it works" subtitle="How we work out every score">
      {SECTIONS.map((section) => (
        <Card key={section.title}>
          <ThemedText type="heading">{section.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
            {section.text}
          </ThemedText>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: {
    lineHeight: 21,
  },
});
