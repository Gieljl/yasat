import { Box, ButtonBase, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { FaFire } from "react-icons/fa";
import { CARD_RED, INK, SERIF, onCardTheme } from "../../app/design";
import { t } from "../../app/language";
import { PokerChip } from "../../components/PokerChip";
import type { RankingRow } from "../game/gameResults";
import { PlayerStats } from "./PlayerScoreCard";
import type { player } from "./playersSlice";
import { pointsColor } from "./pointsColor";

const POINTS_COLORS = { success: "#1b6e3c", secondary: CARD_RED, default: INK };

interface Props {
  player: player;
  row: RankingRow;
  last: boolean;
  open: boolean;
  onToggle: () => void;
  showLastRound: boolean;
}

/** From the edge of the card to what is on it. */
const EDGE = 17;
/** The height of the score and of the name next to it. */
const LINE = 36;
/** How far a card lies over the one before it. */
const OVERLAP = 20;

/**
 * A player in the ranking of the new design: a white playing card with the weighted
 * score in the corner, large enough to read from across the table, and a small
 * poker chip in the color the player chose. The chip has an outline, so that
 * light colors show on the card too.
 * All cards are the same size. The next one lies over its lower edge. Tap for the stats.
 */
export function PlayerCard(props: Props) {
  const { player, row, last, open, onToggle, showLastRound } = props;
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
          pb: `${OVERLAP}px`,
          ...(!last && { mb: `-${OVERLAP}px` }),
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
            p: `${EDGE}px`,
            pb: "11px",
            minHeight: 84,
            alignItems: "flex-start",
            gap: 2,
            textAlign: "left",
            fontFamily: "inherit",
          }}
        >
          <Box
            sx={{ flexShrink: 0, minWidth: 60, fontSize: 36, fontWeight: 900, lineHeight: `${LINE}px` }}
          >
            {row.weightedScore}
          </Box>
          <Box sx={{ mt: "5px", ml: "-4px", mr: "-6px" }}>
            <PokerChip size={26} color={player.color} notch="#fff" />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: 20, fontWeight: 700, lineHeight: `${LINE}px` }}
            >
              {player.name}
            </Typography>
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
          <Box sx={{ position: "relative", px: `${EDGE}px`, pb: 2 }}>
            <PlayerStats row={row} showLastRound={showLastRound} />
          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}
