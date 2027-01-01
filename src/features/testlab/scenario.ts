/**
 * A scenario is a round that is about to end: everyone's total and hand, and
 * who calls Yasat. These functions put one into the score tracker, a game
 * against the bots, or the score sheet of the /new site.
 */
import { ActionCreators } from 'redux-undo';
import type { AppDispatch } from '../../app/store';
import { setGameLength, setGameType, setGameView, startGame } from '../game/gameSlice';
import type { RoundStatEvent } from '../game/roundScoring';
import scenarios from '../game/roundScoring.scenarios.json';
import { addScores, resetScores, setStartScores } from '../game/scoreSlice';
import { endGame, restoreGame, type StoredRoundResult } from '../play/playSlice';
import { buildDeck, cardValue, shuffle, type Card } from '../play/engine/cards';
import type { RoundState } from '../play/engine/round';
import { addPlayer, resetPlayers } from '../players/playersSlice';
import { getLanguage, t, translate } from '../../app/language';

export interface Scenario {
  /** Points in every player's hand. */
  hands: number[];
  /** Index of the player who calls Yasat. */
  caller: number;
  /** Everyone's total before the round. */
  before: number[];
  /** A player who called Yasat in each of the last `length` rounds. */
  streak?: { player: number; length: number };
}

export interface NamedScenario extends Scenario {
  id: string;
  title: string;
  description: string;
  titleEn: string;
  descriptionEn: string;
  expect: { totals: number[]; events: RoundStatEvent[][] };
}

export const SCENARIOS = scenarios as NamedScenario[];

export const scenarioText = (s: NamedScenario) =>
  getLanguage() === 'nl'
    ? { title: s.title, description: s.description }
    : { title: s.titleEn, description: s.descriptionEn };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
const COLORS = ['#F44E3B', '#FE9200', '#FCDC00', '#6495ED', '#673AB7', '#37D67A'];

/** A, B, C..., so a result is easy to match with the scenario. */
export const playerName = (i: number) => String.fromCharCode(65 + i);

export function scenarioError({ hands, caller, before }: Scenario): string | null {
  const whole = (n: number, min: number, max: number) =>
    Number.isInteger(n) && n >= min && n <= max;
  if (!before.every((n) => whole(n, 0, 99))) return t('A total is a whole number from 0 to 99.');
  if (!hands.every((n) => whole(n, 1, 44))) return t('A hand is a whole number from 1 to 44.');
  if (hands[caller] > 7) return t('Whoever calls Yasat has 7 points or fewer.');
  return null;
}

/**
 * Rounds to have been played before this one: the streak, or a single round
 * when there are only totals to set. Returns who called Yasat in each.
 */
function earlierCallers({ before, streak }: Scenario): (number | null)[] {
  if (streak && streak.length > 0) return Array(streak.length).fill(streak.player);
  return before.some((n) => n > 0) ? [null] : [];
}

export function openInTracker(scenario: Scenario) {
  return (dispatch: AppDispatch) => {
    const players = scenario.before.map((_, i) => ({
      id: i + 1,
      name: playerName(i),
      color: COLORS[i],
    }));
    dispatch(endGame());
    dispatch(resetPlayers());
    dispatch(resetScores());
    dispatch(ActionCreators.clearHistory());
    players.forEach((p) => dispatch(addPlayer(p.name, p.color)));
    dispatch(setStartScores(players));
    earlierCallers(scenario).forEach((caller, round) => {
      dispatch(
        addScores(
          scenario.before.map((score, i) => ({
            id: i + 1,
            score,
            stats: i === caller ? [{ name: 'Yasat' }] : [],
            yasatStreak: i === caller ? round + 1 : 0,
          })),
        ),
      );
    });
    dispatch(setGameType('unranked'));
    dispatch(setGameView('new'));
    dispatch(setGameLength('classic'));
    dispatch(startGame());
  };
}

/** Takes cards worth exactly `points` out of `deck`, or null if it can't. */
function takeHand(deck: Card[], points: number): Card[] | null {
  // High cards first. Aces last: they ask for a choice after the round.
  const sorted = [...deck].sort((a, b) => cardValue(b, 1) - cardValue(a, 1));
  const find = (from: number, left: number): Card[] | null => {
    if (left === 0) return [];
    for (let i = from; i < sorted.length; i++) {
      const value = cardValue(sorted[i], 1);
      if (value > left || (i > from && value === cardValue(sorted[i - 1], 1))) continue;
      const rest = find(i + 1, left - value);
      if (rest) return [sorted[i], ...rest];
    }
    return null;
  };
  const withoutAces = sorted.findIndex((c) => c.rank === 'A');
  const all = sorted.splice(withoutAces === -1 ? sorted.length : withoutAces);
  let hand = find(0, points);
  if (!hand) {
    sorted.push(...all);
    hand = find(0, points);
  }
  hand?.forEach((card) => deck.splice(deck.indexOf(card), 1));
  return hand;
}

/** Deals every player a hand of the scenario's points, or null if the deck can't. */
export function dealHands(points: number[]): { hands: Card[][]; rest: Card[] } | null {
  const rest = shuffle(buildDeck());
  const hands: Card[][] = [];
  for (const p of points) {
    const hand = takeHand(rest, p);
    if (!hand) return null;
    hands.push(hand);
  }
  return { hands, rest };
}

/** Starts a game against bots in which you are the caller and it is your turn. */
export function openAgainstBots(scenario: Scenario) {
  return (dispatch: AppDispatch) => {
    const dealt = dealHands(scenario.hands);
    if (!dealt) return false;
    const { caller, before } = scenario;
    const seating = before.map((_, i) => `test-${i}`);
    const name = (i: number) => (i === caller ? t('{name} (you)', { name: playerName(i) }) : playerName(i));
    const [top, ...drawPile] = dealt.rest;
    const dealerId = seating[(caller + seating.length - 1) % seating.length];
    const round: RoundState = {
      players: seating.map((id, i) => ({
        id,
        name: name(i),
        isBot: i !== caller,
        hand: dealt.hands[i],
      })),
      currentPlayerIndex: caller,
      dealerId,
      drawPile,
      discardPlies: [[top]],
      phase: 'in-progress',
      callerId: null,
      awaitingDraw: false,
    };
    const roundHistory: StoredRoundResult[] = earlierCallers(scenario).map(
      (earlier, roundIndex) => ({
        roundIndex,
        callerId: seating[earlier ?? 0],
        callerWon: true,
        perPlayer: seating.map((playerId, i) => ({
          playerId,
          handPoints: 0,
          pointsAdded: 0,
          newTotal: before[i],
          events: i === earlier ? ['yasat'] : [],
        })),
      }),
    );
    dispatch(
      restoreGame({
        round,
        seating,
        playerNames: Object.fromEntries(seating.map((id, i) => [id, name(i)])),
        humanId: seating[caller],
        dealerId,
        cumulativeTotals: Object.fromEntries(seating.map((id, i) => [id, before[i]])),
        roundHistory,
      }),
    );
    dispatch(setGameType('play'));
    dispatch(setGameLength('classic'));
    dispatch(startGame());
    return true;
  };
}

/** The /new site (in Dutch), told to keep its data apart and to open the score sheet. */
const NEW_TEST_URL = '/new/?score=&proef=';

/** Puts the scenario in the score sheet of /new and goes there. */
export function openInNewSite(scenario: Scenario) {
  const { before, caller, hands } = scenario;
  const sheet = {
    players: before.map((_, i) => playerName(i)),
    length: 'classic',
    rounds: earlierCallers(scenario).map((earlier) => ({
      caller: earlier ?? -1,
      won: earlier !== null,
      results: before.map((total, i) => ({
        hand: 0,
        added: 0,
        total,
        events: i === earlier ? ['yasat'] : [],
      })),
    })),
    note: `Proef: ${instructions({ hands, caller, before }, 'nl')}`,
  };
  localStorage.setItem('kjproef.score', JSON.stringify(sheet));
  window.location.assign(NEW_TEST_URL);
}

/** What to enter to play the scenario. */
export function instructions({ hands, caller }: Scenario, language = getLanguage()): string {
  return translate(language, 'enter {hands}. {name} called Yasat.', {
    hands: hands.map((p, i) => `${playerName(i)} ${p}`).join(', '),
    name: playerName(caller),
  });
}
