import { useSyncExternalStore } from "react";
import { lighten } from "@mui/material/styles";
import { CREAM } from "../../app/design";
import { isTestMode } from "../../app/testMode";

/** The colors of a player's card in the ranking. Test mode can change them, to try things out. */
export interface CardLook {
  /** Ivory and cream are the yellow of the buttons; the others have the color of the player. */
  fill: "white" | "ivory" | "cream" | "light" | "soft" | "fade";
  line: "player" | "white";
}

/** What the app uses. */
export const DEFAULT_LOOK: CardLook = { fill: "white", line: "player" };

/** The background of the card. All are light, so that the text can stay black. */
export const cardBackground = (fill: CardLook["fill"], color: string): string =>
  ({
    white: "#fff",
    ivory: lighten(CREAM, 0.55),
    cream: CREAM,
    light: lighten(color, 0.82),
    soft: lighten(color, 0.66),
    fade: `linear-gradient(100deg, ${lighten(color, 0.5)}, ${lighten(color, 0.85)} 60%, #fff)`,
  })[fill];

const KEY = "yasat-card-color";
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
