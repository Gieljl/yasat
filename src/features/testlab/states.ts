/**
 * Start states of test mode: a game that is already under way, to see
 * a change in the app without playing up to that point first. The rounds are
 * scored by the same rules as real ones, so the totals, statistics and history
 * are those of a game that can happen.
 */
import { ActionCreators } from 'redux-undo';
import type { AppDispatch, RootState } from '../../app/store';
import { getLanguage } from '../../app/language';
import { goHome, setGameLength, setGameType, setGameView, startGame } from '../game/gameSlice';
import type { GameLength } from '../game/gameLength';
import { scoreRoundPoints } from '../game/roundScoring';
import { addScores, resetScores, setStartScores, type playerScore } from '../game/scoreSlice';
import { EVENT_TO_STAT_NAME } from '../play/eventLabels';
import { shuffle } from '../play/engine/cards';
import type { RoundState } from '../play/engine/round';
import { endGame, restoreGame, submitAction, type StoredRoundResult } from '../play/playSlice';
import { HUMAN_NAME } from '../play/playText';
import { PLAYER_COLORS } from '../players/playerColors';
import { addPlayer, resetPlayers } from '../players/playersSlice';
import { savePlayers } from '../settings/settingsSlice';
import { gameOf } from '../share/shareSession';
import { createDemoRoom, type Script } from '../share/demoRoom';
import { shareLeft, shareStarted } from '../share/shareSlice';
import { dealHands } from './scenario';

/** The points in every player's hand, and who called Yasat. */
interface Round {
  hands: number[];
  caller: number;
}

type Texts = { title: string; description: string };

interface StateBase {
  id: string;
  nl: Texts;
  en: Texts;
  length: GameLength;
  rounds: Round[];
}

export interface TrackerState extends StateBase {
  kind: 'tracker';
  players: string[];
  view: 'new' | 'classic';
  /** Leaves the game, to start a new one with the players of this one. */
  atHome?: boolean;
  /** The game is on more devices, with made-up people on the others. */
  shared?: { access: 'view' | 'own' | 'all'; script: Script; host: boolean; you: number };
}

export interface BotsState extends StateBase {
  kind: 'bots';
  /** The points in the hands of the round that is being played. You are the first. */
  hands: number[];
  /** Whose turn it is. */
  turn: number;
  /** That player has called Yasat already. */
  called?: boolean;
}

export type StartState = TrackerState | BotsState;

const FOUR = ['Anna', 'Bram', 'Christina', 'Jan de Vries'];
const SIX = [...FOUR, 'Mo', 'Wilhelmina'];
const BOTS = ['Bot1', 'Bot2', 'Bot3'];

/** Rounds that look like real ones, and are the same every time. */
export function playedRounds(players: number, count: number, seed: number): Round[] {
  const upTo = (max: number, s: number) =>
    shuffle(Array.from({ length: max }, (_, i) => i + 1), s)[0];
  return Array.from({ length: count }, (_, r) => {
    const s = seed * 1000 + r * 10;
    const caller = upTo(players, s) - 1;
    return {
      caller,
      hands: Array.from({ length: players }, (_, i) =>
        upTo(i === caller ? 7 : 28, s + i + 1),
      ),
    };
  });
}

export const START_STATES: StartState[] = [
  {
    id: 'six-rounds',
    kind: 'tracker',
    nl: { title: 'Na 6 rondes', description: 'Vier spelers, midden in een gewoon spel.' },
    en: { title: 'After 6 rounds', description: 'Four players, halfway a normal game.' },
    players: FOUR,
    view: 'new',
    length: 'classic',
    rounds: playedRounds(4, 6, 1),
  },
  {
    id: 'long-game',
    kind: 'tracker',
    nl: {
      title: 'Lang spel, 25 rondes',
      description: 'Zes spelers en lange namen: past alles nog op het scherm?',
    },
    en: {
      title: 'Long game, 25 rounds',
      description: 'Six players and long names: does everything still fit?',
    },
    players: SIX,
    view: 'new',
    length: 'classic',
    rounds: playedRounds(6, 25, 2),
  },
  {
    id: 'classic-view',
    kind: 'tracker',
    nl: {
      title: 'Punten per ronde, 12 rondes',
      description: 'De andere weergave van de scoretracker.',
    },
    en: { title: 'Points per round, 12 rounds', description: 'The other view of the score tracker.' },
    players: FOUR,
    view: 'classic',
    length: 'classic',
    rounds: playedRounds(4, 12, 3),
  },
  {
    id: 'on-the-edge',
    kind: 'tracker',
    nl: {
      title: 'Alles op scherp',
      description: 'Standen 15, 65, 69 en 95: vlak voor 50, 100, Lullify en doodgaan.',
    },
    en: {
      title: 'Everyone on the edge',
      description: 'Totals 15, 65, 69 and 95: just before 50, 100, a Lullify and a death.',
    },
    players: FOUR,
    view: 'new',
    length: 'classic',
    rounds: [
      { hands: [3, 30, 40, 30], caller: 0 },
      { hands: [4, 30, 29, 30], caller: 0 },
      { hands: [15, 5, 5, 35], caller: 2 },
    ],
  },
  {
    id: 'last-round',
    kind: 'tracker',
    nl: {
      title: 'Laatste ronde van 10',
      description: 'Voer één ronde in en het spel is afgelopen.',
    },
    en: { title: 'Last round of 10', description: 'Enter one round and the game is over.' },
    players: FOUR,
    view: 'new',
    length: 'bo10',
    rounds: playedRounds(4, 9, 4),
  },
  {
    id: 'almost-ten',
    kind: 'tracker',
    nl: {
      title: 'Bijna 10 punten',
      description: 'Anna staat op 9 in een spel tot 10. Nog één Yasat en ze wint.',
    },
    en: {
      title: 'Almost at 10 points',
      description: 'Anna has 9 in a game to 10. One more Yasat and she wins.',
    },
    players: FOUR,
    view: 'new',
    length: 'firstTo10',
    rounds: [
      { hands: [3, 5, 20, 12], caller: 1 },
      { hands: [4, 18, 6, 9], caller: 2 },
      { hands: [2, 10, 14, 7], caller: 3 },
    ],
  },
  {
    id: 'shared-host',
    kind: 'tracker',
    nl: {
      title: 'Gedeeld: iedereen voert zijn eigen score in',
      description: 'Jij bent Anna en deelde het spel. De anderen vullen na elkaar hun punten in; vul die van jou aan via +.',
    },
    en: {
      title: 'Shared: everyone enters their own score',
      description: 'You are Anna and shared the game. The others enter their points one by one; add yours with +.',
    },
    players: FOUR,
    view: 'new',
    length: 'classic',
    rounds: playedRounds(4, 4, 10),
    shared: { access: 'own', script: 'before-you', host: true, you: 1 },
  },
  {
    id: 'shared-own',
    kind: 'tracker',
    nl: {
      title: 'Meedoen op een tweede toestel',
      description: 'Kies wie je bent (Bram) en voer alleen je eigen punten in. Daarna volgen de anderen vanzelf.',
    },
    en: {
      title: 'Join on a second device',
      description: 'Choose who you are (Bram) and enter only your own points. The others follow by themselves.',
    },
    players: FOUR,
    view: 'new',
    length: 'classic',
    rounds: playedRounds(4, 4, 11),
    shared: { access: 'own', script: 'after-you', host: false, you: 2 },
  },
  {
    id: 'shared-watch',
    kind: 'tracker',
    nl: {
      title: 'Meekijken op een tweede toestel',
      description: 'Je kunt alleen kijken. Om de 5 seconden komt er een ronde bij.',
    },
    en: {
      title: 'Watch on a second device',
      description: 'You can only watch. Every 5 seconds there is a new round.',
    },
    players: FOUR,
    view: 'new',
    length: 'classic',
    rounds: playedRounds(4, 3, 12),
    shared: { access: 'view', script: 'watch', host: false, you: 2 },
  },
  {
    id: 'finished',
    kind: 'tracker',
    nl: {
      title: 'Spel afgelopen',
      description: 'Alle 10 rondes zijn gespeeld: bekijk de einduitslag en de statistieken.',
    },
    en: {
      title: 'Finished game',
      description: 'All 10 rounds are played: see the final result and the statistics.',
    },
    players: FOUR,
    view: 'new',
    length: 'bo10',
    rounds: playedRounds(4, 10, 5),
  },
  {
    id: 'known-players',
    kind: 'tracker',
    nl: {
      title: 'Startscherm met bekende spelers',
      description: 'Begin een nieuw spel: zes spelers van de vorige keer staan klaar.',
    },
    en: {
      title: 'Start screen with known players',
      description: 'Start a new game: six players from last time are ready to pick.',
    },
    players: SIX,
    view: 'new',
    length: 'classic',
    rounds: [],
    atHome: true,
  },
  {
    id: 'bots-five-rounds',
    kind: 'bots',
    nl: { title: 'Na 5 rondes, jij bent', description: 'Een gewone hand tegen drie bots.' },
    en: { title: 'After 5 rounds, your turn', description: 'A normal hand against three bots.' },
    length: 'classic',
    rounds: playedRounds(4, 5, 6),
    hands: [31, 24, 28, 19],
    turn: 0,
  },
  {
    id: 'bots-can-call',
    kind: 'bots',
    nl: {
      title: 'Jij kunt Yasat roepen',
      description: 'Je hebt 6 punten, maar een van de bots heeft er 4.',
    },
    en: {
      title: 'You can call Yasat',
      description: 'You have 6 points, but one of the bots has 4.',
    },
    length: 'classic',
    rounds: playedRounds(4, 4, 7),
    hands: [6, 18, 4, 25],
    turn: 0,
  },
  {
    id: 'bots-aces',
    kind: 'bots',
    nl: {
      title: 'Azen: 1 of 11 kiezen',
      description: 'Een bot riep Yasat en jij hebt alle azen. Kies wat ze waard zijn.',
    },
    en: {
      title: 'Aces: choose 1 or 11',
      description: 'A bot called Yasat and you have all the aces. Choose what they are worth.',
    },
    length: 'classic',
    rounds: playedRounds(3, 4, 8),
    hands: [4, 2, 30],
    turn: 1,
    called: true,
  },
  {
    id: 'bots-last-round',
    kind: 'bots',
    nl: {
      title: 'Laatste ronde van 10',
      description: 'Roep Yasat en je ziet de uitslag en het eindscherm.',
    },
    en: {
      title: 'Last round of 10',
      description: 'Call Yasat to see the result and the end of the game.',
    },
    length: 'bo10',
    rounds: playedRounds(3, 9, 9),
    hands: [3, 22, 17],
    turn: 0,
  },
];

export const stateText = (state: StartState): Texts => state[getLanguage()];

const clear = (dispatch: AppDispatch) => {
  dispatch(shareLeft());
  dispatch(endGame());
  dispatch(resetPlayers());
  dispatch(resetScores());
  dispatch(ActionCreators.clearHistory());
};

function openTrackerState({ players: names, rounds, view, length, atHome, shared }: TrackerState) {
  return (dispatch: AppDispatch, getState: () => RootState) => {
    const players = names.map((name, i) => ({ id: i + 1, name, color: PLAYER_COLORS[i] }));
    clear(dispatch);
    dispatch(setGameType('unranked'));
    dispatch(setGameView(view));
    dispatch(setGameLength(length));
    if (atHome) {
      dispatch(savePlayers(players));
      dispatch(goHome());
      return;
    }
    players.forEach((p) => dispatch(addPlayer(p.name, p.color)));
    dispatch(setStartScores(players));
    let scores: playerScore[] = players.map(({ id }) => ({
      id,
      score: 0,
      stats: [],
      yasatStreak: 0,
    }));
    rounds.forEach(({ hands, caller }) => {
      const { results } = scoreRoundPoints(hands, caller, scores.map((s) => s.score));
      scores = scores.map((s, i) => ({
        id: s.id,
        score: results[i].total,
        stats: results[i].events.map((event) => ({ name: EVENT_TO_STAT_NAME[event] })),
        yasatStreak: i === caller ? s.yasatStreak + 1 : 0,
      }));
      dispatch(addScores(scores));
    });
    dispatch(startGame());
    if (!shared) return;
    const { code, key } = createDemoRoom(gameOf(getState(), shared.access), {
      robots: players.map((p) => p.id).filter((id) => id !== shared.you),
      script: shared.script,
    });
    dispatch(shareStarted({ code, key: shared.host ? key : null }));
  };
}

function openBotsState({ hands, turn, called, rounds, length }: BotsState) {
  return (dispatch: AppDispatch) => {
    const dealt = dealHands(hands);
    if (!dealt) throw new Error('One deck cannot deal these hands.');
    const names = [HUMAN_NAME, ...BOTS].slice(0, hands.length);
    const seating = names.map((_, i) => `test-${i}`);
    if (called) {
      // All aces to you: nobody else has to choose.
      const cards = [...dealt.hands[0], ...dealt.rest];
      dealt.hands[0] = cards.filter((c) => c.rank === 'A');
      dealt.rest = cards.filter((c) => c.rank !== 'A');
    }
    const [top, ...drawPile] = dealt.rest;
    let totals = names.map(() => 0);
    const roundHistory: StoredRoundResult[] = rounds.map((r, roundIndex) => {
      const { callerWon, results } = scoreRoundPoints(r.hands, r.caller, totals);
      totals = results.map((result) => result.total);
      return {
        roundIndex,
        callerId: seating[r.caller],
        callerWon,
        perPlayer: results.map((result, i) => ({
          playerId: seating[i],
          handPoints: r.hands[i],
          pointsAdded: result.added,
          newTotal: result.total,
          events: result.events,
        })),
      };
    });
    const dealerId = seating[(turn + seating.length - 1) % seating.length];
    const round: RoundState = {
      players: names.map((name, i) => ({
        id: seating[i],
        name,
        isBot: i > 0,
        hand: dealt.hands[i],
      })),
      currentPlayerIndex: turn,
      dealerId,
      drawPile,
      discardPlies: [[top]],
      phase: 'in-progress',
      callerId: null,
      awaitingDraw: false,
    };
    clear(dispatch);
    dispatch(
      restoreGame({
        round,
        seating,
        playerNames: Object.fromEntries(seating.map((id, i) => [id, names[i]])),
        humanId: seating[0],
        dealerId,
        length,
        cumulativeTotals: Object.fromEntries(seating.map((id, i) => [id, totals[i]])),
        roundHistory,
      }),
    );
    dispatch(setGameType('play'));
    dispatch(setGameLength(length));
    dispatch(startGame());
    if (called) dispatch(submitAction({ type: 'declareYasat' }));
  };
}

/** Puts the app in a start state. */
export const openState = (state: StartState) =>
  state.kind === 'tracker' ? openTrackerState(state) : openBotsState(state);
