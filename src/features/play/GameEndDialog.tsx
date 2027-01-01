import React from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ReplayIcon from '@mui/icons-material/Replay';
import ConfettiExplosion from 'react-confetti-explosion';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { useIsNewDesign } from '../../app/design';
import { goHome, setGameView } from '../game/gameSlice';
import { selectSettings } from '../settings/settingsSlice';
import { endGame, selectPlayGameOver, selectPlayLastRoundResult, selectPlayNames } from './playSlice';
import { shownName } from './playText';
import { selectPlayStandings } from './standings';
import { playAgain } from './playAgain';
import { t } from '../../app/language';

/** The end of a game: who won, the standings, and another game. */
export const GameEndDialog: React.FC = () => {
  const dispatch = useAppDispatch();
  const gameOver = useAppSelector(selectPlayGameOver);
  const lastRound = useAppSelector(selectPlayLastRoundResult);
  const names = useAppSelector(selectPlayNames);
  const play = useAppSelector((s) => s.play);
  const weights = useAppSelector((s) => s.stats);
  const isNew = useIsNewDesign();
  const { lessMotion } = useAppSelector(selectSettings);

  // The result of the last round comes first.
  if (!gameOver || lastRound) return null;

  const standings = selectPlayStandings({ play, stats: weights });
  const winner = standings[0];
  if (!winner) return null;
  const won = winner.id === play.humanId;

  return (
    <Dialog open fullWidth maxWidth="xs" aria-labelledby="game-end-title">
      <DialogTitle id="game-end-title" sx={{ textAlign: 'center' }}>
        <EmojiEventsIcon color="primary" sx={{ fontSize: 48, display: 'block', mx: 'auto' }} />
        {won && !lessMotion && (
          <ConfettiExplosion
            force={0.5}
            duration={3000}
            particleCount={60}
            width={400}
            zIndex={2000}
            colors={[isNew ? '#4f8cff' : '#7df3e1', '#f50057', '#FFC700']}
            style={{ position: 'absolute', left: '50%', top: 60 }}
          />
        )}
        {won ? t('You win the game!') : t('{name} wins the game', { name: shownName(names[winner.id]) })}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={1}>
          {standings.map((s, i) => (
            <Stack
              key={s.id}
              direction="row"
              spacing={1}
              alignItems="baseline"
              sx={{ fontWeight: s.id === play.humanId ? 700 : 400 }}
            >
              <span>{i + 1}.</span>
              <Typography sx={{ flex: 1, fontWeight: 'inherit' }} noWrap>
                {shownName(names[s.id])}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('total {points}', { points: s.total })}
              </Typography>
              <Typography color="primary" sx={{ fontWeight: 700, minWidth: 28, textAlign: 'right' }}>
                {s.weighted}
              </Typography>
            </Stack>
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2 }}>
          {t('The highest weighted score wins; if equal, the lowest total.')}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ flexDirection: 'column', gap: 1, p: 2, '& > :not(style)': { m: 0 } }}>
        <Button
          fullWidth
          variant="contained"
          size="large"
          startIcon={<ReplayIcon />}
          onClick={() => dispatch(playAgain())}
        >
          {t('Play again')}
        </Button>
        <Button fullWidth onClick={() => dispatch(setGameView('new'))}>
          {t('Stats')}
        </Button>
        <Button
          fullWidth
          onClick={() => {
            dispatch(endGame());
            dispatch(goHome());
          }}
        >
          {t('Home')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default GameEndDialog;
