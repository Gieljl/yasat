import { Box, ButtonBase, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { FaFire } from "react-icons/fa";
import { CARD_RED, INK, SERIF, onCardTheme } from "../../app/design";
import { t } from "../../app/language";
import type { RankingRow } from "../game/gameResults";
import { SUITS, colorOf } from "../play/engine/cards";
import { SuitIcon } from "../play/SuitIcon";
import { PlayerStats } from "./PlayerScoreCard";
import type { player } from "./playersSlice";
import { pointsColor } from "./pointsColor";

const POINTS_COLORS = { success: "#1b6e3c", secondary: CARD_RED, default: INK };

interface Props {
  player: player;
  row: RankingRow;
  /** Decides the suit, which stays with the player. */
  seat: number;
  first: boolean;
  last: boolean;
  open: boolean;
  onToggle: () => void;
  showLastRound: boolean;
}

/**
 * A player in the ranking of the new design: a playing card with the weighted
 * score in its corner. The next card lies over its lower edge. Tap for the stats.
 */
export function PlayerCard(props: Props) {
  const { player, row, seat, first, last, open, onToggle, showLastRound } = props;
  const suit = SUITS[seat % SUITS.length];
  const hasStats = showLastRound || row.stats.length > 0;
  return (
    <ThemeProvider theme={onCardTheme}>
      <Box
        sx={{
          position: "relative",
          flexShrink: 0,
          bgcolor: "#fff",
          color: INK,
          fontFamily: SERIF,
          border: `1px solid ${INK}`,
          borderRadius: "16px",
          mb: last ? 0 : "-20px",
          pb: last ? 0 : "20px",
        }}
      >
        <ButtonBase
          onClick={onToggle}
          aria-expanded={open}
          aria-label={t("{name}: score {score}, {points} points", {
            name: player.name,
            score: row.weightedScore,
            points: row.score,
          })}
          sx={{
            width: "100%",
            borderRadius: "16px",
            px: 2,
            py: first ? 2 : 1.5,
            gap: 1.5,
            textAlign: "left",
            fontFamily: "inherit",
          }}
        >
          <Box
            sx={{
              minWidth: first ? 74 : 54,
              color: colorOf({ suit }) === "red" ? CARD_RED : INK,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 0.5,
              fontSize: first ? 60 : 40,
              fontWeight: 900,
              lineHeight: 1,
            }}
          >
            {row.weightedScore}
            <SuitIcon suit={suit} size={first ? 26 : 19} color="currentColor" />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography
                noWrap
                sx={{ fontSize: first ? 26 : 21, fontWeight: 700, lineHeight: 1.25 }}
              >
                {player.name}
              </Typography>
              {/* The color the player chose. */}
              <Box
                sx={{
                  width: 12,
                  height: 16,
                  flexShrink: 0,
                  borderRadius: "3px",
                  bgcolor: player.color,
                  border: `1px solid ${INK}`,
                }}
              />
            </Box>
            {row.streak > 0 && (
              <Typography variant="body2" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                {row.streak > 1 && <FaFire size="13px" />}
                {t("Streak")} {row.streak}
              </Typography>
            )}
          </Box>
          <Box sx={{ textAlign: "right", lineHeight: 1.15, fontSize: 14 }}>
            <Box
              sx={{ fontSize: 25, fontWeight: 700, color: POINTS_COLORS[pointsColor(row.score)] }}
            >
              {row.score}
            </Box>
            {t("points")}
          </Box>
        </ButtonBase>
        {open && hasStats && (
          <Box sx={{ px: 2, pb: 1.5 }}>
            <PlayerStats row={row} showLastRound={showLastRound} />
          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}
