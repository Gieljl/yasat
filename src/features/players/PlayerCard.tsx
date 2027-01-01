import { Box, ButtonBase, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { FaFire } from "react-icons/fa";
import { CARD_RED, INK, SERIF, onCardTheme } from "../../app/design";
import { t } from "../../app/language";
import type { RankingRow } from "../game/gameResults";
import { PlayerStats } from "./PlayerScoreCard";
import { CardPaint, CardScore } from "./CardScore";
import { cardColors, useCardLook } from "./cardLook";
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
 * score and the color the player chose; the `CardLook` says where that goes.
 * The next card lies over its lower edge. Tap for the stats.
 */
export function PlayerCard(props: Props) {
  const { player, row, first, last, open, onToggle, showLastRound } = props;
  const look = useCardLook();
  const { design } = look;
  const { paint, onPaint, ink, background, text, name } = cardColors(look, player.color);
  const full = design === "full";
  const hasStats = showLastRound || row.stats.length > 0;
  return (
    <ThemeProvider theme={onCardTheme}>
      <Box
        sx={{
          position: "relative",
          flexShrink: 0,
          color: text,
          bgcolor: background,
          fontFamily: SERIF,
          border: `1px solid ${INK}`,
          borderRadius: "16px",
          mb: last ? 0 : "-20px",
          pb: last ? 0 : "20px",
          // The color lies between two thin lines, so that a light one stands out too.
          boxShadow:
            design === "edge" ? `inset 0 0 0 7px ${paint}, inset 0 0 0 8px ${INK}` : undefined,
        }}
      >
        <CardPaint design={design} paint={paint} large={first} />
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
            minHeight: first ? 112 : 72,
            py: 1,
            gap: 2,
            textAlign: "left",
            fontFamily: "inherit",
          }}
        >
          <CardScore
            {...{ design, paint, onPaint, ink }}
            score={row.weightedScore}
            letter={(Array.from(player.name.trim())[0] ?? "").toUpperCase()}
            large={first}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              noWrap
              sx={{
                fontSize: first ? 26 : 21,
                fontWeight: 700,
                lineHeight: 1.25,
                color: name,
                ...(design === "marker" && {
                  // As wide as the name.
                  display: "block",
                  width: "fit-content",
                  maxWidth: "100%",
                  boxSizing: "border-box",
                  px: 0.75,
                  ml: -0.75,
                  background: `linear-gradient(178deg, transparent 74%, ${paint} 76% 96%, transparent 98%)`,
                }),
              }}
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
              sx={{
                fontSize: 25,
                fontWeight: 700,
                color: full ? undefined : POINTS_COLORS[pointsColor(row.score)],
              }}
            >
              {row.score}
            </Box>
            {t("points")}
          </Box>
        </ButtonBase>
        {open && hasStats && (
          <Box
            sx={{
              position: "relative",
              ml: full ? 1.5 : first ? "116px" : "96px",
              mr: 1.5,
              mb: 1.5,
              // The stats have colors of their own.
              ...(full && { p: 0.5, borderRadius: "10px", bgcolor: "#fff", color: INK }),
            }}
          >
            <PlayerStats row={row} showLastRound={showLastRound} />
          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}
