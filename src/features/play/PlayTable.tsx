import React from 'react';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
  type SxProps,
  type Theme,
} from '@mui/material';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import { useSnackbar } from 'notistack';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { goHome, setGameView } from '../game/gameSlice';
import { useIsNewDesign } from '../../app/design';
import { Logo } from '../../components/Logo';
import PlayingCard, { cardSize } from './PlayingCard';
import { classifyDiscard, pickableFromDiscard } from './engine/combos';
import { Card, handPoints, sortHand } from './engine/cards';
import {
  clearError,
  clearLastEvents,
  endGame,
  selectPlayCurrentPlayerId,
  selectPlayHumanId,
  selectPlayLastError,
  selectPlayLastEvents,
  selectPlayLog,
  selectPlayNames,
  selectPlayRound,
  submitAction,
} from './playSlice';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { HUMAN_NAME, eventText, shownName, turnHint } from './playText';
import GameEndDialog from './GameEndDialog';
import { usePlaySounds } from './sounds';
import { useBotDriver } from './useBotDriver';
import { usePlayGameEnd } from './usePlayGameEnd';
import RoundEndDialog from './RoundEndDialog';
import AceChoiceDialog from './AceChoiceDialog';
import { selectSettings } from '../settings/settingsSlice';
import { selectStatsWeight } from '../stats/statsSlice';
import { computePlayWeightedScores } from './weightedScore';
import { selectPlayLength } from './playSlice';
import { GameProgressIndicator } from '../game/GameProgressIndicator';
import { t } from '../../app/language';

export const PlayTable: React.FC = () => {
  const theme = useTheme();
  const isNew = useIsNewDesign();
  const dispatch = useAppDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const round = useAppSelector(selectPlayRound);
  const humanId = useAppSelector(selectPlayHumanId);
  const currentId = useAppSelector(selectPlayCurrentPlayerId);
  const error = useAppSelector(selectPlayLastError);
  const log = useAppSelector(selectPlayLog);
  const lastEvents = useAppSelector(selectPlayLastEvents);
  const totals = useAppSelector((s) => s.play.cumulativeTotals);
  const thinking = useAppSelector((s) => s.play.thinkingPlayerId);
  const history = useAppSelector((s) => s.play.roundHistory);
  const statsWeights = useAppSelector(selectStatsWeight);
  const length = useAppSelector(selectPlayLength);
  const names = useAppSelector(selectPlayNames);
  const { lessMotion } = useAppSelector(selectSettings);

  useBotDriver();
  usePlayGameEnd();
  usePlaySounds();

  const [leaving, setLeaving] = React.useState(false);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  // --- Card-flight animations -------------------------------------------------
  // We keep refs to the deck, the discard area, the human hand row, and each
  // opponent's card stack so we can compute pixel-space source/target rects
  // for each event and animate transient "flyer" cards between them.
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const deckRef = React.useRef<HTMLDivElement | null>(null);
  const discardRef = React.useRef<HTMLDivElement | null>(null);
  const humanHandRef = React.useRef<HTMLDivElement | null>(null);
  const opponentRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  interface Flyer {
    id: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    card?: Card;
    faceDown: boolean;
    delay: number;
  }
  const [flyers, setFlyers] = React.useState<Flyer[]>([]);
  const flyerSeqRef = React.useRef(0);

  React.useLayoutEffect(() => {
    if (!lastEvents.length) return;
    const clearEvents = () => dispatch(clearLastEvents());
    if (lessMotion) {
      clearEvents();
      return;
    }
    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!containerRect) {
      clearEvents();
      return;
    }
    const centerOf = (el: HTMLElement | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left + r.width / 2 - containerRect.left,
        y: r.top + r.height / 2 - containerRect.top,
      };
    };
    const playerCenter = (playerId: string) => {
      if (playerId === humanId) return centerOf(humanHandRef.current);
      return centerOf(opponentRefs.current[playerId] ?? null);
    };

    const newFlyers: Flyer[] = [];
    for (const ev of lastEvents) {
      if (ev.type === 'discarded') {
        const from = playerCenter(ev.playerId);
        const to = centerOf(discardRef.current);
        if (!from || !to) continue;
        ev.cards.forEach((card, i) => {
          newFlyers.push({
            id: `fly-${flyerSeqRef.current++}`,
            fromX: from.x,
            fromY: from.y,
            toX: to.x + (i - (ev.cards.length - 1) / 2) * 10,
            toY: to.y,
            card,
            faceDown: false,
            delay: i * 60,
          });
        });
      } else if (ev.type === 'drewFromDeck') {
        const from = centerOf(deckRef.current);
        const to = playerCenter(ev.playerId);
        if (!from || !to) continue;
        newFlyers.push({
          id: `fly-${flyerSeqRef.current++}`,
          fromX: from.x,
          fromY: from.y,
          toX: to.x,
          toY: to.y,
          faceDown: true,
          delay: 120,
        });
      } else if (ev.type === 'drewFromDiscard') {
        const from = centerOf(discardRef.current);
        const to = playerCenter(ev.playerId);
        if (!from || !to) continue;
        newFlyers.push({
          id: `fly-${flyerSeqRef.current++}`,
          fromX: from.x,
          fromY: from.y,
          toX: to.x,
          toY: to.y,
          // Hide opponent draws so the human can't see what was taken.
          card: ev.playerId === humanId ? ev.card : undefined,
          faceDown: ev.playerId !== humanId,
          delay: 120,
        });
      }
    }

    if (newFlyers.length) {
      setFlyers((prev) => [...prev, ...newFlyers]);
      const ids = new Set(newFlyers.map((f) => f.id));
      const maxDelay = newFlyers.reduce((m, f) => Math.max(m, f.delay), 0);
      const cleanup = window.setTimeout(
        () => setFlyers((prev) => prev.filter((f) => !ids.has(f.id))),
        700 + maxDelay,
      );
      clearEvents();
      return () => window.clearTimeout(cleanup);
    }
    clearEvents();
  }, [lastEvents, dispatch, humanId, lessMotion]);

  React.useEffect(() => {
    setSelected(new Set());
  }, [currentId, round?.phase]);

  React.useEffect(() => {
    if (error) {
      enqueueSnackbar(error, { variant: 'warning' });
      dispatch(clearError());
    }
  }, [error, enqueueSnackbar, dispatch]);

  if (!round) {
    return (
      <Stack alignItems="center" sx={{ pt: 8 }} spacing={2}>
        <Typography>{t('No play game in progress.')}</Typography>
        <Button variant="contained" onClick={() => dispatch(goHome())}>
          {t('Home')}
        </Button>
      </Stack>
    );
  }

  const human = round.players.find((p) => p.id === humanId);
  const isMyTurn = currentId === humanId && round.phase === 'in-progress';
  const humanHand = human?.hand ?? [];
  const selectedCards: Card[] = humanHand.filter((c) => selected.has(c.id));
  const discardShape = classifyDiscard(selectedCards);
  const canDiscard = isMyTurn && discardShape !== null && selectedCards.length > 0;
  const myPoints = handPoints(humanHand);
  const canYasat = isMyTurn && myPoints <= 7;

  const topPly = round.discardPlies[round.discardPlies.length - 1] ?? [];
  const pickable = new Set(pickableFromDiscard(topPly).map((c) => c.id));

  const toggleCard = (id: string) => {
    if (!isMyTurn) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const drawFromDeck = () => {
    if (!canDiscard) return;
    dispatch(
      submitAction({
        type: 'discardThenDraw',
        discard: selectedCards,
        drawFrom: 'deck',
      }),
    );
  };

  const drawFromDiscard = (cardId: string) => {
    if (!canDiscard) {
      enqueueSnackbar(t('Select a valid discard first'), { variant: 'info' });
      return;
    }
    dispatch(
      submitAction({
        type: 'discardThenDraw',
        discard: selectedCards,
        drawFrom: { fromDiscardId: cardId },
      }),
    );
  };

  const declareYasat = () => {
    dispatch(submitAction({ type: 'declareYasat' }));
  };

  const opponents = round.players.filter((p) => p.id !== humanId);

  // Weighted score per player, computed exactly like PlayPlayerRanking /
  // PlayerRanking so the chip matches the stats view.
  const weightedById = computePlayWeightedScores(
    history,
    round.players.map((p) => p.id),
    statsWeights,
  );

  return (
    <Box ref={containerRef} sx={{ width: '100%', pb: 10, pt: 0, px: 0, position: 'relative' }}>
      {/* Top bar with logo, stats + quit buttons (matches PlayPlayerRanking) */}
      <Stack
        direction="row"
        sx={{
          minWidth: '100%',
          zIndex: 2,
          maxWidth: '100%',
          position: 'fixed',
          top: 0,
          left: 0,
          overflowX: 'visible',
          overflowY: 'hidden',
          bgcolor: isNew ? 'background.default' : 'background.paper',
          ...(isNew && { pb: 1, borderBottom: 1, borderColor: 'divider' }),
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        <Stack direction="row" mt={1} alignItems="center" spacing={1} sx={{ pl: 1, pr: 1, flex: 1 }}>
          <Logo size="small" />
          <Tooltip title={t('Show weighted stats view')}>
            <Button
              size="small"
              variant="contained"
              color="primary"
              startIcon={<QueryStatsIcon />}
              onClick={() => dispatch(setGameView('new'))}
            >
              {t('Stats')}
            </Button>
          </Tooltip>
          <Box sx={{ flex: 1 }} />
          <Tooltip title={t('End Game')}>
            <IconButton
              size="small"
              sx={{ color: theme.palette.primary.main }}
              onClick={() => setLeaving(true)}
              aria-label={t('End Game')}
            >
              <ExitToAppIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Box sx={{ height: isNew ? 76 : 64 }} />

      {/* Opponents row */}
      <Stack
        direction="row"
        spacing={1}
        justifyContent="center"
        alignItems="flex-start"
        flexWrap="wrap"
        useFlexGap
        sx={{ mb: 2, px: 1 }}
      >
        {opponents.map((p) => (
          <Stack key={p.id} alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <Typography
                variant="body2"
                sx={{
                  fontWeight: currentId === p.id ? 700 : 400,
                  color: currentId === p.id ? theme.palette.primary.main : 'text.primary',
                  whiteSpace: 'nowrap',
                }}
              >
                {shownName(p.name)}
                {thinking === p.id && ' …'}
              </Typography>
              <Chip
                size="small"
                label={weightedById[p.id] ?? 0}
                color="primary"
                variant="filled"
                sx={{ height: 18, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }}
              />
            </Stack>
            <Stack
              direction="row"
              spacing={-1.5}
              ref={(el: HTMLDivElement | null) => {
                opponentRefs.current[p.id] = el;
              }}
            >
              {p.hand.map((c, i) => (
                <FannedCard key={c.id} index={i} count={p.hand.length} degrees={isNew ? 9 : 0}>
                  <PlayingCard faceDown size="sm" />
                </FannedCard>
              ))}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {t('total {points}', { points: totals[p.id] ?? 0 })}
            </Typography>
          </Stack>
        ))}
      </Stack>

      {/* Center: deck + discard */}
      <Stack direction="row" spacing={3} justifyContent="center" alignItems="center" sx={{ mb: 2 }}>
        <Stack alignItems="center" ref={deckRef}>
          <Tooltip title={canDiscard ? t('Draw from deck') : t('Select a valid discard first')}>
            <span>
              <PlayingCard
                faceDown
                size="md"
                onClick={canDiscard ? drawFromDeck : undefined}
                disabled={!canDiscard}
              />
            </span>
          </Tooltip>
          <Typography variant="caption" color="text.secondary" sx={{ mt: isNew ? 0.75 : 0 }}>
            {t('deck {count}', { count: round.drawPile.length })}
          </Typography>
        </Stack>

        <Stack alignItems="center" ref={discardRef}>
          <Stack direction="row" spacing={pickable.size > 1 ? 0.5 : -1.5}>
            {topPly.length === 0 ? (
              <Box sx={{ width: cardSize('md', isNew).w, height: cardSize('md', isNew).h }} />
            ) : (
              topPly.map((c) => {
                const isPickable = pickable.has(c.id) && isMyTurn && canDiscard;
                return (
                  <PlayingCard
                    key={c.id}
                    card={c}
                    size="md"
                    pickable={isPickable}
                    onClick={
                      pickable.has(c.id) && isMyTurn ? () => drawFromDiscard(c.id) : undefined
                    }
                    disabled={!pickable.has(c.id) || !isMyTurn}
                  />
                );
              })
            )}
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ mt: isNew ? 0.75 : 0 }}>
            {topPly.length > 1 ? t('discard · tap a glowing card to take it') : t('discard')}
          </Typography>
        </Stack>
      </Stack>

      {/* Your hand */}
      <Box sx={{ px: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ mb: 0.5 }}>
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: isMyTurn ? 700 : 400,
              color: isMyTurn ? theme.palette.primary.main : 'text.primary',
            }}
          >
            {shownName(human?.name ?? HUMAN_NAME)}
          </Typography>
          {humanId && (
            <Chip
              size="small"
              label={weightedById[humanId] ?? 0}
              color="primary"
              variant="filled"
              sx={{ height: 20, '& .MuiChip-label': { px: 0.75, fontSize: 11 } }}
            />
          )}
          <Typography variant="caption" color="text.secondary">
            {t('hand {hand} · total {total}', { hand: myPoints, total: totals[humanId ?? ''] ?? 0 })}
          </Typography>
          {isMyTurn && <Chip size="small" label={t('Your turn')} color="primary" />}
          {discardShape && (
            <Chip size="small" variant="outlined" label={t(discardShape)} />
          )}
        </Stack>

        {/* Room for two lines, so the cards stay put. */}
        <Typography
          variant="body2"
          color="text.secondary"
          aria-live="polite"
          sx={{ textAlign: 'center', minHeight: '2.9em', maxWidth: 360, mx: 'auto' }}
        >
          {isMyTurn && turnHint(selectedCards, canYasat)}
        </Typography>

        <Stack
          direction="row"
          spacing={isNew ? -1 : 1}
          flexWrap={isNew ? 'nowrap' : 'wrap'}
          justifyContent="center"
          useFlexGap={!isNew}
          sx={isNew ? { pt: 2.5, pb: 2 } : { pt: 1 }}
          ref={humanHandRef}
        >
          {sortHand(humanHand).map((c, i) => (
            <FannedCard key={c.id} index={i} count={humanHand.length} degrees={isNew ? 6 : 0}>
              <PlayingCard
                card={c}
                size={isNew ? 'lg' : 'md'}
                selected={selected.has(c.id)}
                onClick={() => toggleCard(c.id)}
                disabled={!isMyTurn}
              />
            </FannedCard>
          ))}
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          justifyContent="center"
          flexWrap={isNew ? 'nowrap' : 'wrap'}
          useFlexGap
          sx={isNew ? barButtons : { mt: 2 }}
        >
          <Button
            variant={isNew ? 'outlined' : 'contained'}
            size="small"
            disabled={!canDiscard}
            onClick={drawFromDeck}
          >
            {t('Discard & Draw')}
          </Button>
          <Button
            variant="contained"
            size="small"
            color="secondary"
            disabled={!canYasat}
            onClick={declareYasat}
          >
            {t('Declare Yasat')}
          </Button>
        </Stack>
      </Box>

      {/* Action log */}
      {log.length > 0 && (
        <Box sx={{ mt: 2, px: 1, maxWidth: 520, mx: 'auto' }}>
          <Typography variant="caption" color="text.secondary">
            {t('Log')}
          </Typography>
          <Box
            sx={{
              maxHeight: 100,
              overflowY: 'auto',
              bgcolor: 'rgba(0,0,0,0.15)',
              borderRadius: 1,
              px: 1.5,
              py: 0.5,
            }}
          >
            {log.slice(-8).map((e) => (
              <Typography key={e.id} variant="caption" display="block">
                {eventText(e.event, names)}
              </Typography>
            ))}
          </Box>
        </Box>
      )}

      <GameProgressIndicator
        roundsPlayed={history.length}
        length={length}
      />

      {/* Card-flight animation overlay (above table, below dialogs). */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
          zIndex: 5,
        }}
      >
        {flyers.map((f) => (
          <FlyerCard key={f.id} flyer={f} />
        ))}
      </Box>

      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        onConfirm={() => {
          dispatch(endGame());
          dispatch(goHome());
        }}
        title={t('End this game?')}
        text={t('The scores of this game are deleted.')}
        action={t('End Game')}
      />
      <AceChoiceDialog />
      <RoundEndDialog />
      <GameEndDialog />
    </Box>
  );
};

/** In the new design the buttons of your turn are in the bar at the bottom, beside the menu. */
const barButtons: SxProps<Theme> = {
  position: 'fixed',
  bottom: 0,
  left: 64,
  right: 0,
  height: 64,
  px: 1.5,
  alignItems: 'center',
  zIndex: (theme) => theme.zIndex.appBar + 1,
  '& > *': { flex: 1, maxWidth: 240, height: 48, lineHeight: 1.15 },
  '& .MuiButton-outlined, & .MuiButton-outlined:hover': { color: 'primary.light', borderColor: 'currentColor' },
  '& .Mui-disabled, & .MuiButton-outlined.Mui-disabled': {
    color: 'rgba(255,255,255,.5)',
    borderColor: 'rgba(255,255,255,.3)',
  },
  '& .MuiButton-contained.Mui-disabled': {
    color: 'rgba(255,255,255,.5)',
    bgcolor: 'rgba(255,255,255,.14)',
  },
};

interface FannedCardProps {
  index: number;
  count: number;
  /** Between one card and the next. 0: in a straight row. */
  degrees: number;
  children: React.ReactElement;
}

/** A card in a hand that is held as a fan. */
const FannedCard: React.FC<FannedCardProps> = ({ index, count, degrees, children }) => {
  if (!degrees) return children;
  const fromMiddle = index - (count - 1) / 2;
  return (
    <Box
      sx={{
        transform: `rotate(${fromMiddle * degrees}deg) translateY(${fromMiddle ** 2 * (degrees > 6 ? 2 : 4)}px)`,
      }}
    >
      {children}
    </Box>
  );
};

interface FlyerCardProps {
  flyer: {
    id: string;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    card?: Card;
    faceDown: boolean;
    delay: number;
  };
}


const FlyerCard: React.FC<FlyerCardProps> = ({ flyer }) => {
  const { w, h } = cardSize('md', useIsNewDesign());
  const [arrived, setArrived] = React.useState(false);
  React.useLayoutEffect(() => {
    // Trigger transition on the next paint frame.
    const id = window.requestAnimationFrame(() => setArrived(true));
    return () => window.cancelAnimationFrame(id);
  }, []);
  const x = arrived ? flyer.toX : flyer.fromX;
  const y = arrived ? flyer.toY : flyer.fromY;
  return (
    <Box
      sx={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: `translate(${x - w / 2}px, ${y - h / 2}px)`,
        transition: `transform 600ms cubic-bezier(.4,.9,.3,1) ${flyer.delay}ms, opacity 200ms ease-out ${flyer.delay + 500}ms`,
        opacity: arrived ? 0 : 1,
        willChange: 'transform, opacity',
      }}
    >
      <PlayingCard card={flyer.card} faceDown={flyer.faceDown} size="md" />
    </Box>
  );
};

export default PlayTable;
