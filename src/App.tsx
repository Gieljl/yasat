import React from "react";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { StatsFullScreenDialog } from "./features/stats/StatsDialog";
import { ScoreEntryDialog } from "./features/rounds/scoreEntryDialog";
import Box from "@mui/material/Box";
import "./App.css";
import {
  IconButton,
  Stack,
  styled,
  useMediaQuery,
} from "@mui/material";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Menu from "./features/menu/menu";
import { PlayerRanking } from "./features/players/Ranking";
import { GameCreator } from "./features/game/GameCreator";
import { HomePage } from "./features/game/HomePage";
import { PlayCreator } from "./features/play/PlayCreator";
import { PlayTable } from "./features/play/PlayTable";
import { PlayPlayerRanking } from "./features/play/PlayPlayerRanking";
import { useSelector } from "react-redux";
import { RootState } from "./app/store";
import ScoresHistoryNew from "./features/rounds/ScoresHistoryNew";
import {
  SnackbarProvider,
  MaterialDesignContent,
} from "notistack";
import UndoIcon from "@mui/icons-material/Undo";
import RedoIcon from "@mui/icons-material/Redo";
import { useAppDispatch, useAppSelector } from "./app/hooks";
import { PERSIST_KEY, isTestMode } from "./app/testMode";
import { selectScoreState } from "./features/game/scoreSlice";
import { selectGameLength } from "./features/game/gameSlice";
import { isGameLengthMet } from "./features/game/gameLength";
import { selectSettings } from "./features/settings/settingsSlice";
import { selectPlayers } from "./features/players/playersSlice";
import { selectStatsWeight } from "./features/stats/statsSlice";
import { weightedScores } from "./features/game/gameResults";
import { enqueueSnackbar } from "notistack";
import { Logo } from "./components/Logo";
import { barColor, newDesignTheme, tableCloth, useIsNewDesign } from "./app/design";
import ServiceWorkerWrapper from "./serviceworkerWrapper";
import { ErrorBoundary } from "react-error-boundary";
import { RegicideProvider, useRegicide } from "./features/regicide/RegicideContext";
import { Flip7Provider, useFlip7 } from "./features/flip7/Flip7Context";
import {
  ActiveGame,
  GAMES,
  GameSelectionProvider,
  MORDAUNTED_URL,
  useGameSelection,
} from "./features/gameSelection/gameSelectionContext";
import { t, useLanguage } from "./app/language";
import { JoinFromLink } from "./features/share/JoinDialog";
import { ShareBar } from "./features/share/ShareBar";
import { redoRound, undoRound, useShareSession } from "./features/share/shareSession";
import { rightsOf, selectShare } from "./features/share/shareSlice";

/** The panel of the test version (/test/), loaded only there. */
const TestLab = React.lazy(() => import("./features/testlab/TestLab"));

/** Games with a screen of their own, loaded when they are opened. */
const RegicideGame = React.lazy(() => import("./features/regicide/RegicideGame"));
const Flip7Game = React.lazy(() => import("./features/flip7/Flip7Game"));

/** The old address of Mordaunted (now its own site at /mordaunted/): the app forwards it. */
const isOldMordauntedPath = () =>
  window.location.pathname.replace(/\/+$/, "") === "/yasatwar";

/** Undo and redo, on either side of the + button. */
const historyButton = {
  position: "absolute",
  zIndex: 2,
  top: -15,
  mx: "auto",
  width: 45,
  height: 45,
  bgcolor: "#585858",
  "&:disabled, &:hover, &:active, &:focus": { bgcolor: "#585858" },
};

/** In the new design they lie in the bar. */
const flatHistoryButton = {
  top: 9,
  bgcolor: "transparent",
  "&:disabled": { bgcolor: "transparent", color: "rgba(255,255,255,.35)" },
  "&:hover, &:active, &:focus": { bgcolor: "rgba(255,255,255,.1)" },
};

function App() {
  const regicide = useRegicide();
  const { lessMotion } = useAppSelector(selectSettings);
  const flip7 = useFlip7();
  const { activeGame, setActiveGame } = useGameSelection();
  const gameStatus = useSelector((state: RootState) => state.game.status);
  const gameView = useSelector((state: RootState) => state.game.view);
  const gameType = useSelector((state: RootState) => state.game.type);
  const dispatch = useAppDispatch();
  useShareSession();
  const share = useAppSelector(selectShare);
  const offline = share !== null && !share.online;
  const scoreState = useAppSelector(selectScoreState);
  const gameLength = useAppSelector(selectGameLength);
  const trackerPlayers = useAppSelector(selectPlayers);
  const statsWeights = useAppSelector(selectStatsWeight);
  const isNew = useIsNewDesign();

  // Score tracker: when the configured game length is reached, show
  // a one-time toast when the threshold transitions from not-met to met.
  const isScoreTracker =
    gameStatus === "started" && gameType !== "play" && gameView !== "play";
  const trackerRoundsPlayed = Math.max(0, scoreState.past.length - 1);
  const trackerHighestWeighted = React.useMemo(() => {
    if (!isScoreTracker) return 0;
    const rounds = [
      ...scoreState.past,
      { playerscores: [...scoreState.present.playerscores] },
    ];
    const scores = weightedScores(
      trackerPlayers.map((player) => player.id),
      rounds,
      statsWeights,
    );
    return Math.max(0, ...scores.values());
  }, [
    isScoreTracker,
    scoreState.past,
    scoreState.present,
    trackerPlayers,
    statsWeights,
  ]);
  const trackerGameOver =
    isScoreTracker &&
    isGameLengthMet(gameLength, trackerRoundsPlayed, trackerHighestWeighted);
  const trackerNotifiedRef = React.useRef(false);
  React.useEffect(() => {
    if (!isScoreTracker) {
      trackerNotifiedRef.current = false;
      return;
    }
    if (trackerGameOver && !trackerNotifiedRef.current) {
      trackerNotifiedRef.current = true;
      enqueueSnackbar(
        t("Game length reached. Score entry disabled — review stats."),
        { variant: "info", autoHideDuration: 6000 },
      );
    }
    if (!trackerGameOver) {
      trackerNotifiedRef.current = false;
    }
  }, [isScoreTracker, trackerGameOver]);

  // Safety net: if the persisted state somehow lands in a combination that
  // renders nothing (e.g. after a data-shape change that our migration missed),
  // clear local storage and reload so the user sees the fresh home screen.
  const validRender =
    gameStatus === "home" ||
    (gameStatus === "new" &&
      (gameType === "unranked" || gameType === "play")) ||
    (gameStatus === "started" &&
      (gameView === "classic" || gameView === "new" || gameView === "play"));

  React.useEffect(() => {
    if (!validRender) {
      try {
        localStorage.removeItem(`persist:${PERSIST_KEY}`);
      } catch {
        /* ignore */
      }
      window.location.reload();
    }
  }, [validRender]);

  return (
    <Stack
      // A new screen starts at the top, not where the last one was scrolled to.
      key={gameStatus}
      direction="column"
      alignItems="center"
      className={lessMotion ? "less-motion" : undefined}
      sx={[
        {
          height: "100dvh",
          overflowY: "auto",
          bgcolor: "background.default",
          color: "text.primary",
        },
        tableCloth,
      ]}
    >
      <ServiceWorkerWrapper />
      <JoinFromLink />
      {isTestMode && (
        <React.Suspense fallback={null}>
          <TestLab />
        </React.Suspense>
      )}
      <React.Suspense fallback={null}>
      {regicide.open && (
        <RegicideGame
          onExit={() => {
            regicide.setOpen(false);
            setActiveGame("yasat");
          }}
        />
      )}
      {flip7.open && (
        <Flip7Game
          onExit={() => {
            flip7.setOpen(false);
            setActiveGame("yasat");
          }}
        />
      )}
      </React.Suspense>
      {gameStatus === "started" && gameView === "classic" && (
        <Logo size="medium" />
      )}

      {gameStatus === "home" && <HomePage />}

      {gameStatus === "new" && gameType === "unranked" && <GameCreator />}
      {gameStatus === "new" && gameType === "play" && <PlayCreator />}

      {gameStatus === "started" && gameView === "classic" && (
        <ScoresHistoryNew />
      )}
      {/* The ranking shows it itself, under the round. */}
      {share && isScoreTracker && gameView === "classic" && (
        // Clear of the bar at the bottom.
        <Box sx={{ flexShrink: 0, width: "100%", textAlign: "center", pt: 1, pb: 14 }}>
          <ShareBar />
        </Box>
      )}

      <ErrorBoundary fallback={<div>{t("Something went wrong")}</div>}>
        {gameStatus === "started" && gameView === "new" && gameType !== "play" && <PlayerRanking />}
        {gameStatus === "started" && gameView === "new" && gameType === "play" && <PlayPlayerRanking />}
        {gameStatus === "started" && gameView === "play" && <PlayTable />}
      </ErrorBoundary>

      <AppBar
        position="fixed"
        sx={{
          background: barColor,
          color: "primary.light",
          top: "auto",
          bottom: 0,
        }}
      >
        <Toolbar sx={isNew ? { "&&": { minHeight: 64 } } : undefined}>
          <Menu />
          
          {gameView !== "play" && gameType !== "play" && (
            <ScoreEntryDialog disabled={trackerGameOver} />
          )}
          <Box sx={{ flexGrow: 1 }} />
          {gameStatus === "started" && gameView !== "play" && gameType !== "play" && (
            <>
              {rightsOf(share).enterAll && (
              <>
              <IconButton
                aria-label={t("Undo")}
                disabled={offline || scoreState.past.length < 2}
                onClick={() => dispatch(undoRound())}
                color={isNew ? "inherit" : "secondary"}
                sx={{ ...historyButton, ...(isNew && flatHistoryButton), left: isNew ? -140 : -110, right: 0 }}
              >
                <UndoIcon />
              </IconButton>

              <IconButton
                aria-label={t("Redo")}
                disabled={offline || scoreState.future.length === 0}
                onClick={() => dispatch(redoRound())}
                color={isNew ? "inherit" : "secondary"}
                sx={{ ...historyButton, ...(isNew && flatHistoryButton), left: 0, right: isNew ? -140 : -110 }}
              >
                <RedoIcon />
              </IconButton>
              </>
              )}

              {gameView === "classic" && <StatsFullScreenDialog />}
            </>
          )}
        </Toolbar>
      </AppBar>
    </Stack>
  );
}

export default function ToggleColorMode() {
  // Renders the whole app again when the language changes: see app/language.ts.
  useLanguage();
  const settings = useAppSelector(selectSettings);
  const systemIsDark = useMediaQuery("(prefers-color-scheme: dark)", { noSsr: true });
  const mode =
    settings.theme === "system" ? (systemIsDark ? "dark" : "light") : settings.theme;
  const [activeGame, setActiveGame] = React.useState<ActiveGame>("yasat");
  React.useEffect(() => {
    // The service worker may still answer these with this app: send them on.
    if (isOldMordauntedPath()) window.location.replace(MORDAUNTED_URL);
  }, []);
  const gameSelection = React.useMemo(
    () => ({ activeGame, setActiveGame }),
    [activeGame, setActiveGame]
  );
  // Different colors for light and dark mode
  const theme = React.useMemo(() => {
    const def = GAMES[activeGame];
    // Regicide is drawn for a dark background.
    const shown = activeGame === "regicide" ? "dark" : mode;
    const motion = settings.lessMotion && { transitions: { create: () => "none" } };
    if (settings.design === "new" && activeGame === "yasat") {
      return newDesignTheme(shown, { ...motion });
    }
    return createTheme({
      palette: {
        mode: shown,
        primary: {
          main: shown === "light" ? def.lightColor : def.darkColor,
          // The bright one, for the dark bars of both modes.
          light: def.darkColor,
        },
        secondary: { main: "#f50057" },
      },
      ...motion,
    });
  }, [mode, activeGame, settings.lessMotion, settings.design]);

  // Customized Material Design Snackbar

  const snackbarColor = theme.palette.primary.light;
  const StyledMaterialDesignContent = styled(MaterialDesignContent)(() => ({
    "&.notistack-MuiContent-info": {
      backgroundColor: snackbarColor,
      color: "#424242",
    },
  }));

  return (
    <ThemeProvider theme={theme}>
      <SnackbarProvider
        maxSnack={1}
        classes={{ containerRoot: "above-bottom-bar" }}
        Components={{
          info: StyledMaterialDesignContent,
        }}
      >
        <GameSelectionProvider value={gameSelection}>
          <RegicideProvider>
            <Flip7Provider>
              <App />
            </Flip7Provider>
          </RegicideProvider>
        </GameSelectionProvider>
      </SnackbarProvider>
    </ThemeProvider>
  );
}

