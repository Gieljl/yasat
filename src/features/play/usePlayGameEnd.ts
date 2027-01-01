/**
 * Watches a Play game's progress and triggers the game-end transition once
 * the configured `length` threshold is met:
 *  - marks the game as over (`play.gameOver = true`)
 *  - leaves the final round dialog visible so players can review it;
 *    GameEndDialog comes after it
 *  - does NOT clear state, so users can keep browsing stats until they
 *    explicitly return to home
 *
 * Mount this hook in any component rendered while a play game is "started"
 * (currently `PlayTable` and `PlayPlayerRanking`). A ref guard ensures the
 * transition fires only once per game.
 */
import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { isGameLengthMet } from '../game/gameLength';
import { selectStatsWeight } from '../stats/statsSlice';
import {
  markGameOver,
  selectPlayGameOver,
  selectPlayLength,
} from './playSlice';
import { computePlayWeightedScores } from './weightedScore';
import type { RootState } from '../../app/store';

export function usePlayGameEnd(): void {
  const dispatch = useAppDispatch();
  const gameOver = useAppSelector(selectPlayGameOver);
  const length = useAppSelector(selectPlayLength);
  const seating = useAppSelector((s: RootState) => s.play.seating);
  const history = useAppSelector((s: RootState) => s.play.roundHistory);
  const weights = useAppSelector(selectStatsWeight);
  const triggeredRef = useRef(false);

  useEffect(() => {
    // Reset the latch when a new game starts (no history yet & not over).
    if (!gameOver && history.length === 0) {
      triggeredRef.current = false;
    }
  }, [gameOver, history.length]);

  useEffect(() => {
    if (gameOver) return;
    if (triggeredRef.current) return;
    if (!seating.length) return;

    const weighted = computePlayWeightedScores(history, seating, weights);
    const highest = seating.reduce(
      (best, id) => Math.max(best, weighted[id] ?? 0),
      0,
    );
    const reached = isGameLengthMet(length, history.length, highest);

    // Only trigger after the round has been fully scored to avoid firing
    // mid-turn. For 'firstTo10' / 'bo10' both rely on completed rounds.
    if (!reached) return;

    triggeredRef.current = true;
    dispatch(markGameOver());
  }, [
    gameOver,
    length,
    history,
    seating,
    weights,
    dispatch,
  ]);
}

export default usePlayGameEnd;
