import { getContrastRatio } from "@mui/material/styles";

/** The colors to pick from for a player. */
export const PLAYER_COLORS = [
  "#F44E3B",
  "#FE9200",
  "#FCDC00",
  "#6495ED",
  "#673AB7",
  "#F60AF2",
  "#37D67A",
  "#F47373",
  "#B3E1D8",
];

const DARK = "#212121";
const LIGHT = "#fff";

/** Black or white, whichever reads best on the color. */
export const textOn = (color: string) =>
  /^#[\da-f]{3,8}$/i.test(color) &&
  getContrastRatio(color, LIGHT) < getContrastRatio(color, DARK)
    ? DARK
    : LIGHT;

/** Colors are unique within a game. The picker of the classic design gives them in lower case. */
export const isColorTaken = (players: { color: string }[], color: string) =>
  players.some((p) => p.color.toLowerCase() === color.toLowerCase());
