import { Badge } from "@mui/material";
import { PlayerAvatar } from "./PlayerAvatar";
import { pointsColor } from "./pointsColor";

interface Props {
  name: string;
  score: number;
  color: string;
}

/** The avatar of a player with their total on it. */
export function PlayerAvatarScore({ name, score, color }: Props) {
  const badge = pointsColor(score);
  return (
    <Badge
      showZero
      badgeContent={score}
      overlap="circular"
      color={badge === "default" ? "primary" : badge}
    >
      <PlayerAvatar name={name} color={color} />
    </Badge>
  );
}
