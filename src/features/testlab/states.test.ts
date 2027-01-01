import { store } from '../../app/store';
import { isGameLengthMet } from '../game/gameLength';
import { weightedScores } from '../game/gameResults';
import { handPoints } from '../play/engine/cards';
import { submitAction } from '../play/playSlice';
import { START_STATES, openState, stateText, type BotsState, type TrackerState } from './states';

const byId = (id: string) => START_STATES.find((s) => s.id === id)!;
const isTracker = (s: (typeof START_STATES)[number]): s is TrackerState => s.kind === 'tracker';
const isBots = (s: (typeof START_STATES)[number]): s is BotsState => s.kind === 'bots';

const trackerTotals = () => store.getState().scores.present.playerscores.map((p) => p.score);
const highestWeighted = () => {
  const { players, scores, stats } = store.getState();
  const rounds = [...scores.past, scores.present];
  return Math.max(
    ...weightedScores(players.map((p) => p.id), rounds, stats.weightedStats).values(),
  );
};

it('gives every state its own id and a text', () => {
  expect(new Set(START_STATES.map((s) => s.id)).size).toBe(START_STATES.length);
  START_STATES.forEach((s) => expect(stateText(s).title).toBeTruthy());
});

describe.each(START_STATES.filter(isTracker).filter((s) => !s.atHome))('tracker: $id', (s) => {
  it('opens with its rounds, each of which can be undone', () => {
    store.dispatch(openState(s));
    const { game, players, scores } = store.getState();
    expect(game).toMatchObject({ status: 'started', type: 'unranked', view: s.view, length: s.length });
    expect(players.map((p) => p.name)).toEqual(s.players);
    // The tracker counts the rounds this way: the first entry is the start.
    expect(scores.past.length - 1).toBe(s.rounds.length);
  });

  it('is over only if the state says so', () => {
    store.dispatch(openState(s));
    expect(isGameLengthMet(s.length, s.rounds.length, highestWeighted())).toBe(s.id === 'finished');
  });
});

describe.each(START_STATES.filter(isBots))('bots: $id', (s) => {
  it('opens with its rounds and hands, from one whole deck', () => {
    store.dispatch(openState(s));
    const { game, play } = store.getState();
    expect(game).toMatchObject({ status: 'started', type: 'play', view: 'play' });
    expect(play.roundHistory).toHaveLength(s.rounds.length);
    const round = play.round!;
    expect(round.players.map((p) => handPoints(p.hand))).toEqual(s.hands);
    const cards = [...round.players.flatMap((p) => p.hand), ...round.drawPile, ...round.discardPlies.flat()];
    expect(new Set(cards.map((c) => c.id)).size).toBe(52);
    expect(cards).toHaveLength(52);
  });
});

it('keeps the promises in the descriptions', () => {
  store.dispatch(openState(byId('on-the-edge')));
  expect(trackerTotals()).toEqual([15, 65, 69, 95]);

  store.dispatch(openState(byId('almost-ten')));
  expect(highestWeighted()).toBe(9);

  store.dispatch(openState(byId('known-players')));
  expect(store.getState().game.status).toBe('home');
  expect(store.getState().settings.savedPlayers).toHaveLength(6);

  store.dispatch(openState(byId('bots-aces')));
  expect(store.getState().play).toMatchObject({
    awaitingAceChoices: true,
    playersWithAces: [store.getState().play.humanId],
  });

  store.dispatch(openState(byId('bots-can-call')));
  store.dispatch(submitAction({ type: 'declareYasat' }));
  expect(store.getState().play.round?.phase).toBe('ended');

  store.dispatch(openState(byId('bots-last-round')));
  store.dispatch(submitAction({ type: 'declareYasat' }));
  expect(store.getState().play.round?.phase).toBe('ended');
});
