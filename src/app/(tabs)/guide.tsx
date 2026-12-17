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

// The app's story, shown at the top of the tab. Draft wording: Gabriel
// should replace it with his own reasons.
const STORY = [
  "Hi, I'm Gabriel, and I built Car vs Banger in Dublin. It started with my own search for a used car. I was comparing a few models, and every website showed me the sticker price and little else. What I really wanted to know was what the car would cost me to own.",
  'Buying a car is only the first bill. Brake pads, tyres, a battery, a clutch or a timing belt all come later, and the cost differs a lot from one car to the next. Most of us are not car experts, so it is hard to tell which car is the better choice for the money, the power and the comfort.',
  'The name says it: the car you would want to drive versus the banger you walk away from. The app puts 2 or 3 cars side by side and show the numbers in plain language, with the source of each one. It uses free data only, starts with Ireland and Europe, and I hope it helps you choose with confidence.',
];

export default function GuideScreen() {
  return (
    <Screen title="How it works" subtitle="How we work out every score">
      <Card>
        <ThemedText type="heading">Why I made this app</ThemedText>
        {STORY.map((paragraph) => (
          <ThemedText key={paragraph.slice(0, 20)} type="small" themeColor="textSecondary" style={styles.text}>
            {paragraph}
          </ThemedText>
        ))}
        <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
          Gabriel (draft text, to be updated)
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
