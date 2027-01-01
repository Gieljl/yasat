import React from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { goHome } from '../game/gameSlice';
import {
  beginNextRound,
  clearRoundResult,
  endGame,
  selectPlayGameOver,
  selectPlayLastRoundResult,
  selectPlayNames,
  selectPlayRound,
  selectPlayTotals,
} from './playSlice';
import PlayingCard from './PlayingCard';
import { sortHand } from './engine/cards';
import { playSound, selectSoundOn } from './sounds';
import { selectPlayStandings } from './standings';
import { shownName } from './playText';
import { EVENT_LABELS } from './eventLabels';
import { t } from '../../app/language';

export const RoundEndDialog: React.FC = () => {
  const dispatch = useAppDispatch();
  const result = useAppSelector(selectPlayLastRoundResult);
  const names = useAppSelector(selectPlayNames);
  const totals = useAppSelector(selectPlayTotals);
  const round = useAppSelector(selectPlayRound);
  const gameOver = useAppSelector(selectPlayGameOver);
  const soundOn = useAppSelector(selectSoundOn);
  const won = useAppSelector((s) => selectPlayStandings(s)[0]?.id === s.play.humanId);

  if (!result) return null;

  const handByPlayer = new Map(
    (round?.players ?? []).map((p) => [p.id, p.hand]),
  );

  const handleNext = () => {
    dispatch(clearRoundResult());
    if (gameOver) {
      // GameEndDialog opens now.
      if (soundOn) playSound(won ? 'win' : 'lose');
      return;
    }
    dispatch(beginNextRound());
  };

  const handleEnd = () => {
    dispatch(endGame());
    dispatch(goHome());
  };

  return (
    <Dialog open={true} maxWidth="sm" fullWidth>
      <DialogTitle>
        {t('Round {round}', { round: result.roundIndex + 1 })} — {result.callerWon ? 'Yasat!' : 'Owned!'}
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
          {t('Caller: {name}', { name: shownName(names[result.callerId] ?? result.callerId) })}
        </Typography>
        <List dense disablePadding>
          {result.perPlayer.map((p) => {
            const hand = handByPlayer.get(p.playerId) ?? [];
            return (
              <ListItem
                key={p.playerId}
                alignItems="flex-start"
                sx={{ flexDirection: 'column', alignItems: 'stretch', px: 0, py: 1 }}
              >
                <ListItemText
                  primary={
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="baseline"
                      flexWrap="wrap"
                      useFlexGap
                    >
                      <Typography sx={{ fontWeight: 600 }}>
                        {shownName(names[p.playerId] ?? p.playerId)}
                        {p.playerId === result.callerId && ` ${t('(caller)')}`}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {t('hand {hand} · +{added} · total {total}', {
                          hand: p.handPoints,
                          added: p.pointsAdded,
                          total: totals[p.playerId] ?? p.newTotal,
                        })}
                      </Typography>
                    </Stack>
                  }
                  secondary={
                    p.events.length > 0
                      ? p.events.map((e) => EVENT_LABELS[e]).join(' · ')
                      : null
                  }
                />
                {hand.length > 0 && (
                  <Stack
                    direction="row"
                    spacing={0.5}
                    flexWrap="wrap"
                    useFlexGap
                    sx={{ mt: 1 }}
                  >
                    {sortHand(hand).map((c) => (
                      <PlayingCard key={c.id} card={c} size="sm" />
                    ))}
                  </Stack>
                )}
              </ListItem>
            );
          })}
        </List>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleEnd}>{t('End Game')}</Button>
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" onClick={handleNext}>
          {gameOver ? t('Show Final Results') : t('Next Round')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RoundEndDialog;
