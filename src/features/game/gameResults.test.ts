import type { ScoreState } from './scoreSlice';
import { rankPlayers } from './gameResults';
import type { statWeight } from '../stats/statsSlice';

const weights: statWeight[] = [
  { statName: 'Yasat', weight: 1 },
  { statName: 'Longest Streak', weight: 2 },
  { statName: 'Owned', weight: -2 },
];

/** One round: [points, streak, ...stats] for players 1, 2... */
const round = (...players: [number, number, ...string[]][]): ScoreState => ({
  playerscores: players.map(([score, yasatStreak, ...stats], i) => ({
    id: i + 1,
    score,
    yasatStreak,
    stats: stats.map((name) => ({ name })),
  })),
});
const start = round([0, 0], [0, 0]);

it('ranks by weighted score, then by the fewest points', () => {
  const rows = rankPlayers([1, 2], [start, round([20, 0], [0, 1, 'Yasat'])], weights);
  expect(rows.map((r) => [r.playerId, r.weightedScore])).toEqual([[2, 1], [1, 0]]);
  const tie = rankPlayers([1, 2], [start, round([20, 0], [10, 0])], weights);
  expect(tie.map((r) => r.playerId)).toEqual([2, 1]);
});

it('gives the streak bonus once, to the first to reach the longest', () => {
  const rounds = [
    start,
    round([0, 1, 'Yasat'], [5, 0]),
    round([0, 2, 'Yasat'], [9, 0]),
    round([9, 0], [9, 1, 'Yasat']),
    round([19, 0], [9, 2, 'Yasat']),
  ];
  const [first, second] = rankPlayers([1, 2], rounds, weights);
  expect(first).toMatchObject({ playerId: 1, weightedScore: 4, hasLongestStreak: true, streak: 0 });
  expect(second).toMatchObject({ playerId: 2, weightedScore: 2, hasLongestStreak: false, streak: 2 });
  expect(second.stats).toEqual([
    { name: 'Longest Streak', count: 2 },
    { name: 'Yasat', count: 2 },
  ]);
});

it('tells what the last round changed', () => {
  const rounds = [start, round([10, 1, 'Yasat'], [20, 0]), round([45, 2, 'Yasat', 'Owned'], [20, 0])];
  const row = rankPlayers([1, 2], rounds, weights).find((r) => r.playerId === 1)!;
  expect(row.lastRound).toEqual({
    score: 35,
    // Yasat +1, Owned -2 and the bonus for a streak of two.
    weightedScore: 1,
    stats: [{ name: 'Yasat', count: 1 }, { name: 'Owned', count: 1 }],
    previousStreak: 1,
  });
});

it('ranks a game without rounds', () => {
  expect(rankPlayers([1, 2], [start], weights).map((r) => r.weightedScore)).toEqual([0, 0]);
});
