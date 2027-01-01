import type { Suit } from './engine/cards';

const SUIT_PATHS: Record<Suit, string> = {
  // Modern, slightly rounded/geometric suit silhouettes.
  spades:
    'M12 2 C 7 8, 2 12, 2 16 a 4 4 0 0 0 7 2.8 C 8.6 20, 8 21, 7 22 h 10 c -1 -1 -1.6 -2 -2 -3.2 A 4 4 0 0 0 22 16 c 0 -4 -5 -8 -10 -14 z',
  hearts:
    'M12 21 C 4 14, 2 10, 2 7 a 5 5 0 0 1 10 -1 a 5 5 0 0 1 10 1 c 0 3 -2 7 -10 14 z',
  diamonds:
    'M12 2 L 22 12 L 12 22 L 2 12 Z',
  clubs:
    'M12 2 a 4 4 0 0 1 3.8 5.2 A 4 4 0 1 1 15 14.5 c 0.3 1 1 2 2 3.5 H 7 c 1 -1.5 1.7 -2.5 2 -3.5 a 4 4 0 1 1 -0.8 -7.3 A 4 4 0 0 1 12 2 z',
};

interface Props {
  suit: Suit;
  size: number;
  color: string;
  /** A thin line around it, for a light color on a white card. */
  outline?: string;
}

export const SuitIcon = ({ suit, size, color, outline }: Props) => (
  <svg width={size} height={size} viewBox="0 0 24 24" overflow="visible" aria-hidden="true" style={{ display: 'block' }}>
    <path d={SUIT_PATHS[suit]} fill={color} stroke={outline} strokeWidth={outline && 1.3} strokeLinejoin="round" />
  </svg>
);
