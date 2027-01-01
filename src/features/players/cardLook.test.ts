import { getContrastRatio } from "@mui/material/styles";
import { cardColors } from "./cardLook";
import { PLAYER_COLORS } from "./playerColors";

it.each([
  ["white", false],
  ["white", true],
  ["full", false],
  ["full", true],
])("keeps the text readable on a %s card (soft: %s)", (card, soft) => {
  const design = card === "full" ? "full" : "box";
  for (const color of PLAYER_COLORS) {
    const c = cardColors({ design, soft, coloredName: true }, color);
    expect(getContrastRatio(c.name, c.background)).toBeGreaterThanOrEqual(3);
    expect(getContrastRatio(c.onPaint, c.paint)).toBeGreaterThanOrEqual(3);
  }
});
