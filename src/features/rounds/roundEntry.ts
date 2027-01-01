/** The round as it is typed in: one text per player id. */
import type { playerScore } from '../game/scoreSlice';
import type { RoundStatEvent } from '../game/roundScoring';
import { MAX_HAND, MAX_YASAT, onlyCallerOf, scoreHands } from '../game/scoreHands';
import type { Text } from '../../app/language';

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

/** The points of everyone, once all are in. */
export const handsOf = (ids: number[], inputs: Inputs): Record<number, number> =>
  Object.fromEntries(ids.map((id) => [id, points(inputs[id])!]));

/** The only player who can have called Yasat, once all points are in. */
export function onlyCaller(ids: number[], inputs: Inputs): number | null {
  if (ids.some((id) => points(inputs[id]) === null)) return null;
  return onlyCallerOf(ids, handsOf(ids, inputs));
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
  return scoreHands(ids, handsOf(ids, inputs), caller, current);
}
