import { combineReducers, configureStore } from '@reduxjs/toolkit';
import undoable, { ActionCreators } from 'redux-undo';
import gameReducer, { goHome, setGameLength, setGameType, startGame } from '../features/game/gameSlice';
import scoresReducer, { addScores, resetScores, setStartScores } from '../features/game/scoreSlice';
import playReducer, { endGame, initGame } from '../features/play/playSlice';
import playersReducer, { addPlayer, resetPlayers } from '../features/players/playersSlice';
import settingsReducer from '../features/settings/settingsSlice';
import statsReducer from '../features/stats/statsSlice';
import { createGameReporter, type Followed, type Report } from './gameReport';

const MINUTE = 60_000;

function setup() {
  const sent: Report[] = [];
  let saved: Followed | null = null;
  let time = 1_000_000;
  const outside = {
    load: () => saved,
    save: (f: Followed | null) => void (saved = f),
    send: (r: Report) => void sent.push(r),
    now: () => time,
  };
  const reducer = combineReducers({
    scores: undoable(scoresReducer),
    players: playersReducer,
    game: gameReducer,
    stats: statsReducer,
    play: playReducer,
    settings: settingsReducer,
  });
  const open = (preloadedState?: ReturnType<typeof reducer>) =>
    configureStore({
      reducer,
      preloadedState,
      middleware: (defaults) => defaults().concat(createGameReporter(outside)),
    });
  let store = open();
  const { dispatch } = { dispatch: (action: any) => store.dispatch(action) };
  return {
    sent,
    dispatch,
    reload: () => void (store = open(store.getState())),
    /** As GameCreator does it: the length comes after the start. */
    async startTracker(length: 'bo10' | 'classic') {
      ['Anna', 'Bram'].forEach((name) => dispatch(addPlayer(name, '#fff')));
      dispatch(ActionCreators.clearHistory());
      dispatch(startGame());
      dispatch(setStartScores(store.getState().players));
      dispatch(setGameLength(length));
      await Promise.resolve();
    },
    round(minutes = 2) {
      time += minutes * MINUTE;
      dispatch(
        addScores(store.getState().players.map(({ id }) => ({ id, score: 1, stats: [], yasatStreak: 0 }))),
      );
    },
    /** As the menu does it. */
    leave() {
      [goHome(), endGame(), resetPlayers(), resetScores(), ActionCreators.clearHistory()].forEach(dispatch);
    },
  };
}

test('a game in the score tracker is reported when it begins and when its last round is in', async () => {
  const app = setup();
  await app.startTracker('bo10');
  expect(app.sent).toHaveLength(1);
  expect(app.sent[0]).toMatchObject({ mode: 'tracker', length: 'bo10', players: 2, names: ['Anna', 'Bram'], ended: false });

  for (let i = 0; i < 9; i++) app.round();
  expect(app.sent).toHaveLength(1);
  app.round(60);
  expect(app.sent).toHaveLength(2);
  // The long pause counts as 15 minutes.
  expect(app.sent[1]).toMatchObject({ id: app.sent[0].id, ended: true, rounds: 10, playMs: 33 * MINUTE, ageMs: 78 * MINUTE });

  app.leave();
  expect(app.sent).toHaveLength(2);
});

test('an endless game is over when it is left, after at least one round', async () => {
  const app = setup();
  await app.startTracker('classic');
  app.round();
  app.round();
  app.leave();
  expect(app.sent[1]).toMatchObject({ ended: true, rounds: 2, names: ['Anna', 'Bram'] });

  await app.startTracker('classic');
  app.leave();
  expect(app.sent).toHaveLength(3);
});

test('a game that is broken off has no end', async () => {
  const app = setup();
  await app.startTracker('bo10');
  app.round();
  app.leave();
  expect(app.sent).toHaveLength(1);
});

test('again with the same players is a new game', async () => {
  const app = setup();
  await app.startTracker('classic');
  app.round();
  app.dispatch(resetScores());
  app.dispatch(ActionCreators.clearHistory());
  app.dispatch(setStartScores([{ id: 1, name: 'Anna', color: '' }, { id: 2, name: 'Bram', color: '' }]));
  await Promise.resolve();
  expect(app.sent.map((r) => r.ended)).toEqual([false, true, false]);
  expect(app.sent[2].id).not.toBe(app.sent[0].id);
});

test('a reload and undo do not count a round twice', async () => {
  const app = setup();
  await app.startTracker('classic');
  app.round();
  app.reload();
  app.dispatch(ActionCreators.undo());
  app.dispatch(ActionCreators.redo());
  app.round();
  app.leave();
  expect(app.sent).toHaveLength(2);
  expect(app.sent[1]).toMatchObject({ rounds: 2, playMs: 4 * MINUTE });
});

test('a game against the bots has a level and no names', async () => {
  const app = setup();
  const players = [
    { name: 'You', isBot: false },
    { name: 'Bot1', isBot: true },
  ];
  app.dispatch(setGameType('play'));
  app.dispatch(initGame({ players, humanIndex: 0, difficulty: 'godlike', length: 'bo10' }));
  app.dispatch(startGame());
  await Promise.resolve();
  expect(app.sent).toHaveLength(1);
  expect(app.sent[0]).toMatchObject({ mode: 'ai', level: 'godlike', length: 'bo10', players: 2 });
  expect(app.sent[0].names).toBeUndefined();
});
