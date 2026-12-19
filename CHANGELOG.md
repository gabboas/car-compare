# Changelog

All notable changes to Car vs Banger are listed here.
Versions follow [Semantic Versioning](https://semver.org/) (MAJOR.MINOR.PATCH).

## [Unreleased]

### Changed
- Search keeps separate models separate: Toyota Corolla Cross, Aygo X, Citroen C3 Aircross, Ford Mustang Mach-E, Land Rover Range Rover Sport / Evoque / Velar / Discovery Sport and more no longer fold into the shorter model (list: `DISTINCT_MODELS` in `src/data/car-database.ts`). Add a line there when another model goes missing.
- Fuel chips always list Petrol, Diesel, Hybrid and Electric; the ones a model never came with are red and struck through. MINI trims are sampled one by one so diesel, hybrid and rarer engines show up (e.g. Clubman).
- The rules for "year and engine size needed before comparing" live in `src/data/engine-gate.ts` with tests (`npm test`) so they cannot break unnoticed.
- Engine size lookup starts the moment a car is picked, is shared between screens (no duplicate requests), is a bit faster, and shows a spinner with a clear message while it runs.
- Engine sizes that do not exist for a model, fuel and year are shown red and struck through instead of being offered. Works for every car: sizes and the years they were sold come from the RDW registry. MINI trims (Cooper S Countryman etc.) are now found, and MINI Countryman and Cooper are in our database so their trims fold into one model.
- Slower RDW requests are retried once, and the version list waits for the answer instead of showing guesses.
- Engine size can no longer be skipped when the version lookup fails or the model is unknown: common sizes and fuels are offered instead.
- Model year is now required too (no "Any year"). Compare says it is checking the versions for each model and waits until every car has a year and an engine size.
- Engine size is now required: each picked car asks for its engine size (L) right in the picker, and Compare waits until every car has one. Engine size shows in car names.
- Intro: the app name "CAR VS BANGER" now shows big above the VS, the cars stand closer together and the VS sits on their bonnets.

### Added
- Toyota Yaris Cross (its own model, no longer folded into Yaris).
- Arcade logo at the top of every tab: an 8-bit black car and red car facing each other with a yellow "VS" that drops in and settles between them (tap it to replay). All pixel art is our own, in `src/constants/arcade-art.ts`.
- New app icon, Android adaptive icon, splash image and favicon from the same pixel art. Rebuild them with `npm run icons`.

### Changed
- Intro is now a fighting-game style versus screen (about 6 seconds, tap to skip): blue and red halves, health bars for CAR and BANGER, the giant VS slams down with a flash and screen shake, "ROUND 1", "FIGHT!", the cars crash, "K.O.!", the banger smokes. The robot referee waves the flag. Replaces the ASCII crossroads intro.

### Changed
- New intro, drawn in ASCII text like an old terminal: three cars (white, red, blue) queue up to a crossroads. The robot referee shows the white car a red card (sent off left), the red car a red card (sent off right) and the blue car a green card (it drives straight on). About 4 seconds, tap to skip, once per session on the web. Splash image uses the same three car colours. The Press Start 2P font is no longer needed.

### Changed
- App renamed to "Car vs Banger" (the car you want to drive vs the banger you walk away from). Slug, scheme and repo name unchanged.

### Added
- Arcade-style intro when the app starts (about 3 seconds, tap to skip): "CAR VS BANGER" in a free pixel font (Press Start 2P), three cars race up a road and a robot referee waves two bangers off left and right while the winner drives on. New splash image with the three cars.
- "Why I made this app" story at the top of How it works (draft wording, to be replaced with Gabriel's own reasons).
- Budget card (used or new, minimum and maximum): filters search results, the car picker and Top choices. Prices are rough estimates for Ireland from our database; cars without a price are still shown.
- Top choices tab: the 10 best models for your country from the free database, ranked with the same score as the best pick, with an explanation.
- Free curated database of popular models and free official power, fuel use and CO2 from the Dutch registry (RDW). Optional fuel and engine size choice per car.
- Monthly scheduled refresh of the database (opens a pull request).

### Changed
- Search shows one plain model per make; variants (e-tron, Sportback, trims) are chosen with the optional fuel and engine size.

### Removed
- Paid AI live research (Claude API route, hook, robot animation, `ANTHROPIC_API_KEY` notes and the SDK). The app has no running costs.

### Added
- Best pick spotlight on Compare: the winner with overall score and what it is best at (reliability, comfort, power and cheap parts count equally).
- Animation while the AI researches a car: a small robot reading a book, with step-by-step status text.

### Fixed
- Cars outside the starter list (like the Audi A3) no longer show "No data": without live research they get a clearly labelled estimate from brand, body type and fuel, and the screen says when the server has no ANTHROPIC_API_KEY.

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
