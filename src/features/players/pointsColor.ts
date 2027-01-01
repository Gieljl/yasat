/** Green for a total that is 0 or one step from a special round; pink when 100 comes near. */
export function pointsColor(score: number): 'success' | 'secondary' | 'default' {
  if (score === 0 || score === 15 || score === 65 || score === 69) return 'success';
  return score > 60 ? 'secondary' : 'default';
}
