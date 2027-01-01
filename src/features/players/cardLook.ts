import { useSyncExternalStore } from "react";
import { darken, getContrastRatio, lighten } from "@mui/material/styles";
import { INK, type SchemeName } from "../../app/design";
import { isTestMode } from "../../app/testMode";
import { textOn } from "./playerColors";

/** How a player's card in the ranking shows the score and the player's color. */
export type CardDesign =
  | "box" // a block with the score in it
  | "slant" // the same, cut off at an angle
  | "chip" // the score on a poker chip
  | "mini" // the score on a small, tilted card
  | "letter" // the first letter of the name under the score, like the suit on a card
  | "letterCard" // that letter on a small card, as in the logo
  | "stripe" // along the left side
  | "marker" // a highlighter under the name
  | "edge"; // around the card

/** The card itself: white, or in the color of the player. */
export type CardFill = "white" | "soft" | "fade" | "full" | "dark";

/** How the new design looks. Test mode can change it, to try things out. */
export interface CardLook {
  scheme: SchemeName;
  design: CardDesign;
  fill: CardFill;
  /** The name in the color of the player, instead of black or white. */
  coloredName: boolean;
  /** The button for the next round. */
  addButton: "chip" | "card" | "text";
}

/** What the app uses. */
export const DEFAULT_LOOK: CardLook = {
  scheme: "black",
  design: "chip",
  fill: "soft",
  coloredName: false,
  addButton: "chip",
};

/** Changed until large, bold text in it reads well on the background. */
const readable = (color: string, background: string) => {
  const away = getContrastRatio(background, "#fff") > getContrastRatio(background, INK) ? lighten : darken;
  let result = color;
  for (let i = 0; i < 12 && getContrastRatio(result, background) < 3.5; i++) {
    result = away(result, 0.12);
  }
  return result;
};

/** The colors of one card. */
export function cardColors({ fill, coloredName }: CardLook, color: string) {
  const full = fill === "full";
  const soft = lighten(color, 0.68);
  /** What the text has to stand out against. */
  const base = full ? color : fill === "dark" ? darken(color, 0.68) : fill === "white" ? "#fff" : soft;
  const text = full ? textOn(color) : fill === "dark" ? "#fff" : INK;
  /** The color as text on the card. On itself it has nothing to stand out with. */
  const ink = full ? text : readable(color, base);
  return {
    background: fill === "fade" ? `linear-gradient(100deg, ${lighten(color, 0.3)}, ${soft} 45%, #fff)` : base,
    text,
    ink,
    name: coloredName ? ink : text,
    // The block, the chip and so on turn white on a card of their own color.
    paint: full ? "#fff" : color,
    onPaint: full ? INK : textOn(color),
    letterInk: readable(color, "#fff"),
    notch: full ? color : "#fff",
    /** Green and red points are not readable on these. */
    plain: full || fill === "dark",
  };
}

const KEY = "yasat-look";
const listeners = new Set<() => void>();

function saved(): CardLook {
  try {
    return { ...DEFAULT_LOOK, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULT_LOOK;
  }
}
let tried = saved();

/** For test mode. */
export function tryCardLook(look: CardLook) {
  tried = look;
  try {
    localStorage.setItem(KEY, JSON.stringify(look));
  } catch {
    // Without storage it lasts until the page closes.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useCardLook = (): CardLook =>
  useSyncExternalStore(subscribe, () => (isTestMode ? tried : DEFAULT_LOOK));
