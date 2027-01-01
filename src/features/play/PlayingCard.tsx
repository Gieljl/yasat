import React from 'react';
import { Box } from '@mui/material';
import { Card } from './engine/cards';
import { t } from '../../app/language';
import { useTheme } from '@mui/material/styles';
import { CARD_RED, INK, SERIF } from '../../app/design';
import { SuitIcon } from './SuitIcon';

export interface PlayingCardProps {
  card?: Card;
  /** Face-down back. */
  faceDown?: boolean;
  selected?: boolean;
  /** Draw attention — rendered with an orange ring to mark it as pickable. */
  pickable?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
}

const SIZES = {
  sm: { w: 40, h: 57, fs: 13, corner: 11 },
  md: { w: 62, h: 88, fs: 18, corner: 15 },
  lg: { w: 79, h: 114, fs: 22, corner: 18 },
};

/** In the new design the cards are larger and lie closer together. */
const NEW_SIZES: typeof SIZES = {
  sm: { w: 40, h: 57, fs: 20, corner: 20 },
  md: { w: 68, h: 98, fs: 26, corner: 25 },
  lg: { w: 80, h: 116, fs: 32, corner: 32 },
};

export const cardSize = (size: keyof typeof SIZES, isNew: boolean) =>
  (isNew ? NEW_SIZES : SIZES)[size];

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  faceDown = false,
  selected = false,
  pickable = false,
  disabled = false,
  onClick,
  size = 'md',
}) => {
  const theme = useTheme();
  const isNew = theme.design === 'new';
  const s = cardSize(size, isNew);
  const red = card ? card.suit === 'hearts' || card.suit === 'diamonds' : false;
  const clickable = !!onClick && !disabled;

  const label = card
    ? t('{rank} of {suit}', { rank: card.rank, suit: t(card.suit) })
    : faceDown
      ? t('face-down card')
      : t('empty');

  if (isNew) {
    const ringColor =
      (theme.palette.mode === 'dark' && theme.scheme?.ring) || theme.palette.primary.main;
    const ring = selected ? 4 : pickable || (faceDown && clickable) ? 3 : 0;
    return (
      <Box
        onClick={clickable ? onClick : undefined}
        role={clickable ? 'button' : undefined}
        aria-label={label}
        sx={{
          width: s.w,
          height: s.h,
          boxSizing: 'border-box',
          flexShrink: 0,
          position: 'relative',
          borderRadius: `${Math.max(5, s.w * 0.1)}px`,
          bgcolor: '#fff',
          color: red ? CARD_RED : INK,
          border: `1px solid ${INK}`,
          boxShadow: ring ? `0 0 0 ${ring}px ${ringColor}` : 'none',
          fontFamily: SERIF,
          fontWeight: 900,
          cursor: clickable ? 'pointer' : 'default',
          transform: selected ? 'translateY(-16px)' : 'none',
          transition: 'transform 120ms, box-shadow 120ms',
          userSelect: 'none',
          ...(faceDown && {
            p: size === 'sm' ? '2px' : '4px',
            backgroundClip: 'content-box',
            backgroundColor: theme.scheme?.back,
            backgroundImage: `repeating-linear-gradient(45deg, transparent 0 5px, ${theme.palette.primary.light} 5px 6px), repeating-linear-gradient(-45deg, transparent 0 5px, ${theme.palette.primary.light} 5px 6px)`,
            outline: '3px solid #fff',
            outlineOffset: '-4px',
          }),
        }}
      >
        {card && !faceDown && (
          <>
            <Box sx={{ position: 'absolute', top: '4%', left: '9%', fontSize: s.corner, lineHeight: 1.1 }}>
              {card.rank}
            </Box>
            <Box sx={{ position: 'absolute', bottom: '8%', right: '10%' }}>
              <SuitIcon suit={card.suit} size={s.w * 0.52} color="currentColor" />
            </Box>
          </>
        )}
      </Box>
    );
  }

  const border = selected
    ? '2px solid #7df3e1'
    : pickable
      ? '2px solid #ffb74d'
      : '1px solid #333';
  const boxShadow = selected
    ? '0 0 8px #7df3e1'
    : pickable
      ? '0 0 10px rgba(255, 183, 77, 0.75)'
      : '0 1px 3px rgba(0,0,0,0.4)';

  return (
    <Box
      onClick={clickable ? onClick : undefined}
      role={clickable ? 'button' : undefined}
      aria-label={label}
      sx={{
        width: s.w,
        height: s.h,
        borderRadius: 1.2,
        bgcolor: faceDown ? '#0f2e2a' : '#fafafa',
        color: red ? '#c62828' : '#212121',
        border,
        boxShadow,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        fontFamily: '"Space Grotesk", "Inter", "Helvetica Neue", Arial, system-ui, sans-serif',
        fontWeight: 800,
        letterSpacing: '-0.04em',
        fontSize: s.fs,
        cursor: clickable ? 'pointer' : 'default',
        opacity: disabled ? 0.35 : 1,
        transform: selected ? 'translateY(-8px)' : 'none',
        transition: 'transform 120ms, box-shadow 120ms',
        userSelect: 'none',
        flexShrink: 0,
        backgroundImage: faceDown
          ? 'repeating-linear-gradient(45deg, rgba(125,243,225,0.18) 0 6px, rgba(75,205,185,0.28) 6px 12px), linear-gradient(135deg, #0f2e2a 0%, #15463f 100%)'
          : 'none',
      }}
    >
      {card && !faceDown && (
        <>
          <Box
            sx={{
              position: 'absolute',
              top: 3,
              left: 4,
              fontSize: s.corner,
              lineHeight: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1px',
            }}
          >
            <span>{card.rank}</span>
            <SuitIcon suit={card.suit} size={s.corner} color={red ? '#c62828' : '#212121'} />
          </Box>
          <SuitIcon suit={card.suit} size={s.fs * 1.7} color={red ? '#c62828' : '#212121'} />
          <Box
            sx={{
              position: 'absolute',
              bottom: 3,
              right: 4,
              fontSize: s.corner,
              lineHeight: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1px',
              transform: 'rotate(180deg)',
            }}
          >
            <span>{card.rank}</span>
            <SuitIcon suit={card.suit} size={s.corner} color={red ? '#c62828' : '#212121'} />
          </Box>
        </>
      )}
    </Box>
  );
};

export default PlayingCard;
