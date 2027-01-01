/**
 * A game of the score tracker that is on more than one device. While `share`
 * is set the game is that of the server: a change goes there (shareSession.ts)
 * and comes back to every device as `gameReceived`, which replaces the players
 * and scores in the store. The screens keep reading those.
 */
import { createSlice, type PayloadAction, type Reducer } from '@reduxjs/toolkit';
import type { StateWithHistory } from 'redux-undo';
import type { Access, SharedGame, SharedWeight } from '../../../server/src/sharedGame';
import type { RootState } from '../../app/store';
import type { ScoreState } from '../game/scoreSlice';

export interface Share {
  code: string;
  /** The device that shared the game has the key to it. */
  key: string | null;
  /** The game has come in at least once. */
  joined: boolean;
  /** The player this device enters points for. */
  you: number | 'nobody' | null;
  access: Access;
  /** The points that are in for the next round, and who says to have called Yasat. */
  draft: SharedGame['draft'];
  weights: SharedWeight[] | null;
  /** Players that have a device of their own. */
  taken: number[];
  devices: number;
  online: boolean;
  /** The sharing has stopped. Another device keeps showing the last scores. */
  ended: boolean;
}

export interface Received {
  game: SharedGame;
  taken: number[];
  devices: number;
}

const initialState = null as Share | null;

export const shareSlice = createSlice({
  name: 'share',
  initialState,
  reducers: {
    shareStarted: (_, { payload }: PayloadAction<{ code: string; key: string | null }>): Share => ({
      ...payload,
      joined: false,
      you: null,
      access: 'view',
      draft: { hands: {}, caller: null },
      weights: null,
      taken: [],
      devices: 1,
      online: false,
      ended: false,
    }),
    gameReceived: (state, { payload }: PayloadAction<Received>) => {
      if (!state) return;
      const { game, taken, devices } = payload;
      Object.assign(state, {
        joined: true,
        online: true,
        access: game.access,
        draft: game.draft,
        weights: game.weights,
        taken,
        devices,
      });
    },
    onlineChanged: (state, { payload }: PayloadAction<boolean>) => {
      if (state) state.online = payload;
    },
    youChosen: (state, { payload }: PayloadAction<Share['you']>) => {
      if (state) state.you = payload;
    },
    /** The server does not have the game (any more). */
    shareGone: (state) => {
      // For the device that shared it, it is an ordinary game again.
      if (!state || state.key !== null) return null;
      state.ended = true;
      state.online = false;
    },
    shareLeft: () => null,
  },
});

export const { shareStarted, gameReceived, onlineChanged, youChosen, shareGone, shareLeft } =
  shareSlice.actions;

/** Puts the rounds of a shared game in the history of the scores, as if they were played here. */
export const withSharedRounds =
  (scores: Reducer<StateWithHistory<ScoreState>>): Reducer<StateWithHistory<ScoreState>> =>
  (state, action) => {
    if (!state || !gameReceived.match(action)) return scores(state, action);
    const { rounds, undone } = action.payload.game;
    const states = rounds.map((playerscores) => ({ playerscores }));
    const present = states[states.length - 1];
    // The first state of a game is from before it had players.
    const past = [{ playerscores: [] }, ...states.slice(0, -1)];
    return {
      ...state,
      past,
      present,
      future: undone.map((playerscores) => ({ playerscores })),
      _latestUnfiltered: present,
      index: past.length,
      limit: past.length + 1 + undone.length,
    };
  };

export const selectShare = (state: RootState) => state.share;

/** This device looks at, or plays in, the game of another one. */
export const isGuest = (share: Share | null | undefined): boolean => !!share && share.key === null;

/** What this device may do with the scores. */
export function rightsOf(share: Share | null): { enterAll: boolean; enterOwn: boolean; manage: boolean } {
  if (!share) return { enterAll: true, enterOwn: false, manage: true };
  const host = share.key !== null;
  return {
    manage: host,
    enterAll: host || (!share.ended && share.access === 'all'),
    enterOwn: !host && !share.ended && share.access === 'own',
  };
}

export default shareSlice.reducer;
