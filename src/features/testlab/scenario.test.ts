import { store } from '../../app/store';
import { scoreRoundPoints } from '../game/roundScoring';
import { handPoints } from '../play/engine/cards';
import { submitAction, submitAceChoices } from '../play/playSlice';
import { SCENARIOS, dealHands, openAgainstBots, openInTracker } from './scenario';

const sorted = (events: readonly string[][]) => events.map((e) => [...e].sort());

describe.each(SCENARIOS)('scenario: $title', (s) => {
  it('is scored as the score tracker does', () => {
    const { results } = scoreRoundPoints(s.hands, s.caller, s.before);
    expect(results.map((r) => r.total)).toEqual(s.expect.totals);
    expect(sorted(results.map((r) => r.events))).toEqual(sorted(s.expect.events));
  });

  it('deals hands of the right points', () => {
    expect(dealHands(s.hands)?.hands.map((h) => handPoints(h))).toEqual(s.hands);
  });

  it('plays out the same against the bots', () => {
    expect(store.dispatch(openAgainstBots(s))).toBe(true);
    store.dispatch(submitAction({ type: 'declareYasat' }));
    for (const playerId of store.getState().play.playersWithAces) {
      store.dispatch(submitAceChoices({ playerId, choices: {} }));
    }
    const { lastRoundResult } = store.getState().play;
    expect(lastRoundResult?.perPlayer.map((r) => r.newTotal)).toEqual(s.expect.totals);
    expect(sorted(lastRoundResult!.perPlayer.map((r) => r.events))).toEqual(
      sorted(s.expect.events),
    );
  });

  it('opens in the score tracker with the totals and the streak', () => {
    store.dispatch(openInTracker(s));
    const { players, scores, game } = store.getState();
    const now = scores.present.playerscores;
    expect(now.map((p) => p.id)).toEqual(players.map((p) => p.id));
    expect(now.map((p) => p.score)).toEqual(s.before);
    expect(now.map((p) => p.yasatStreak)).toEqual(
      s.before.map((_, i) => (s.streak?.player === i ? s.streak.length : 0)),
    );
    expect(game).toMatchObject({ status: 'started', type: 'unranked', view: 'new' });
  });
});
