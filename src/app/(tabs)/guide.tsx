import { StyleSheet } from 'react-native';

import { Card } from '@/components/card';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

// Explains how each number is worked out. Being open about the method
// is a core promise of the app, so this gets its own tab.
const SECTIONS = [
  {
    title: 'Maintenance estimate',
    text: 'We add up prices of 5 common parts: brake pads, discs, tyres, battery, clutch or timing belt.',
  },
  {
    title: 'Reliability',
    text: 'Part failure rates and costs, plus owner signals. We show what went in.',
  },
  {
    title: 'Power',
    text: 'hp and kW from official specs.',
  },
  {
    title: 'Comfort',
    text: 'No official number exists, so we score it ourselves and show how.',
  },
  {
    title: 'Where the numbers come from',
    text: 'Each number shows its source and date. Full road tests are linked, not copied.',
  },
];

// The app's story, shown at the top of the tab. Draft wording: Gabriel
// should replace it with his own reasons.
const STORY = [
  "Hi, I'm Gabriel (Boas), and I built Car vs Banger in Dublin. It started with my own search for a used car. I was comparing a few models, and every website showed me the sticker price and little else. What I really wanted to know was what the car would cost me to own.",
  'Buying a car is only the first bill. Brake pads, tyres, a battery, a clutch or a timing belt all come later, and the cost differs a lot from one car to the next. Most of us are not car experts, so it is hard to tell which car is the better choice for the money, the power and the comfort.',
  'The name says it: the car you would want to drive versus the banger you walk away from. The app puts 2 or 3 cars side by side and show the numbers in plain language, with the source of each one. It uses free data only, starts with Ireland and Europe, and I hope it helps you choose with confidence.',
];

export default function GuideScreen() {
  return (
    <Screen title="How it works" subtitle="How we score">
      <Card>
        <ThemedText type="heading">Why I made this app</ThemedText>
        {STORY.map((paragraph) => (
          <ThemedText key={paragraph.slice(0, 20)} type="small" themeColor="textSecondary" style={styles.text}>
            {paragraph}
          </ThemedText>
        ))}
        <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
          Gabriel (Boas)
        </ThemedText>
      </Card>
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
