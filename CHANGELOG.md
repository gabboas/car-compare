# Changelog

All notable changes to Car Compare are listed here.
Versions follow [Semantic Versioning](https://semver.org/) (MAJOR.MINOR.PATCH).

## [Unreleased]

### Added
- Live AI research: when 2 or more cars are chosen, the server asks Claude (with web search) for reviews, recalls, power, parts prices, and reliability and comfort scores for your country, with source links. The Compare screen uses it instead of the hand-written estimates, and falls back to the estimates if it is unavailable. Needs `ANTHROPIC_API_KEY` set on the server (see README). Results are cached for 24 hours.

### Changed
- Car search now prefers European sources: added the Dutch RDW vehicle registry, and results from European sources rank above US ones.

### Fixed
- When online car search can't reach the server, the picker now says so and shows the reason, instead of claiming no source knows the car. The search request also gives up after 25 seconds.

### Changed
- New app design replacing the Expo starter: green header, white cards, amber call-to-action button.
- Three tabs: Search, Compare and How it works (bottom tab bar on Android and on the web).

### Added
- Online car search: type any car and a server route (`/api/cars/search`) checks several sources (our starter list, NHTSA, Wikidata, EEA, EPA FuelEconomy), shows how many agree, and caches for 24 hours. Cars nobody knows can still be added as typed.
- Car picker: pick up to 3 cars.
- Compare screen with a side-by-side table (values still "Coming soon").
- "How it works" screen explaining how each score will be worked out.

### Removed
- Starter template screens, images and the `reset-project` script.

## [0.1.0] - 2026-12-16

### Added
- Expo (SDK 58) project with Expo Router, running on the web and on Android via Expo Go.
- Home screen titled "Car Compare".
- Project plan and working notes in `CLAUDE.md` and `AGENTS.md`.
