# YASAT — Yet Another Score App Tool

A Progressive Web App (PWA) for the Yasat card game, built with React and TypeScript. Everything runs locally in the browser — there is no backend, login or database.

Two modes:

- **Score Tracker** — keep score for in-person games (classic points view or weighted-stats view, with undo/redo).
- **Play vs. AI** — play the card game live against 1–3 bots (easy / normal / godlike).

## Getting Started

### Prerequisites

- Node.js ≥ 22.12
- Yarn 1.x (CI installs with `yarn install --frozen-lockfile`)

### Running Locally

```bash
yarn install
yarn start
```

Opens at [http://localhost:3000](http://localhost:3000). Hot-reloads on file changes.

### Testing

```bash
yarn test        # Vitest in watch mode
yarn test --run  # single run, as in CI
```

### Test mode (`/test/`)

`/test/` (menu → Settings → Test mode) is the same app with a panel to set up a round: pick a scenario or enter totals, hands, who called Yasat and a running streak, see the expected result, and play it in the score tracker or against the bots. It keeps its own saved state, so real games are left alone, and it is not measured by PostHog. Locally: `yarn start` and open `/test/`.

The scoring rules are those of the score tracker, in `src/features/game/roundScoring.ts`. The cases in `roundScoring.scenarios.json` fill the panel and are tested against the tracker and the bots game, so add a case there when a rule changes.

The panel also lists games under way to open with one tap (six rounds in, the last round of 10, a choice for aces, ...): `src/features/testlab/states.ts`.

On the ranking, **Card style** tries out designs for the players' cards: where the player's color goes, and how strong it is. `DEFAULT_LOOK` in `src/features/players/cardLook.ts` is what the app itself uses.

### Test version as a Claude artifact

`yarn build:artifact "PR 43"` writes the app to `build-artifact/index.html` and `phone.html`, to publish together as an artifact and try a change on a phone before it is merged. On a phone it is the app itself; on a computer it shows `phone.html` in an iPhone 13 mini and an iPhone 17, side by side (`src/artifact/Desktop.tsx`). It opens in test mode; the label shows under menu → About. What an artifact cannot do is replaced by `src/artifact/`: no service worker (so no update pop-up), no PostHog, and `#test` / `#app` instead of `/test/` and `/`.

### Languages

The app is in Dutch and English: it follows the device until someone picks a language under menu → Settings. Write a text in English as `t("...")` (`src/app/language.ts`) and add its Dutch to `src/app/nl.ts`; without it the type check fails. The rules are whole texts, in `RulesText.tsx` and `RulesTextNl.tsx`. Scenarios have both languages in their JSON.

### Settings

Menu → Settings holds the language, theme, view, sound, animations and stat weights. `settingsSlice.ts` keeps them on the device, with the last choices for a new game and the players who played before; leaving a game does not reset them.

### Designs

The switch Classic / New on the home screen picks one of two designs of the Yasat game; `settings.design` keeps the choice and New is the default. `src/app/design.ts` holds the MUI theme of the new design, in which the app is made of playing cards, and `useIsNewDesign()` tells a component which one is on. Both exist in light and dark. Regicide and Flip 7 have no new design. Try a change to a shared screen in both.

### Building for Production

```bash
yarn build
```

Type-checks, then outputs an optimized bundle (and `service-worker.js`) to `build/`. Pushes to `main` are built and deployed to GitHub Pages by `.github/workflows/deploy.yml`.

### Analytics

PostHog is enabled only when `REACT_APP_POSTHOG_KEY` is set at build time. In CI it comes from the `REACT_APP_POSTHOG_KEY` repository secret; locally you can put it in `.env.local` (git-ignored). The key is never committed.

---

## Architecture

### Tech Stack

| Layer | Technology |
|---|---|
| Build / test | Vite, Vitest |
| UI | React 18, TypeScript, Material UI v5 |
| State | Redux Toolkit, redux-persist, redux-undo |
| Notifications | notistack |
| PWA | Workbox service worker (built by `vite.config.mts`); checks for a new version on start, on return to the app and every 5 minutes, then shows an update pop-up |

### Project Structure

```
src/
├── App.tsx                  # Root component — theme, layout, view switching
├── app/
│   ├── store.ts             # Redux store with persist (+ migrations) and undo config
│   └── hooks.ts             # Typed useAppSelector / useAppDispatch
├── features/
│   ├── game/                # Home page, score-tracker setup, game slice, game length, rules
│   ├── players/             # Player list, add-player dialog, weighted ranking view
│   ├── rounds/              # Score entry dialog and round history
│   ├── stats/               # Weighted stat definitions and stats views
│   ├── play/                # Play vs. AI: engine, bot policy, table UI, play slice
│   ├── gameSelection/       # Game switcher (Yasat / Regicide / Flip 7)
│   ├── regicide/            # Bundled solo game
│   ├── testlab/             # Panel of test mode (/test/)
│   ├── flip7/               # Bundled press-your-luck game
│   └── menu/                # Navigation drawer (new game, settings, theme, rules)
└── service-worker.ts        # PWA service worker
```

### State Management

| Slice | Purpose | Persisted |
|---|---|---|
| `game` | Status (`home` / `new` / `started`), type (`unranked` = score tracker, `play` = vs. AI), view and length | yes |
| `scores` | Per-player scores, wrapped in `redux-undo` for undo/redo | yes |
| `players` | Player list with names and colors | yes |
| `stats` | Weighted stat definitions | yes |
| `play` | Live Play vs. AI game | yes |

Bump `PERSIST_VERSION` in `store.ts` and add a migration whenever the persisted shape changes.

### App Flow

```
App.tsx
 ├─ game.status === "home"   →  HomePage (Score Tracker / Play vs. AI)
 ├─ game.status === "new"
 │   ├─ type "unranked"  →  GameCreator (add players, view, length)
 │   └─ type "play"      →  PlayCreator (opponents, difficulty, length)
 └─ game.status === "started"
     ├─ view "classic"   →  ScoresHistoryNew (round-by-round table)
     ├─ view "new"       →  PlayerRanking / PlayPlayerRanking (weighted stats)
     └─ view "play"      →  PlayTable (live card game)
```

### Bundled Games (Game Switcher)

The game switcher (home page or menu → Switch game) also opens two self-contained local games. Each lives under `src/features/<game>/` with its own context, full-screen UI and pure engine.

| Game | Description |
|---|---|
| Regicide | Co-op royal slayer (solo mode) |
| Flip 7 | Press-your-luck, first to 200 |
| Mordaunted | Moved to its own repository, [gieljl/mordaunted](https://github.com/Gieljl/mordaunted), played at `/mordaunted/`; the old `/yasatwar` address links there |
