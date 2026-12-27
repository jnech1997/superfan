# Superfan 🏒🏈🏀⚾

An iPhone and Android app for following your team in the **NHL, NFL, NBA, and MLB**. Built with Expo (React Native + TypeScript).
The whole app takes on your team's colors.

## Sports

- Save one team per sport. Switch sports with the emoji button at the top left of any tab, or in Settings.
- Each sport keeps its own favorite players. Reminders work for every sport.
- **Hockey** has the deepest features (it uses the NHL API): estimated lines, goal videos, three stars, penalties.
- **Football, basketball, baseball** use the ESPN API. They have the same tabs: Home, Scores (by week for the NFL, by day for the others), Team (roster, stats, injuries), Schedule, News, plus Game Center, Player, and Standings.

## Features (hockey)

The other sports have the same areas, without the hockey-only items (lines, goal videos, three stars, penalties). They add scoring plays (NFL, MLB), game leaders, and per-category box scores.

| Area | What you get |
| --- | --- |
| **Home** | Record, division and league rank, streak, last 10, goal diff. Live game card. Next game with countdown, TV, and reminder bell. Odds, form guide, team leaders, division table, injuries, headlines. |
| **Scores** | All NHL games for any day. Live scores update every 15 s. Your team is listed first. |
| **Game Center** | Live clock and score, score by period, every goal with a **video highlight**, three stars, team stats bars, full box score, penalties, season series, odds, tickets. |
| **Team** | Estimated **lines and D pairs** (from last game's ice time), roster with injury tags and favorite stars, sortable skater and goalie stats, injury report. |
| **Schedule** | Upcoming games and results. One tap to get a reminder 30 min before every game. |
| **News** | Headline links, **trades and roster moves** (team + league-wide trades), video highlights, links to postgame **interviews** and press conferences. |
| **Standings** | Wild-card playoff picture with cut line, division, and league views. |
| **Player** | Bio, draft, season and career stats, last 5 games, season-by-season. |
| **Settings** | Change team, light/dark/auto mode, manage reminders. |

## Content policy (copyright)

**This repo is a source-only portfolio project. The app is not published or distributed.** It shows team logos and player photos, which belong to the leagues, teams, and photographers. It shows no article text or article photos.

- **Teams** appear as logos from ESPN's image server (`TeamBadge` in `src/components/ui.tsx`). The abbreviation in the team's colors is the fallback.
- **Players** appear as headshots from the NHL and ESPN image servers (`PlayerAvatar`). The jersey number or initials are the fallback.
- **Image URLs** come only from `src/lib/images.ts`. To remove all logos and photos, remove the `Image` elements from those two components.
- **News** is headline-only links to the publisher. No article photos or summaries.
- **Injuries** show status, type, and return date (facts), not the publisher's written notes. The ESPN client drops the comment fields.
- **Videos** are links to NHL.com and YouTube, not copies.
- ESPN responses include article text and photo fields. `src/api/espn.ts` never passes them to the UI. Keep it that way.
- Scores, stats, schedules, and standings are facts, which copyright does not protect.

Before any release to other people, remove the logos and player photos. Then complete these items:
1. Replace the unofficial NHL and ESPN APIs with a licensed data provider (their terms limit commercial use). Only `src/api/` needs to change.
2. Store identity: the slug is `superfan` and the bundle ID / package is `com.superfan.app`. Changing either after release creates a new app in EAS and the stores.
3. Replace the template app icon and splash image in `assets/` with your own art.

## Data sources (no API keys)

- `api-web.nhle.com` (NHL public API): hockey scores, schedule, standings, rosters, stats, game center, goal videos, game-day odds (DraftKings).
- `site.api.espn.com` (ESPN public API): news, highlights, transactions, and hockey injuries for all sports. For the NFL, NBA, and MLB also scoreboards, team schedules, rosters (with injury status), team stats, game summaries, odds, and standings.
- `site.web.api.espn.com`: player bio, stats, and game log (NFL, NBA, MLB).
- `sports.core.api.espn.com`: team season leaders (NFL, NBA, MLB).

All APIs are unofficial and can change without notice. If a screen breaks, check the field names in `src/api/`.
No free public feed publishes official hockey line combinations, so the Lines tab estimates them from ice time and links to Daily Faceoff.
Odds post close to game time. In the MLB off-season, the app shows last season's results and leaders next to the new schedule.
NFL, NBA, and MLB team colors in `src/constants/teams.ts` were generated from ESPN's team list.

## Refresh rules

The refresh rules are in `src/api/queries.ts`. Live data polls every 15 s. Other data polls every 2 to 30 minutes.
Polling stops while the app is in the background. Data refreshes when you open the app again. Pull down on any screen to refresh now.

## Run it

```bash
npm install
npx expo start        # then scan the QR code with the Expo Go app (iPhone camera or Android)
npx expo start --ios  # iOS simulator (needs Xcode)
```

Checks: `npx tsc --noEmit` and `npx expo lint`.

## Install it on your phone as a real app

You need a free Expo account (`npx eas-cli@latest login`).

- **Android (free):** `npx eas-cli@latest build -p android --profile preview` gives an `.apk` link. Open it on the phone and install it.
- **iPhone, option A (paid Apple Developer account, $99/yr):**
  1. Register your device: `npx eas-cli@latest device:create`.
  2. Build: `npx eas-cli@latest build -p ios --profile preview`.
  3. Open the install link on the iPhone. For TestFlight, use `--profile production`, then `npx eas-cli@latest submit -p ios`.
- **iPhone, option B (free Apple ID, Xcode):**
  1. Plug in the phone.
  2. Run `npx expo run:ios --device --configuration Release`.
  3. The app expires after 7 days. Run the command again to renew it.

## Project layout

```
src/app/            routes (Expo Router). (tabs)/ holds the 5 tabs. Each route picks the hockey or league screen
src/screens/hockey/ NHL API screens
src/screens/league/ ESPN-based screens for NFL, NBA, MLB
src/api/            NHL + ESPN clients, types, React Query hooks
src/components/     shared UI, score cards, odds, standings tables (game.tsx = hockey, league.tsx = other sports)
src/constants/      sports.ts (per-sport text and columns), teams.ts (all 124 teams: colors, ESPN ids, links)
src/lib/            colors, formatting, odds math, line estimates, reminders
src/theme/          theme provider (sport, saved team per sport, colors, dark mode, favorites)
```

Unofficial fan app. Not affiliated with the NHL, NFL, NBA, MLB, their teams, ESPN, or any sportsbook.
