import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import type { Design } from '../../app/design';
import type { GameLength } from '../game/gameLength';
import type { Difficulty } from '../play/ai/botPolicy';
import type { player } from '../players/playersSlice';

export type ThemeChoice = 'system' | 'light' | 'dark';
export type TrackerView = 'classic' | 'new';
export type SavedPlayer = Omit<player, 'id'>;

/** What stays the same from game to game. Leaving a game does not touch it. */
export interface Settings {
  theme: ThemeChoice;
  design: Design;
  sound: boolean;
  lessMotion: boolean;
  /** The last choices for a game in the score tracker and against the bots. */
  tracker: { view: TrackerView; length: GameLength };
  bots: { count: number; difficulty: Difficulty; length: GameLength };
  /** Who played before, the last ones first. */
  savedPlayers: SavedPlayer[];
}

export const MAX_SAVED_PLAYERS = 20;

const initialState: Settings = {
  theme: 'dark',
  design: 'classic',
  sound: true,
  lessMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  tracker: { view: 'new', length: 'classic' },
  bots: { count: 2, difficulty: 'normal', length: 'bo10' },
  savedPlayers: [],
};

export const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    changeSettings: (state, action: PayloadAction<Partial<Omit<Settings, 'savedPlayers'>>>) => {
      Object.assign(state, action.payload);
    },
    savePlayers: (state, action: PayloadAction<SavedPlayer[]>) => {
      const playing = action.payload.map(({ name, color }) => ({ name, color }));
      const others = state.savedPlayers.filter((s) => !playing.some((p) => p.name === s.name));
      state.savedPlayers = [...playing, ...others].slice(0, MAX_SAVED_PLAYERS);
    },
    forgetPlayer: (state, action: PayloadAction<string>) => {
      state.savedPlayers = state.savedPlayers.filter((p) => p.name !== action.payload);
    },
  },
});

export const { changeSettings, savePlayers, forgetPlayer } = settingsSlice.actions;
export const selectSettings = (state: RootState) => state.settings;
export default settingsSlice.reducer;
