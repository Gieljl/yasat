import { useSyncExternalStore } from "react";
import { darken, getContrastRatio, lighten } from "@mui/material/styles";
import { INK } from "../../app/design";
import { isTestMode } from "../../app/testMode";
import { textOn } from "./playerColors";

/** Where a player's card in the ranking has the color of the player. */
export type CardDesign =
  | "box" // a block with the score in it
  | "slant" // the same, cut off at an angle
  | "chip" // the score on a poker chip
  | "mini" // the score on a small, tilted card
  | "letter" // the first letter of the name under the score, like the suit on a card
  | "letterCard" // that letter on a small card, as in the logo
  | "stripe" // along the left side
  | "marker" // a highlighter under the name
  | "edge" // around the card
  | "full"; // the whole card

/** How the cards look. Test mode can change it, to try things out. */
export interface CardLook {
  design: CardDesign;
  /** A light shade instead of the color itself. */
  soft: boolean;
  /** The name in the color of the player, instead of black. */
  coloredName: boolean;
}

/** What the app uses. */
export const DEFAULT_LOOK: CardLook = { design: "box", soft: false, coloredName: false };

/** Darkened until large, bold text in it reads well on the background. */
const readable = (color: string, background: string) => {
  let result = color;
  for (let i = 0; i < 12 && getContrastRatio(result, background) < 3.5; i++) {
    result = darken(result, 0.12);
  }
  return result;
};

/** The colors of one card. */
export function cardColors({ design, soft, coloredName }: CardLook, color: string) {
  const paint = soft ? lighten(color, 0.6) : color;
  const onPaint = soft ? INK : textOn(color);
  const full = design === "full";
  const background = full ? paint : "#fff";
  const text = full ? onPaint : INK;
  // On its own color a name has nothing to stand out with.
  const name = coloredName && (!full || soft) ? readable(color, background) : text;
  /** The color as text on white. */
  const ink = readable(paint, "#fff");
  return { paint, onPaint, ink, background, text, name };
}

const KEY = "yasat-card-design";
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
