/**
 * The scoring of one round: the rules of the score tracker, which is leading.
 * The score tracker and the game against the bots both use this function. The
 * /new site has its own copies (jannie/games/yasat: scoring.go and rules.js);
 * roundScoring.scenarios.json is tested against all of them.
 */
export type RoundStatEvent =
  | 'yasat'
  | 'own'
  | 'owned'
  | 'multi-owned'
  | 'kill'
  | 'double-kill'
  | 'multi-kill'
  | 'mega-kill'
  | 'monster-kill'
  | 'death'
  | 'nullify-50'
  | 'nullify-100'
  | 'enable-50'
  | 'enable-100'
  | 'lullify'
  | 'enable-69'
  | 'contra-own-50'
  | 'contra-own-100';

export interface RoundPointsResult {
  /** Points added to the total, before the rules for 50, 100 and over 100. */
  added: number;
  /** Total after the round. */
  total: number;
  /** An event that happened more than once is listed more than once. */
  events: RoundStatEvent[];
}

/** What an owned caller adds instead of 0. */
const OWNED_PENALTY = 35;

const KILL_TIERS: readonly RoundStatEvent[] = [
  'kill',
  'double-kill',
  'multi-kill',
  'mega-kill',
  'monster-kill',
];

/**
 * @param hands  points in every player's hand
 * @param caller index of the player who called Yasat
 * @param before every player's total before the round
 */
export function scoreRoundPoints(
  hands: readonly number[],
  caller: number,
  before: readonly number[],
): { callerWon: boolean; results: RoundPointsResult[] } {
  const results: RoundPointsResult[] = hands.map((points) => ({
    added: points,
    total: 0,
    events: [],
  }));
  const call = results[caller];

  // A call always counts as a Yasat, also when the caller gets owned.
  call.events.push('yasat');

  // Everyone with fewer points owns the caller, who is owned once by each.
  let owners = 0;
  hands.forEach((points, i) => {
    if (points >= hands[caller]) return;
    owners += 1;
    results[i].added = 0;
    results[i].events.push('own');
    call.events.push('owned');
  });
  if (owners > 1) call.events.push('multi-owned');
  call.added = owners > 0 ? OWNED_PENALTY : 0;

  // Over 100 is a death, and a kill for the caller: also when the caller is
  // owned, and also when it is the caller who dies.
  let kills = 0;
  results.forEach((r, i) => {
    r.total = before[i] + r.added;
    if (r.total > 100) {
      r.total = 0;
      r.events.push('death');
      kills += 1;
    }
  });
  // Several kills in one round give one higher tier, and no plain kills.
  if (kills > 0) {
    call.events.push(KILL_TIERS[Math.min(kills, KILL_TIERS.length) - 1]);
  }

  // Exactly 50 or 100 goes back to 0, enabled by the caller. An owned caller
  // who lands there (from 15 or 65) gets a contra-own too, nobody else.
  results.forEach((r, i) => {
    if (r.total === 50) {
      r.events.push('nullify-50');
      call.events.push('enable-50');
      if (i === caller && owners > 0) r.events.push('contra-own-50');
    } else if (r.total === 100 && before[i] === 69) {
      r.events.push('lullify');
      call.events.push('enable-69');
    } else if (r.total === 100) {
      r.events.push('nullify-100');
      call.events.push('enable-100');
      if (i === caller && owners > 0) r.events.push('contra-own-100');
    } else {
      return;
    }
    r.total = 0;
  });

  return { callerWon: owners === 0, results };
}
