/**
 * The weighted score and the ranking, for the score tracker and for a game
 * against the bots alike.
 */
import type { statWeight } from '../stats/statsSlice';
import type { ScoreState } from './scoreSlice';

export const LONGEST_STREAK = 'Longest Streak';

export interface StatCount {
  name: string;
  count: number;
}

export interface RankingRow {
  playerId: number;
  /** Total points. */
  score: number;
  weightedScore: number;
  /** Counts over the whole game; the longest streak comes first. */
  stats: StatCount[];
  streak: number;
  hasLongestStreak: boolean;
  /** What the last round changed. */
  lastRound: {
    score: number;
    weightedScore: number;
    stats: StatCount[];
    previousStreak: number;
  };
}

const ofPlayer = (round: ScoreState | undefined, playerId: number) =>
  round?.playerscores.find((p) => p.id === playerId);

/** How often a player got each stat that has a weight, in the order of the weights. */
function countStats(
  playerId: number,
  rounds: readonly ScoreState[],
  weights: readonly statWeight[],
): StatCount[] {
  const counts = new Map<string, number>();
  for (const round of rounds) {
    for (const { name } of ofPlayer(round, playerId)?.stats ?? []) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return weights
    .filter((w) => w.statName !== LONGEST_STREAK && counts.has(w.statName))
    .map((w) => ({ name: w.statName, count: counts.get(w.statName)! }));
}

/**
 * Who holds the longest streak of the game, of more than one round. On a tie
 * the first to reach it keeps it.
 */
function longestStreakOwner(rounds: readonly ScoreState[]): number | null {
  let best = 1;
  let owner: number | null = null;
  for (const round of rounds) {
    for (const p of round.playerscores) {
      if (p.yasatStreak > best) {
        best = p.yasatStreak;
        owner = p.id;
      }
    }
  }
  return owner;
}

/** Every player's weighted score: each stat times its weight, and one bonus for the longest streak. */
export function weightedScores(
  playerIds: readonly number[],
  rounds: readonly ScoreState[],
  weights: readonly statWeight[],
): Map<number, number> {
  const weightOf = new Map(weights.map((w) => [w.statName, w.weight]));
  const owner = longestStreakOwner(rounds);
  return new Map(
    playerIds.map((id) => [
      id,
      countStats(id, rounds, weights).reduce(
        (sum, s) => sum + s.count * (weightOf.get(s.name) ?? 0),
        id === owner ? (weightOf.get(LONGEST_STREAK) ?? 0) : 0,
      ),
    ]),
  );
}

/**
 * The players from first to last: the highest weighted score, then the
 * fewest points. `rounds` starts with the state before the first round and
 * ends with the current one.
 */
export function rankPlayers(
  playerIds: readonly number[],
  rounds: readonly ScoreState[],
  weights: readonly statWeight[],
): RankingRow[] {
  const earlier = rounds.slice(0, -1);
  const now = rounds[rounds.length - 1];
  const before = earlier[earlier.length - 1];
  const weighted = weightedScores(playerIds, rounds, weights);
  const weightedBefore = weightedScores(playerIds, earlier, weights);
  const owner = longestStreakOwner(rounds);

  return playerIds
    .map((playerId): RankingRow => {
      const score = ofPlayer(now, playerId)?.score ?? 0;
      const weightedScore = weighted.get(playerId)!;
      const longest = Math.max(0, ...rounds.map((r) => ofPlayer(r, playerId)?.yasatStreak ?? 0));
      return {
        playerId,
        score,
        weightedScore,
        stats: [
          ...(longest > 1 ? [{ name: LONGEST_STREAK, count: longest }] : []),
          ...countStats(playerId, rounds, weights),
        ],
        streak: ofPlayer(now, playerId)?.yasatStreak ?? 0,
        hasLongestStreak: owner === playerId,
        lastRound: {
          score: score - (ofPlayer(before, playerId)?.score ?? 0),
          weightedScore: weightedScore - weightedBefore.get(playerId)!,
          stats: now ? countStats(playerId, [now], weights) : [],
          previousStreak: ofPlayer(before, playerId)?.yasatStreak ?? 0,
        },
      };
    })
    .sort((a, b) => b.weightedScore - a.weightedScore || a.score - b.score);
}
