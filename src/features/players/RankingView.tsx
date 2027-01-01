import React from "react";
import { Button, Chip, Stack, Toolbar, useTheme } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import { closeSnackbar, enqueueSnackbar } from "notistack";
import { useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import type { GameLength } from "../game/gameLength";
import { GameProgressIndicator } from "../game/GameProgressIndicator";
import { rankPlayers } from "../game/gameResults";
import type { ScoreState } from "../game/scoreSlice";
import { selectStatsWeight } from "../stats/statsSlice";
import logo from "../../yasa7.png";
import logolight from "../../yasa7_light.png";
import { PlayerScoreCard } from "./PlayerScoreCard";
import type { player } from "./playersSlice";

interface Props {
  players: player[];
  /** The state before the first round and after each round. */
  rounds: ScoreState[];
  length: GameLength;
  /** Buttons in the bar at the top. */
  actions: React.ReactNode;
  /** Above the cards. */
  top?: React.ReactNode;
  /** Below the cards, while nothing has been played. */
  emptyText?: string;
}

/** The ranking by weighted score, of the score tracker and of a game against the bots. */
export function RankingView({ players, rounds, length, actions, top, emptyText }: Props) {
  const theme = useTheme();
  const weights = useAppSelector(selectStatsWeight);
  const [showStats, setShowStats] = React.useState(false);
  const [showLastRound, setShowLastRound] = React.useState(false);
  const roundsPlayed = Math.max(0, rounds.length - 1);
  const rows = rankPlayers(
    players.map((p) => p.id),
    rounds,
    weights
  );

  const toggleStats = () => {
    setShowStats(!showStats);
    if (showStats) return;
    enqueueSnackbar(t("Tap statistics to show weight and score."), {
      variant: "info",
      action: (key) => (
        <Button color="inherit" onClick={() => closeSnackbar(key)}>
          {t("close")}
        </Button>
      ),
    });
  };
  const toggleLastRound = () => setShowLastRound(!showLastRound);

  return (
    <>
      <Stack
        direction="row"
        alignItems="center"
        sx={{
          position: "fixed",
          zIndex: 2,
          width: "100%",
          boxSizing: "border-box",
          pt: 1,
          overflowX: "auto",
          overflowY: "hidden",
          bgcolor: "background.paper",
          color: "primary.main",
          "& > *": { flexShrink: 0 },
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {/* Without the logo there is room for both chips on a phone. */}
        {!showStats && (
          <img
            src={theme.palette.mode === "light" ? logolight : logo}
            className="App-logo-small"
            alt="logo"
          />
        )}
        {actions}
        <Chip
          label={t("Stats")}
          icon={showStats ? <CheckIcon /> : undefined}
          variant={showStats ? "filled" : "outlined"}
          color="primary"
          onClick={toggleStats}
          disabled={roundsPlayed === 0}
          sx={{ ml: 1 }}
        />
        {showStats && (
          <Chip
            label={showLastRound ? t("Round") : t("Game")}
            color="primary"
            sx={{ mx: 1 }}
            deleteIcon={<ArrowDropDownIcon />}
            onDelete={toggleLastRound}
            onClick={toggleLastRound}
            disabled={roundsPlayed === 0}
          />
        )}
      </Stack>

      <Stack spacing={3} sx={{ mt: "70px", width: "85%" }}>
        {top}
        {rows.map((row) => (
          <PlayerScoreCard
            key={row.playerId}
            player={players.find((p) => p.id === row.playerId)!}
            row={row}
            showStats={showStats}
            showLastRound={showLastRound}
          />
        ))}
        {roundsPlayed === 0 && emptyText && (
          <Chip label={emptyText} variant="outlined" sx={{ alignSelf: "center" }} />
        )}
        <GameProgressIndicator roundsPlayed={roundsPlayed} length={length} />
        {/* Room for the bar at the bottom and the button that sticks out of it. */}
        <Toolbar sx={{ mb: 4 }} />
      </Stack>
    </>
  );
}
