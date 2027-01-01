import { Box, ButtonBase, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { FaFire } from "react-icons/fa";
import { CARD_RED, INK, SERIF, onCardTheme } from "../../app/design";
import { t } from "../../app/language";
import type { RankingRow } from "../game/gameResults";
import { PlayerStats } from "./PlayerScoreCard";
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

/**
 * A player in the ranking of the new design: a playing card with the weighted
 * score on the color the player chose. The next card lies over its lower edge.
 * Tap for the stats.
 */
export function PlayerCard(props: Props) {
  const { player, row, first, last, open, onToggle, showLastRound } = props;
  const side = first ? 104 : 84;
  const hasStats = showLastRound || row.stats.length > 0;
  return (
    <ThemeProvider theme={onCardTheme}>
      <Box
        sx={{
          position: "relative",
          flexShrink: 0,
          color: INK,
          fontFamily: SERIF,
          border: `1px solid ${INK}`,
          borderRadius: "16px",
          mb: last ? 0 : "-20px",
          pb: last ? 0 : "20px",
          // The color runs along the whole left side, also beside the stats.
          background: `linear-gradient(90deg, ${player.color} ${side - 1}px, ${INK} ${side - 1}px ${side}px, #fff ${side}px)`,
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
            pr: 2,
            py: first ? 3 : 1.75,
            gap: 2,
            textAlign: "left",
            fontFamily: "inherit",
          }}
        >
          <Box
            sx={{
              width: side,
              flexShrink: 0,
              color: textOn(player.color),
              textAlign: "center",
              fontSize: first ? 60 : 42,
              fontWeight: 900,
              lineHeight: 1,
            }}
          >
            {row.weightedScore}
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
          <Box sx={{ pl: `${side + 12}px`, pr: 1.5, pb: 1.5 }}>
            <PlayerStats row={row} showLastRound={showLastRound} />
          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}
