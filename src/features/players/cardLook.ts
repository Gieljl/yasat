import { useSyncExternalStore } from "react";
import { darken, getContrastRatio, lighten } from "@mui/material/styles";
import { CARD_RED, INK } from "../../app/design";
import { isTestMode } from "../../app/testMode";
import { colorOf, type Suit } from "../play/engine/cards";
import { textOn } from "./playerColors";

/** Black, the red or black of the suit, or the color of the player. */
export type Ink = "ink" | "suit" | "player";

/** How a player's card in the ranking looks. Test mode can change it, to try things out. */
export interface CardLook {
  card: "white" | "edge" | "tint" | "full";
  number: Ink;
  icon: Ink;
  name: Ink;
  /** A large, pale suit behind the text. */
  bigSuit: boolean;
}

/** What the app uses. */
export const DEFAULT_LOOK: CardLook = {
  card: "white",
  number: "ink",
  icon: "player",
  name: "ink",
  bigSuit: true,
};

/** Darkened until large, bold text in it reads well on the background. */
const readable = (color: string, background: string) => {
  let result = color;
  for (let i = 0; i < 12 && getContrastRatio(result, background) < 3.5; i++) {
    result = darken(result, 0.12);
  }
  return result;
};

/** The colors of one card. */
export function cardColors(look: CardLook, color: string, suit: Suit) {
  if (look.card === "full") {
    const text = textOn(color);
    return { background: color, edge: INK, text, number: text, icon: text, name: text };
  }
  const background = look.card === "tint" ? lighten(color, 0.72) : "#fff";
  const suitColor = colorOf({ suit }) === "red" ? CARD_RED : INK;
  const text = (ink: Ink) =>
    ink === "ink" ? INK : ink === "suit" ? suitColor : readable(color, background);
  return {
    background,
    edge: look.card === "edge" ? color : INK,
    text: INK,
    number: text(look.number),
    // The icon keeps the exact color: it gets an outline instead.
    icon: look.icon === "player" ? color : text(look.icon),
    name: text(look.name),
  };
}

const KEY = "yasat-card-look";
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
