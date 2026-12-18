import { StyleSheet } from 'react-native';

import { Card } from '@/components/card';
import { ExternalLink } from '@/components/external-link';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';

// Explains how each number is worked out. Being open about the method
// is a core promise of the app, so this gets its own tab.
const SECTIONS: {
  title: string;
  what: string;
  how: string;
  sources: { name: string; url?: string }[];
  limits: string;
}[] = [
  {
    title: 'Maintenance estimate',
    what: 'The mid-point price of 5 common parts: brake pads, brake discs, tyres, battery, and a clutch kit or timing belt.',
    how: 'Each part has a low and high price in euro for Ireland. We add the 5 mid-points. Other countries use a simple exchange rate.',
    sources: [{ name: 'Our own rough estimates, Dec 2026 (parts only, no labour)' }],
    limits: 'Not live prices yet. Real prices from Micks Garage or Autodoc come later.',
  },
  {
    title: 'Reliability',
    what: 'A score from 1 to 10 for how likely the car is to give you trouble.',
    how: 'We summarise public reputation in our own words: breakdown and inspection statistics, owner reports and known faults. Each fault we know about is listed under the car.',
    sources: [
      { name: 'ADAC breakdown statistics', url: 'https://www.adac.de' },
      { name: 'TÜV inspection reports', url: 'https://www.tuv.com' },
      { name: 'Owner reports and reviewer opinions (linked, not copied)' },
    ],
    limits: 'A judgement, not a measurement. A car with a full service history beats its score.',
  },
  {
    title: 'Power',
    what: 'Horsepower (hp) and kilowatts (kW).',
    how: 'We read official type-approval records of recent cars of that model and take the typical (median) value. Where that is missing we use our own estimate.',
    sources: [{ name: 'RDW official vehicle data (Netherlands, covers most of Europe)', url: 'https://opendata.rdw.nl' }],
    limits: 'Different engines of one model have different power. Pick the fuel or engine size for a closer match.',
  },
  {
    title: 'Comfort',
    what: 'A score from 1 to 10 for ride, seats, noise and space.',
    how: 'No official number exists, so this is our own score from general public opinion. It is a short summary, not a test result.',
    sources: [{ name: 'Our own summary of public opinion, Dec 2026' }],
    limits: 'Comfort is personal. Try the car before you buy.',
  },
  {
    title: 'Best pick',
    what: 'The car marked as the best choice in Compare and Top choices.',
    how: 'Four things count equally, each scaled 0 to 10: reliability, comfort, power (most powerful car = 10) and parts cost (cheapest car = 10). The overall score is the average.',
    sources: [{ name: 'Calculated in the app from the numbers above' }],
    limits: 'Equal weights are a simple choice. You can see every input.',
  },
  {
    title: 'Where the numbers come from',
    what: 'The full list of data used in the app.',
    how: 'Car names come from our own list plus RDW, Wikidata, NHTSA, EEA and EPA FuelEconomy. Photos are free Wikimedia Commons images, each with its own author and licence. Road tests are linked, never copied.',
    sources: [
      { name: 'RDW open data', url: 'https://opendata.rdw.nl' },
      { name: 'Wikidata', url: 'https://www.wikidata.org' },
      { name: 'Wikimedia Commons', url: 'https://commons.wikimedia.org' },
      { name: 'NHTSA vPIC', url: 'https://vpic.nhtsa.dot.gov' },
      { name: 'EPA FuelEconomy', url: 'https://www.fueleconomy.gov' },
    ],
    limits: 'Everything is free data, so some sources can be down. The app then uses the others.',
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
    <Screen title="Info" subtitle="How we score and where numbers come from">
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
          <ThemedText type="small" style={styles.text}>
            {section.what}
          </ThemedText>
          <ThemedText type="smallBold">How it is worked out</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
            {section.how}
          </ThemedText>
          <ThemedText type="smallBold">Sources</ThemedText>
          {section.sources.map((source) =>
            source.url ? (
              <ExternalLink key={source.name} href={source.url as never}>
                <ThemedText type="link">
                  {source.name}
                </ThemedText>
              </ExternalLink>
            ) : (
              <ThemedText key={source.name} type="small" themeColor="textSecondary">
                {source.name}
              </ThemedText>
            ),
          )}
          <ThemedText type="smallBold">Limits</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.text}>
            {section.limits}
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
