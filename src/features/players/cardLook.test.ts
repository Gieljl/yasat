import { getContrastRatio } from "@mui/material/styles";
import { DEFAULT_LOOK, cardColors } from "./cardLook";
import { PLAYER_COLORS } from "./playerColors";

it.each(["white", "soft", "full", "dark"] as const)("keeps the text readable on a %s card", (fill) => {
  for (const color of PLAYER_COLORS) {
    const c = cardColors({ ...DEFAULT_LOOK, fill, coloredName: true }, color);
    for (const text of [c.text, c.ink, c.name]) {
      expect(getContrastRatio(text, c.background)).toBeGreaterThanOrEqual(3);
    }
    expect(getContrastRatio(c.onPaint, c.paint)).toBeGreaterThanOrEqual(3);
  }
});
