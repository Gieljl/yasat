/**
 * From the hands of a round to the new scores. Also runs on the server, for a
 * game on more devices (server/src/sharedGame.ts), so it knows nothing of the
 * screen or the store.
 */
import { EVENT_TO_STAT_NAME } from '../play/eventLabels';
import { scoreRoundPoints, type RoundStatEvent } from './roundScoring';

export const MAX_HAND = 44;
export const MAX_YASAT = 7;

interface Score {
  id: number;
  score: number;
  stats: { name: string }[];
  yasatStreak: number;
}

/** The only player who can have called Yasat, when everyone's points are known. */
export function onlyCallerOf(ids: number[], hands: Record<number, number>): number | null {
  const able = ids.filter((id) => hands[id] <= MAX_YASAT);
  return able.length === 1 ? able[0] : null;
}

export function scoreHands(
  ids: number[],
  hands: Record<number, number>,
  caller: number,
  current: Score[],
): { scores: Score[]; events: RoundStatEvent[]; callerWon: boolean } {
  // In the order of the player ids, as the score history is stored.
  const sorted = [...ids].sort((a, b) => a - b);
  const before = sorted.map((id) => current.find((score) => score.id === id));
  const { results, callerWon } = scoreRoundPoints(
    sorted.map((id) => hands[id]),
    sorted.indexOf(caller),
    before.map((score) => score?.score ?? 0),
  );
  return {
    callerWon,
    events: results.flatMap((r) => r.events),
    scores: sorted.map((id, i) => ({
      id,
      score: results[i].total,
      stats: results[i].events.map((event) => ({ name: EVENT_TO_STAT_NAME[event] })),
      yasatStreak: id === caller ? (before[i]?.yasatStreak ?? 0) + 1 : 0,
    })),
  };
}
