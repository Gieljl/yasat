import type { RootState } from '../../app/store';
import { selectStatsWeight } from '../stats/statsSlice';
import type { PlayerId } from './engine/round';
import { computePlayWeightedScores } from './weightedScore';

export interface Standing {
  id: PlayerId;
  weighted: number;
  total: number;
}

/** Best first: the highest weighted score, and if equal the lowest total. */
export function selectPlayStandings(state: Pick<RootState, 'play' | 'stats'>): Standing[] {
  const { seating, roundHistory, cumulativeTotals } = state.play;
  const weighted = computePlayWeightedScores(roundHistory, seating, selectStatsWeight(state as RootState));
  return seating
    .map((id) => ({ id, weighted: weighted[id] ?? 0, total: cumulativeTotals[id] ?? 0 }))
    .sort((a, b) => b.weighted - a.weighted || a.total - b.total);
}
