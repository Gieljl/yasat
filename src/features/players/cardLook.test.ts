import { getContrastRatio } from "@mui/material/styles";
import { DEFAULT_LOOK, cardColors, type CardLook } from "./cardLook";
import { PLAYER_COLORS } from "./playerColors";

it.each(["white", "edge", "tint", "full"] as const)("keeps the text readable on a %s card", (card) => {
  const look: CardLook = { ...DEFAULT_LOOK, card, number: "player", name: "player" };
  for (const color of PLAYER_COLORS) {
    const { background, number, name } = cardColors(look, color, "hearts");
    expect(getContrastRatio(number, background)).toBeGreaterThanOrEqual(3);
    expect(getContrastRatio(name, background)).toBeGreaterThanOrEqual(3);
  }
});
