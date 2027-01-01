import { Avatar } from "@mui/material";
import { getContrastRatio } from "@mui/material/styles";
import { useIsNewDesign } from "../../app/design";
import { shortName } from "./shortName";

const DARK = "#212121";
const LIGHT = "#fff";

/** Black or white, whichever reads best on the color. */
const textOn = (color: string) =>
  /^#[\da-f]{3,8}$/i.test(color) &&
  getContrastRatio(color, LIGHT) < getContrastRatio(color, DARK)
    ? DARK
    : LIGHT;

/** A player at a glance: their color with their name in it, so no name is needed beside it. */
export function PlayerAvatar({
  name,
  color,
  size = 48,
}: {
  name: string;
  color: string;
  size?: number;
}) {
  const text = shortName(name);
  // The letters of the new design are wider.
  const room = useIsNewDesign() ? 1.25 : 1.45;
  return (
    <Avatar
      role="img"
      aria-label={name}
      title={name}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        color: textOn(color),
        bgcolor: color,
        // As large as the name allows.
        fontSize: size * Math.min(0.42, room / Math.max(1, text.length)),
        fontWeight: 700,
        letterSpacing: "-0.02em",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </Avatar>
  );
}
