import { useSyncExternalStore } from "react";
import { darken, getContrastRatio, lighten } from "@mui/material/styles";
import { INK } from "../../app/design";
import { isTestMode } from "../../app/testMode";
import { textOn } from "./playerColors";

/** Where the chip with the score lies. */
export type CardLayout =
  | "left"
  | "right"
  | "out" // half over the left edge of the card
  | "grid"; // on upright cards, two beside each other

/** An edge in the color of the player. */
export type CardBorder = "none" | "band" | "line" | "double";

/** The card itself: white, or in the color of the player. */
export type CardFill = "white" | "soft" | "fade" | "full" | "dark";

/** How the cards look. Test mode can change it, to try things out. */
export interface CardLook {
  layout: CardLayout;
  fill: CardFill;
  border: CardBorder;
  /** Apart from each other, instead of each one over the card before it. */
  loose: boolean;
  /** The name in the color of the player, instead of black or white. */
  coloredName: boolean;
}

/** What the app uses. */
export const DEFAULT_LOOK: CardLook = {
  layout: "left",
  fill: "white",
  border: "band",
  loose: false,
  coloredName: false,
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
    base,
    text,
    name: coloredName ? ink : text,
    // The chip and the edge turn white on a card of their own color.
    paint: full ? "#fff" : color,
    onPaint: full ? INK : textOn(color),
    notch: full ? color : "#fff",
    /** Green and red points are not readable on these. */
    plain: full || fill === "dark",
  };
}

const KEY = "yasat-card";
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
