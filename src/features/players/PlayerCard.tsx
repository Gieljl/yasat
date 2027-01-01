import { Box, ButtonBase, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { FaFire } from "react-icons/fa";
import { CARD_RED, INK, SERIF, onCardTheme } from "../../app/design";
import { t } from "../../app/language";
import { PokerChip } from "../../components/PokerChip";
import type { RankingRow } from "../game/gameResults";
import { PlayerStats } from "./PlayerScoreCard";
import { cardBackground, useCardLook } from "./cardLook";
import { textOn } from "./playerColors";
import type { player } from "./playersSlice";
import { pointsColor } from "./pointsColor";

const POINTS_COLORS = { success: "#1b6e3c", secondary: CARD_RED, default: INK };

interface Props {
  player: player;
  row: RankingRow;
  first: boolean;
  last: boolean;
  open: boolean;
  onToggle: () => void;
  showLastRound: boolean;
}

/** From the edge of the card to the chip, on all sides. The line lies halfway. */
const EDGE = 17;
/** How far a card lies over the one before it. */
const OVERLAP = 20;

/**
 * A player in the ranking of the new design: a playing card with the weighted
 * score on a poker chip, and a line along the edge, both in the color the
 * player chose. The next card lies over its lower edge. Tap for the stats.
 */
export function PlayerCard(props: Props) {
  const { player, row, first, last, open, onToggle, showLastRound } = props;
  const look = useCardLook();
  const hasStats = showLastRound || row.stats.length > 0;
  const chipSize = first ? 78 : 56;
  return (
    <ThemeProvider theme={onCardTheme}>
      <Box
        sx={{
          position: "relative",
          flexShrink: 0,
          background: cardBackground(look.fill, player.color),
          color: INK,
          fontFamily: SERIF,
          border: `1px solid ${INK}`,
          borderRadius: "16px",
          ...(!last && { mb: `-${OVERLAP}px`, pb: `${OVERLAP}px` }),
          "&::before": {
            content: '""',
            position: "absolute",
            inset: "6px",
            border: `2px solid ${look.line === "white" ? "#fff" : player.color}`,
            borderRadius: "10px",
            pointerEvents: "none",
          },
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
            // The line at the bottom is under the next card.
            pb: last || (open && hasStats) ? `${EDGE}px` : "11px",
            gap: 2,
            textAlign: "left",
            fontFamily: "inherit",
          }}
        >
          <Box
            sx={{
              flexShrink: 0,
              color: textOn(player.color),
              fontWeight: 900,
              lineHeight: 1,
              fontSize: chipSize * (String(row.weightedScore).length > 2 ? 0.34 : 0.45),
            }}
          >
            <PokerChip size={chipSize} color={player.color} notch="#fff">
              {row.weightedScore}
            </PokerChip>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: first ? 26 : 21, fontWeight: 700, lineHeight: 1.25 }}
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
