/** Turns a game against the bots into the rounds that the ranking works with. */
import { weightedScores } from '../game/gameResults';
import type { ScoreState } from '../game/scoreSlice';
import type { statWeight } from '../stats/statsSlice';
import type { PlayerId } from './engine/round';
import type { StoredRoundResult } from './playSlice';
import { EVENT_TO_STAT_NAME } from './eventLabels';

/** The seat of a player, from 1, is their id in the ranking. */
const rankingId = (seat: number) => seat + 1;

/** The state before the first round and after each round. */
export function toRounds(
  history: readonly StoredRoundResult[],
  seating: readonly PlayerId[],
): ScoreState[] {
  const rounds: ScoreState[] = [
    {
      playerscores: seating.map((_, seat) => ({
        id: rankingId(seat),
        score: 0,
        stats: [],
        yasatStreak: 0,
      })),
    },
  ];
  for (const result of history) {
    const previous = rounds[rounds.length - 1].playerscores;
    rounds.push({
      playerscores: seating.map((playerId, seat) => {
        const own = result.perPlayer.find((p) => p.playerId === playerId);
        const events = own?.events ?? [];
        return {
          id: rankingId(seat),
          score: own?.newTotal ?? previous[seat].score,
          stats: events.map((event) => ({ name: EVENT_TO_STAT_NAME[event] })),
          yasatStreak: events.includes('yasat') ? previous[seat].yasatStreak + 1 : 0,
        };
      }),
    });
  }
  return rounds;
}

export function computePlayWeightedScores(
  history: readonly StoredRoundResult[],
  seating: readonly PlayerId[],
  weights: readonly statWeight[],
): Record<PlayerId, number> {
  const scores = weightedScores(
    seating.map((_, seat) => rankingId(seat)),
    toRounds(history, seating),
    weights,
  );
  return Object.fromEntries(seating.map((id, seat) => [id, scores.get(rankingId(seat))!]));
}
