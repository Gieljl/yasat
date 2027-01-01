/**
 * Round scoring & meta-stat resolution.
 *
 * Given a terminated RoundState, produces:
 *  - each player's hand points
 *  - the round outcome (who won / got owned / killed / nullified / etc.)
 *  - updated cumulative totals for the tournament
 *
 * All values are plain returns — nothing is dispatched or persisted anywhere.
 */
import { handPoints, handPointsWithChoices } from './cards';
import { PlayerId, RoundState } from './round';
import { scoreRoundPoints, type RoundStatEvent } from '../../game/roundScoring';

export interface PerPlayerRoundResult {
  playerId: PlayerId;
  handPoints: number;
  /** Points added to their cumulative total after all adjustments. */
  pointsAdded: number;
  /** New cumulative total after this round. */
  newTotal: number;
  events: RoundStatEvent[];
}

export type { RoundStatEvent };

export interface RoundOutcome {
  callerId: PlayerId;
  /** Whether the caller actually had the lowest (or tied-lowest) score. */
  callerWon: boolean;
  perPlayer: PerPlayerRoundResult[];
}

export interface ScoringInput {
  state: RoundState;
  /** Cumulative totals going INTO this round. */
  totalsBefore: Record<PlayerId, number>;
  /**
   * Per-player ace overrides. Each entry maps a card-id of an ace in hand to
   * the chosen value (1 or 11). Players / cards not listed default to ace = 1.
   */
  aceChoices?: Record<PlayerId, Record<string, 1 | 11>>;
}

/**
 * Compute the full outcome of a terminated round.
 */
export function scoreRound(input: ScoringInput): RoundOutcome {
  const { state, totalsBefore, aceChoices } = input;
  if (state.phase !== 'ended' || !state.callerId) {
    throw new Error('Cannot score a non-terminated round.');
  }
  const callerId = state.callerId;

  // 1. Raw hand points per player, using ace overrides when provided.
  const rawPoints = new Map<PlayerId, number>();
  for (const p of state.players) {
    const choices = aceChoices?.[p.id];
    rawPoints.set(
      p.id,
      choices ? handPointsWithChoices(p.hand, choices) : handPoints(p.hand),
    );
  }

  // 2. Score them as the score tracker does.
  const hands = state.players.map((p) => rawPoints.get(p.id)!);
  const { callerWon, results } = scoreRoundPoints(
    hands,
    state.players.findIndex((p) => p.id === callerId),
    state.players.map((p) => totalsBefore[p.id] ?? 0),
  );

  return {
    callerId,
    callerWon,
    perPlayer: state.players.map((p, i) => ({
      playerId: p.id,
      handPoints: hands[i],
      pointsAdded: results[i].added,
      newTotal: results[i].total,
      events: results[i].events,
    })),
  };
}
