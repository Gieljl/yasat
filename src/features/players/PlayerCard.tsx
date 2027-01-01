import { Box, ButtonBase, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { FaFire } from "react-icons/fa";
import { CARD_RED, INK, SERIF, onCardTheme } from "../../app/design";
import { t } from "../../app/language";
import { PokerChip } from "../../components/PokerChip";
import type { RankingRow } from "../game/gameResults";
import { PlayerStats } from "./PlayerScoreCard";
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
 * score on a poker chip in the color the player chose. The `CardLook` says how
 * it is laid out. Tap for the stats.
 */
export function PlayerCard(props: Props) {
  const { player, row, first, last, open, onToggle, showLastRound } = props;
  const look = useCardLook();
  const { layout, border } = look;
  const { background, base, text, name, paint, onPaint, notch, plain } = cardColors(
    look,
    player.color
  );
  const grid = layout === "grid";
  const out = layout === "out";
  const stacked = !look.loose && !grid;
  const hasStats = showLastRound || row.stats.length > 0;
  const chipSize = grid ? 78 : first ? 86 : 64;

  const chip = (
    <Box
      sx={{
        flexShrink: 0,
        color: onPaint,
        fontWeight: 900,
        lineHeight: 1,
        fontSize: chipSize * (String(row.weightedScore).length > 2 ? 0.34 : 0.45),
        ...(out && { ml: `${-chipSize / 2}px` }),
      }}
    >
      <PokerChip size={chipSize} color={paint} notch={notch}>
        {row.weightedScore}
      </PokerChip>
    </Box>
  );
  const points = (
    <Box
      component="span"
      sx={{ fontWeight: 700, color: plain ? undefined : POINTS_COLORS[pointsColor(row.score)] }}
    >
      {row.score}
    </Box>
  );
  const streak = row.streak > 0 && (
    <Typography
      variant="body2"
      component="span"
      sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
    >
      {row.streak > 1 && <FaFire size="13px" />}
      {t("Streak")} {row.streak}
    </Typography>
  );
  const nameText = (
    <Typography
      noWrap
      sx={{
        maxWidth: "100%",
        fontSize: grid ? (player.name.length > 10 ? 17 : 21) : first ? 26 : 21,
        fontWeight: 700,
        lineHeight: 1.25,
        color: name,
      }}
    >
      {player.name}
    </Typography>
  );

  return (
    <ThemeProvider theme={onCardTheme}>
      <Box
        sx={{
          position: "relative",
          minWidth: 0,
          color: text,
          background,
          fontFamily: SERIF,
          border: `1px solid ${INK}`,
          borderRadius: "16px",
          ...(stacked && !last && { mb: "-20px", pb: "20px" }),
          // Room for the half of the largest chip that lies outside.
          ...(out && { ml: "43px" }),
          boxShadow: {
            none: undefined,
            line: undefined,
            // The color lies between two thin lines, so that a light one stands out too.
            band: `inset 0 0 0 7px ${paint}, inset 0 0 0 8px ${INK}`,
            double: `inset 0 0 0 4px ${paint}, inset 0 0 0 7px ${base}, inset 0 0 0 9px ${paint}`,
          }[border],
          ...(border === "line" && {
            "&::before": {
              content: '""',
              position: "absolute",
              inset: "6px",
              border: `2px solid ${paint}`,
              borderRadius: "10px",
              pointerEvents: "none",
            },
          }),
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
            py: grid ? 2 : 1.25,
            gap: grid ? 0.75 : 2,
            minHeight: first && !grid ? 112 : 78,
            fontFamily: "inherit",
            ...(grid && { flexDirection: "column", minHeight: 176 }),
            ...(out && { pl: 0 }),
          }}
        >
          {grid && (
            <>
              {chip}
              {nameText}
              <Box sx={{ fontSize: 14, lineHeight: 1.3, textAlign: "center" }}>
                <Box component="span" sx={{ fontSize: 18 }}>
                  {points}
                </Box>{" "}
                {t("points")}
                {streak && <Box>{streak}</Box>}
              </Box>
            </>
          )}
          {layout === "right" && (
            <>
              <Box sx={{ flex: 1, minWidth: 0, textAlign: "left", fontSize: 15, lineHeight: 1.3 }}>
                {nameText}
                <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, whiteSpace: "nowrap" }}>
                  <span>
                    <Box component="span" sx={{ fontSize: 19 }}>
                      {points}
                    </Box>{" "}
                    {t("points")}
                  </span>
                  {streak}
                </Box>
              </Box>
              {chip}
            </>
          )}
          {(layout === "left" || out) && (
            <>
              {chip}
              <Box sx={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                {nameText}
                {streak}
              </Box>
              <Box sx={{ textAlign: "right", lineHeight: 1.15, fontSize: 14 }}>
                <Box sx={{ fontSize: 25 }}>{points}</Box>
                {t("points")}
              </Box>
            </>
          )}
        </ButtonBase>
        {open && hasStats && (
          <Box
            sx={{
              position: "relative",
              mx: 2,
              mb: 2,
              // The stats have colors of their own.
              ...(plain && { p: 0.5, borderRadius: "10px", bgcolor: "#fff", color: INK }),
            }}
          >
            <PlayerStats row={row} showLastRound={showLastRound} />
          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}
