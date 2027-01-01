import * as React from "react";
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Tooltip,
  Typography,
  Zoom,
} from "@mui/material";
import { GiDeathSkull, GiFist, GiPistolGun } from "react-icons/gi";
import { FaFire, FaSadCry } from "react-icons/fa";
import { useAppSelector } from "../../app/hooks";
import { t } from "../../app/language";
import { LONGEST_STREAK, type RankingRow, type StatCount } from "../game/gameResults";
import { selectStatsWeight } from "../stats/statsSlice";
import { PlayerAvatar } from "./PlayerAvatar";
import type { player } from "./playersSlice";
import { pointsColor } from "./pointsColor";

/** Stats that show as a picture instead of their name. */
const STAT_ICONS: Record<string, React.ReactElement> = {
  Death: <GiDeathSkull size="17px" />,
  Kill: <GiPistolGun size="20px" />,
  Own: <GiFist size="18px" />,
  Owned: <FaSadCry size="16px" />,
};

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

interface Props {
  player: player;
  row: RankingRow;
  showStats: boolean;
  /** Show the stats of the last round instead of the whole game. */
  showLastRound: boolean;
}

/** What a player did, as chips: in the whole game or in the last round. */
export function PlayerStats({ row, showLastRound }: Pick<Props, "row" | "showLastRound">) {
  const weights = useAppSelector(selectStatsWeight);
  const weightOf = (name: string) => weights.find((w) => w.statName === name)?.weight ?? 0;
  const { lastRound, streak } = row;
  const stats = showLastRound ? lastRound.stats : row.stats;
  const streakChange =
    streak > lastRound.previousStreak
      ? "+1"
      : streak === 0 && lastRound.previousStreak > 0
        ? t("Ended")
        : null;

  const tooltip = (title: string, child: React.ReactElement) => (
    <Tooltip
      title={title}
      arrow
      enterTouchDelay={50}
      leaveTouchDelay={5000}
      TransitionComponent={Zoom}
    >
      {child}
    </Tooltip>
  );

  const statChip = ({ name, count }: StatCount) => {
    const weight = weightOf(name);
    if (name === LONGEST_STREAK) {
      return (
        <React.Fragment key={name}>
          {tooltip(
            row.hasLongestStreak
              ? t("Longest Streak! This adds {weight} to your score.", { weight })
              : t("{count} is not the longest streak", { count }),
            <Chip
              icon={<FaFire size="14px" />}
              color={row.hasLongestStreak ? "success" : "default"}
              size="small"
              label={count}
              sx={{ ml: 1 }}
            />
          )}
        </React.Fragment>
      );
    }
    const icon = STAT_ICONS[name];
    return (
      <React.Fragment key={name}>
        {tooltip(
          `${count} * ${name} (${weight}) = ${count * weight}`,
          <Badge
            badgeContent={count}
            color={weight < 0 ? "secondary" : weight > 0 ? "success" : "primary"}
            sx={{ m: 1 }}
          >
            {name === "Yasat" ? (
              <Chip avatar={<Avatar src="../logo192.png" alt={name} />} size="small" />
            ) : icon ? (
              <Chip icon={icon} size="small" aria-label={name} />
            ) : (
              <Chip label={name} size="small" />
            )}
          </Badge>
        )}
      </React.Fragment>
    );
  };

  return (
    <>
      {showLastRound && (
        <>
          <Chip label={signed(lastRound.score)} size="small" />
          <Chip
            label={signed(lastRound.weightedScore)}
            size="small"
            color="primary"
            sx={{ ml: 1 }}
          />
          {streakChange && (
            <Chip
              icon={<FaFire size="14px" />}
              size="small"
              label={streakChange}
              sx={{ ml: 1 }}
            />
          )}
        </>
      )}
      {stats.map(statChip)}
    </>
  );
}

export function PlayerScoreCard({ player, row, showStats, showLastRound }: Props) {
  const { streak } = row;

  const value = (label: string, chip: React.ReactNode) => (
    <Stack alignItems="center" spacing={1}>
      <Typography sx={{ fontSize: 12 }} color="text.secondary">
        {label}
      </Typography>
      {chip}
    </Stack>
  );

  return (
    <Card elevation={2} sx={{ width: "100%" }}>
      <CardContent>
        <Stack
          direction="row"
          alignItems="center"
          spacing={2}
          divider={<Divider orientation="vertical" flexItem />}
        >
          <PlayerAvatar name={player.name} color={player.color} size={60} />
          {value(t("Points"), <Chip label={row.score} color={pointsColor(row.score)} />)}
          {value(t("Score"), <Chip label={row.weightedScore} color="primary" />)}
          {streak > 0 &&
            value(
              t("Streak"),
              <Chip icon={streak > 1 ? <FaFire size="17px" /> : undefined} label={streak} />
            )}
        </Stack>

        {showStats && (showLastRound || row.stats.length > 0) && (
          <>
            <Divider sx={{ mt: 2, mb: 1 }}>
              <Typography sx={{ fontSize: 10 }} color="text.secondary">
                {showLastRound ? t("Round breakdown") : t("Game stats")}
              </Typography>
            </Divider>
            <PlayerStats row={row} showLastRound={showLastRound} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
