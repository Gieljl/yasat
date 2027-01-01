/** The round as it is typed in: one text per player id. */
import type { playerScore } from '../game/scoreSlice';
import { scoreRoundPoints, type RoundStatEvent } from '../game/roundScoring';
import { EVENT_TO_STAT_NAME } from '../play/eventLabels';
import type { Text } from '../../app/language';

export const MAX_HAND = 44;
export const MAX_YASAT = 7;

export type Inputs = Record<number, string>;

/** The points in a field: null when it is empty or not a number. */
export function points(raw: string | undefined): number | null {
  const value = Number(raw);
  return !raw?.trim() || Number.isNaN(value) ? null : value;
}

/** A field whose number can't be right, whoever called Yasat. */
export function isWrong(raw: string | undefined, isCaller: boolean): boolean {
  if (!raw) return false;
  const value = points(raw);
  return (
    value === null ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > (isCaller ? MAX_YASAT : MAX_HAND)
  );
}

/** Nothing more can be typed: no hand of two digits starts with 5 or higher. */
export const isComplete = (raw: string) => /^([1-9]\d|[5-9])$/.test(raw);

/** The only player who can have called Yasat, once all points are in. */
export function onlyCaller(ids: number[], inputs: Inputs): number | null {
  if (ids.some((id) => points(inputs[id]) === null)) return null;
  const able = ids.filter((id) => points(inputs[id])! <= MAX_YASAT);
  return able.length === 1 ? able[0] : null;
}

/** What keeps the round from being saved. */
export function entryError(ids: number[], inputs: Inputs, caller: number | null): Text | null {
  const hands = ids.map((id) => points(inputs[id]));
  if (hands.some((p) => p === null)) return 'Enter all scores';
  if (hands.some((p) => !Number.isInteger(p))) return 'Scores must be whole numbers';
  if (hands.some((p) => p! < 1 || p! > MAX_HAND)) {
    return 'Scores must be at least 1 and cannot be higher than 44';
  }
  if (caller === null) return 'Select the player who called Yasat 🎉';
  if (points(inputs[caller])! > MAX_YASAT) return 'Yasat player score should be 7 or less';
  return null;
}

/** Scores a round without errors. */
export function scoreEntry(
  ids: number[],
  inputs: Inputs,
  caller: number,
  current: playerScore[],
): { scores: playerScore[]; events: RoundStatEvent[]; callerWon: boolean } {
  // In the order of the player ids, as the score history is stored.
  const sorted = [...ids].sort((a, b) => a - b);
  const before = sorted.map((id) => current.find((score) => score.id === id));
  const { results, callerWon } = scoreRoundPoints(
    sorted.map((id) => points(inputs[id])!),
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
