import React from "react";
import { Box, Button, Chip, Stack, Toolbar } from "@mui/material";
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
import { useIsNewDesign } from "../../app/design";
import { Logo } from "../../components/Logo";
import { PlayerCard } from "./PlayerCard";
import { useCardLook } from "./cardLook";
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
  const isNew = useIsNewDesign();
  const { layout, loose } = useCardLook();
  const weights = useAppSelector(selectStatsWeight);
  const [showStats, setShowStats] = React.useState(false);
  const [showLastRound, setShowLastRound] = React.useState(false);
  /** The card that was tapped open, in the new design. */
  const [openCard, setOpenCard] = React.useState<number | null>(null);
  const roundsPlayed = Math.max(0, rounds.length - 1);
  const rows = rankPlayers(
    players.map((p) => p.id),
    rounds,
    weights
  );

  const toggleStats = () => {
    setShowStats(!showStats);
    setOpenCard(null);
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
          bgcolor: isNew ? "background.default" : "background.paper",
          ...(isNew && { pb: 1, borderBottom: 1, borderColor: "divider" }),
          color: "primary.main",
          "& > *": { flexShrink: 0 },
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {/* Without the logo there is room for both chips on a phone. */}
        {!showStats && openCard === null && <Logo size="small" />}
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
        {(showStats || openCard !== null) && (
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

      <Stack
        spacing={isNew ? 0 : 3}
        sx={{ mt: isNew ? "84px" : "70px", width: isNew ? "min(92%, 560px)" : "85%" }}
      >
        {top}
        {isNew && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: layout === "grid" ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)",
              gap: loose || layout === "grid" ? 1.25 : 0,
            }}
          >
            {rows.map((row, i) => (
              <PlayerCard
                key={row.playerId}
                player={players.find((p) => p.id === row.playerId)!}
                row={row}
                first={i === 0}
                last={i === rows.length - 1}
                open={showStats || openCard === row.playerId}
                onToggle={() => {
                  setShowStats(false);
                  setOpenCard(showStats || openCard === row.playerId ? null : row.playerId);
                }}
                showLastRound={showLastRound}
              />
            ))}
          </Box>
        )}
        {!isNew && rows.map((row) => (
          <PlayerScoreCard
            key={row.playerId}
            player={players.find((p) => p.id === row.playerId)!}
            row={row}
            showStats={showStats}
            showLastRound={showLastRound}
          />
        ))}
        {roundsPlayed === 0 && emptyText && (
          <Chip label={emptyText} variant="outlined" sx={{ alignSelf: "center", ...(isNew && { mt: 2 }) }} />
        )}
        <GameProgressIndicator roundsPlayed={roundsPlayed} length={length} />
        {/* Room for the bar at the bottom and the button that sticks out of it. */}
        <Toolbar sx={{ mb: 4 }} />
      </Stack>
    </>
  );
}
