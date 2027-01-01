import { Box, ButtonBase, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { FaFire } from "react-icons/fa";
import { CARD_RED, INK, SERIF, onCardTheme } from "../../app/design";
import { t } from "../../app/language";
import type { RankingRow } from "../game/gameResults";
import { SUITS } from "../play/engine/cards";
import { SuitIcon } from "../play/SuitIcon";
import { PlayerStats } from "./PlayerScoreCard";
import { cardColors, useCardLook } from "./cardLook";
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
 * score and a suit in its corner. What has the color of the player is up to
 * the `CardLook`. The next card lies over its lower edge. Tap for the stats.
 */
export function PlayerCard(props: Props) {
  const { player, row, seat, first, last, open, onToggle, showLastRound } = props;
  const look = useCardLook();
  const suit = SUITS[seat % SUITS.length];
  const colors = cardColors(look, player.color, suit);
  const thick = look.card === "edge";
  const hasStats = showLastRound || row.stats.length > 0;
  return (
    <ThemeProvider theme={onCardTheme}>
      <Box
        sx={{
          position: "relative",
          flexShrink: 0,
          color: colors.text,
          bgcolor: colors.background,
          fontFamily: SERIF,
          // The color lies between two thin lines, so that a light one stands out too.
          border: `1px solid ${INK}`,
          boxShadow: thick ? `inset 0 0 0 6px ${colors.edge}, inset 0 0 0 7px ${INK}` : undefined,
          borderRadius: "16px",
          mb: last ? 0 : "-20px",
          pb: last ? 0 : "20px",
        }}
      >
        {look.bigSuit && (
          // Cut off at the edges of the card.
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              overflow: "hidden",
              borderRadius: "15px",
              opacity: look.card === "full" ? 0.13 : 0.22,
              pointerEvents: "none",
              "& svg": { position: "absolute", right: 64, top: first ? -10 : -14 },
            }}
          >
            <SuitIcon suit={suit} size={first ? 150 : 110} color={colors.icon} />
          </Box>
        )}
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
              minWidth: first ? 78 : 58,
              color: colors.number,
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
            <SuitIcon
              suit={suit}
              size={first ? 30 : 22}
              color={colors.icon}
              outline={look.icon === "player" && look.card !== "full" ? INK : undefined}
            />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: first ? 26 : 21, fontWeight: 700, lineHeight: 1.25, color: colors.name }}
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
                color: look.card === "full" ? undefined : POINTS_COLORS[pointsColor(row.score)],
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
              mx: 1.5,
              mb: 1.5,
              p: 0.5,
              borderRadius: "10px",
              // The stats have colors of their own.
              ...(look.card === "full" && { bgcolor: "#fff", color: INK }),
            }}
          >
            <PlayerStats row={row} showLastRound={showLastRound} />
          </Box>
        )}
      </Box>
    </ThemeProvider>
  );
}
