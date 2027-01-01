import { getContrastRatio } from "@mui/material/styles";
import { CARD_RED, INK } from "../../app/design";
import { cardBackground } from "./cardLook";
import { PLAYER_COLORS } from "./playerColors";

it.each(["white", "ivory", "cream", "light", "soft"] as const)("keeps %s cards readable", (fill) => {
  for (const color of PLAYER_COLORS) {
    const background = cardBackground(fill, color);
    expect(getContrastRatio(INK, background)).toBeGreaterThanOrEqual(7);
    // Large, bold numbers.
    expect(getContrastRatio(CARD_RED, background)).toBeGreaterThanOrEqual(3);
  }
});
