# Car Compare

@AGENTS.md

## Who you're working with

- Gabriel, Dublin, Ireland. Windows laptop (PowerShell / VS Code terminal), Android phone with Expo Go.
- Relearning JavaScript and learning React Native by building this. Explain simply, one step at a time, and let him make small edits himself when it helps him learn. Don't dump big blocks of code without explaining what each part does.
- If he explains code back in his own words and the idea is right, don't nitpick the wording. Step in only when something is actually wrong.
- GitHub: gabboas.

## The product

Help people in Ireland choose between used cars by showing the **real cost of owning them**, not just the sticker price.

- Compare **2 to 3 cars** side by side.
- **Maintenance estimate**: prices of about 5 commonly replaced parts (brake pads, brake discs, tyres, battery, clutch kit / timing belt or similar) per car.
- **Ranking** on **reliability**, **power** and **comfort**, with a clear explanation of how each score is calculated.

It started from Gabriel's own car hunt, which makes him the first test user.

## Strategy (decided 16 Dec 2026)

1. **Web first, as a PWA.** The Expo project runs on web and Android from one codebase. Launch on the web (installable PWA), get users and feedback, then ship to the Google Play Store with the same code. No iOS plans for now.
   - Why: no store fee or review delays, instant updates, a shareable link, and the pages can show up in Google searches such as "VW Golf maintenance cost".
2. **Money: affiliate links first.** Link each part price to Micks Garage / Autodoc through their affiliate programs. Users pay nothing and the app earns commission. Later: optional paid tier (e.g. Stripe) for extras such as saved comparisons. Ads are a last resort.
3. **Small MVP before big infrastructure.** Ireland only, a short list of popular used cars, one parts source. Expand only once it's proven useful.

## Architecture

- **Why Expo and not plain React for the web:** Expo/React Native runs on the web too (React Native Web), so the same code serves the PWA now and the Android app later. There's nothing to migrate. Starting with plain React (web) would mean rewriting the screens later, since React uses `div`/`span` while React Native uses `View`/`Text`.
- **App:** Expo (SDK 58) + Expo Router, routes in `src/app/`. Must work on **web and Android**; test both (`w` in the `npx expo start` terminal opens the web version).
- **Backend:** use **Expo Router API routes** (`+api.ts` files) in this same project rather than a separate Node server. Verify current API route docs for SDK 58 before building (see AGENTS.md). Move to a separate server only if there's a real need.
- **All outside data is fetched server-side** (API routes), never directly from the app. This avoids CORS problems on web, keeps any keys secret, and means a broken source is fixed once without an app update.
- **Cache** results (about 24 hours) so repeat searches are fast and we don't hammer source sites.
- **No big car database up front.** Fetch on demand, plus a small curated list of cars for the MVP.

## Data plan and rules

- **Parts prices:** Micks Garage (Irish) and Autodoc (Europe-wide). First check for an **affiliate program, product feed or API**. Only scrape if a site's terms allow it, and keep it gentle (cached, low volume).
- Parts sites identify cars by make/model/engine/year (often by Irish reg plate too). The car-picker UI should collect enough detail to match the right parts.
- **Power:** a plain number (hp/kW) from official manufacturer specs.
- **Reliability:** partly from parts costs and how often those parts fail, plus owner-review signals. Show the method to the user.
- **Comfort:** there's no single number. Start with our own transparent score (e.g. from specs) and/or user ratings later.
- **Reviews** (What Car?, Auto Express, Honest John): **link to them, don't copy their text.** Copying review content is a copyright risk.
- Always show **where each number came from** and **when it was fetched**.

## Progress

- 16 Dec 2026: Expo project created (`npx create-expo-app@latest car-compare`, SDK 58). Runs on the phone via Expo Go. Title in `src/app/index.tsx` changed to "Car Compare". Fast Refresh missed the first edit; pressing `r` in the terminal reloads.
- Android Studio installed. The emulator system image download timed out, so the emulator may not be set up. Not needed while testing on the real phone or on the web.
- 16 Dec 2026 (housekeeping): Node confirmed on LTS (v26.15.0). Global defaults copied into `~/.claude/CLAUDE.md`. `CHANGELOG.md` added, `.env` files ignored, ESLint set up. Committed and tagged `v0.1.0` locally.
- **Unfinished: first push to GitHub.** The remote is set (`https://gabboas@github.com/gabboas/car-compare.git`) and the GitHub repo exists but is still empty. The push failed because Windows Credential Manager holds an old login for an unknown account "gsouzaie" (never use that name). Gabriel is signed in to GitHub as gabboas in VS Code. Next try, in order:
  1. VS Code Source Control panel → **Sync Changes / Publish**, signing in as gabboas, then `git push origin v0.1.0` for the tag.
  2. Or remove the `git:https://github.com` entry in Windows Credential Manager (Windows Credentials), then `git push -u origin main --follow-tags` and sign in as gabboas in the browser.

## Git and versioning

- **Git from day one.** The repo already exists (Expo made the first commit). Commit small, working steps with clear messages, and push to GitHub (gabboas) regularly. Remote: github.com/gabboas/car-compare.
- **Never commit secrets** (API keys, affiliate keys). Keep them in `.env` files listed in `.gitignore`.
- **Semantic versioning** (MAJOR.MINOR.PATCH), kept the same in `package.json` and `app.json`:
  - Starting at **0.1.0** while it's pre-launch. The 0.x versions mean "still changing".
  - PATCH (0.1.**1**) for bug fixes, MINOR (0.**2**.0) for new features, MAJOR (**1**.0.0) for the first public launch, and later for big breaking changes.
  - Tag releases in git (e.g. `v0.2.0`) and keep a short `CHANGELOG.md`.

## Windows setup notes

- PowerShell blocked `npx` ("running scripts is disabled"). Fixed with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- Node updated from v21.6.0 to v26.15.0 (LTS), checked 16 Dec 2026.
- No accounts needed yet. Later: Expo account (builds and hosting), affiliate program sign-ups, Google Play Console when going to Android.

## Roadmap

1. **Housekeeping:** done, except the first push to GitHub (see Progress).
2. **Car picker screen:** choose 2 to 3 cars from a small curated list (make, model, engine, year). Works on web and phone.
3. **Comparison screen:** cars side by side, using **hard-coded sample data** first so the UI can be built and tested before any real data.
4. **First real data:** one API route that gets parts prices for one car from one source (affiliate feed if possible), with caching.
5. **Scores:** power, then reliability and comfort with visible methods.
6. **PWA launch:** installable web app, deployed, with affiliate links live.
7. **Later:** more cars and sources, accounts/paid extras, Play Store release.
