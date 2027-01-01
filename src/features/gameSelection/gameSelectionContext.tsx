import * as React from "react";
import { type Text } from "../../app/language";

export type ActiveGame = "yasat" | "regicide" | "flip7";

/**
 * Mordaunted has its own repository (gieljl/mordaunted) and site, served at
 * /mordaunted/ on the same domain. Only the old /yasatwar address sends
 * players there.
 */
export const MORDAUNTED_URL = "/mordaunted/";

/** The new Yasat site (jannie/), served at /new/ on the same domain. */
export const NEW_YASAT_URL = "/new/";

export interface GameDefinition {
  id: ActiveGame;
  label: string;
  /** Primary palette color in dark mode. */
  darkColor: string;
  /** Primary palette color in light mode: readable as text on white. */
  lightColor: string;
  /** Short marketing tagline shown in the switcher. */
  tagline: Text;
}

export const GAMES: Record<ActiveGame, GameDefinition> = {
  yasat: {
    id: "yasat",
    label: "Yasat",
    darkColor: "#7df3e1",
    lightColor: "#00796B",
    tagline: "The original card-game score tracker.",
  },
  regicide: {
    id: "regicide",
    label: "Regicide",
    darkColor: "#f37d83",
    lightColor: "#CD4B53",
    tagline: "Co-op royal slayer (solo mode).",
  },
  flip7: {
    id: "flip7",
    label: "Flip 7",
    darkColor: "#5fc4c1",
    lightColor: "#1B3A8A",
    tagline: "Press your luck — first to 200.",
  },
};

interface GameSelectionContextValue {
  activeGame: ActiveGame;
  setActiveGame: (game: ActiveGame) => void;
}

export const GameSelectionContext =
  React.createContext<GameSelectionContextValue>({
    activeGame: "yasat",
    setActiveGame: () => {},
  });

export function GameSelectionProvider({
  value,
  children,
}: {
  value: GameSelectionContextValue;
  children: React.ReactNode;
}) {
  return (
    <GameSelectionContext.Provider value={value}>
      {children}
    </GameSelectionContext.Provider>
  );
}

export function useGameSelection() {
  return React.useContext(GameSelectionContext);
}
