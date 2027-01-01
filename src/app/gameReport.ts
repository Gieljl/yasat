/**
 * Tells the statistics server (server/) that a game begins and that it is
 * over, for the figures on /stats/. Watches the store, so the screens know
 * nothing of it. Sent are the kind of game, its length, rounds and playing
 * time, and in the score tracker the names of the players; no scores.
 * Without an address of a server, and in test mode, nothing is sent.
 */
import { nanoid, type AnyAction, type Middleware } from '@reduxjs/toolkit';
import { isGameLengthMet } from '../features/game/gameLength';
import { weightedScores } from '../features/game/gameResults';
import { goHome } from '../features/game/gameSlice';
import { setStartScores } from '../features/game/scoreSlice';
import { initGame } from '../features/play/playSlice';
import { selectPlayStandings } from '../features/play/standings';
import { selectStatsWeight } from '../features/stats/statsSlice';
import type { RootState } from './store';
import { isTestMode } from './testMode';

export const STATS_SERVER = (process.env.REACT_APP_STATS_SERVER ?? '').replace(/\/+$/, '');

/** A longer gap between two rounds counts as this: the game was put away. */
const MAX_GAP = 15 * 60 * 1000;
const STORAGE_KEY = 'yasat:game-report';

/** The game that is being played, as far as it has been followed. */
export interface Followed {
  id: string;
  startedAt: number;
  /** When the last round was entered. */
  lastAt: number;
  playMs: number;
  /** The most rounds it has had: a round that is undone for good still counts. */
  rounds: number;
  /** Its end has been reported. */
  over: boolean;
  game: { mode: 'tracker' | 'ai'; level?: string; length: string; players: number; names?: string[] };
}

export interface Report {
  id: string;
  mode: 'tracker' | 'ai';
  level?: string;
  length: string;
  players: number;
  names?: string[];
  ageMs: number;
  ended: boolean;
  rounds?: number;
  playMs?: number;
  won?: boolean;
}

export interface Outside {
  load(): Followed | null;
  save(followed: Followed | null): void;
  send(report: Report): void;
  now(): number;
}

const describe = (state: RootState): Followed['game'] =>
  state.game.type === 'play'
    ? {
        mode: 'ai',
        level: state.play.difficulty,
        length: state.play.length,
        players: state.play.seating.length,
      }
    : {
        mode: 'tracker',
        length: state.game.length,
        players: state.players.length,
        names: state.players.map((p) => p.name),
      };

function progress(state: RootState): { rounds: number; over: boolean; won?: boolean } {
  if (state.game.type === 'play') {
    const standings = selectPlayStandings(state);
    const rounds = state.play.roundHistory.length;
    return {
      rounds,
      over: isGameLengthMet(state.play.length, rounds, Math.max(0, ...standings.map((s) => s.weighted))),
      won: standings[0]?.id === state.play.humanId,
    };
  }
  const { past, present } = state.scores;
  const rounds = Math.max(0, past.length - 1);
  const weighted = weightedScores(
    state.players.map((p) => p.id),
    [...past, present],
    selectStatsWeight(state),
  );
  return { rounds, over: isGameLengthMet(state.game.length, rounds, Math.max(0, ...weighted.values())) };
}

export function createGameReporter(outside: Outside): Middleware<{}, any> {
  let followed = outside.load();
  const follow = (next: Followed | null) => {
    followed = next;
    outside.save(next);
  };

  const sendEnd = (f: Followed, won?: boolean) =>
    outside.send({
      id: f.id,
      ...f.game,
      ageMs: Math.max(0, outside.now() - f.startedAt),
      ended: true,
      rounds: f.rounds,
      playMs: f.playMs,
      ...(f.game.mode === 'ai' && won !== undefined ? { won } : {}),
    });

  /** The player leaves the game: an endless one is over then, any other was broken off. */
  const leave = (state: RootState | null) => {
    if (followed && !followed.over && followed.rounds > 0 && followed.game.length === 'classic') {
      sendEnd(followed, state ? progress(state).won : undefined);
    }
    follow(null);
  };

  const begin = (getState: () => RootState) => {
    const now = outside.now();
    const id = nanoid(16);
    follow({ id, startedAt: now, lastAt: now, playMs: 0, rounds: 0, over: false, game: describe(getState()) });
    // The start button sets the length of the game just after the start.
    queueMicrotask(() => {
      if (followed?.id !== id) return;
      follow({ ...followed, game: describe(getState()) });
      outside.send({ id, ...followed.game, ageMs: 0, ended: false });
    });
  };

  return (store) => (next) => (action: AnyAction) => {
    const before: RootState = store.getState();
    const result = next(action);
    try {
      const state: RootState = store.getState();
      if (setStartScores.match(action) || initGame.match(action)) {
        // "Play again" goes from one game to the next. Against bots the old one is still there before the action.
        leave(initGame.match(action) ? before : null);
        begin(store.getState);
      } else if (goHome.match(action)) {
        if (followed) leave(before);
      } else if (followed && !followed.over && state !== before) {
        const sameRounds =
          state.scores === before.scores && state.play.roundHistory === before.play.roundHistory;
        if (sameRounds) return result;
        const { rounds, over, won } = progress(state);
        if (rounds <= followed.rounds) return result;
        const now = outside.now();
        const gap = Math.max(0, now - followed.lastAt);
        const updated = {
          ...followed,
          rounds,
          lastAt: now,
          playMs: followed.playMs + Math.min(gap, MAX_GAP),
          over,
        };
        follow(updated);
        if (over) sendEnd(updated, won);
      }
    } catch (error) {
      // Statistics never get in the way of a game.
      console.error('Statistics failed', error);
    }
    return result;
  };
}

const browser: Outside = {
  load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    } catch {
      return null;
    }
  },
  save(followed) {
    try {
      if (followed) localStorage.setItem(STORAGE_KEY, JSON.stringify(followed));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* no storage: followed until a reload */
    }
  },
  send(report) {
    // No connection: this game is not counted, or only when it is over.
    fetch(`${STATS_SERVER}/stats/game`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
      keepalive: true,
    }).catch(() => undefined);
  },
  now: () => Date.now(),
};

export const gameReporter: Middleware<{}, any>[] =
  STATS_SERVER && !isTestMode ? [createGameReporter(browser)] : [];
