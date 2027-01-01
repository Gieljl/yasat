import React from 'react';
import { Button, useTheme } from '@mui/material';
import StyleIcon from '@mui/icons-material/Style';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import ReplayIcon from '@mui/icons-material/Replay';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { t } from '../../app/language';
import { goHome, setGameView } from '../game/gameSlice';
import { RankingView } from '../players/RankingView';
import {
  endGame,
  selectPlayGameOver,
  selectPlayLength,
  selectPlayNames,
  selectPlayState,
} from './playSlice';
import { playAgain } from './playAgain';
import { shownName } from './playText';
import { usePlayGameEnd } from './usePlayGameEnd';
import { toRounds } from './weightedScore';

/** Shared color palette for bot avatars (stable by index). */
const BOT_COLORS = ['#e57373', '#64b5f6', '#81c784', '#ffb74d', '#ba68c8', '#4db6ac'];

/** The ranking of a game against the bots. */
export function PlayPlayerRanking() {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const names = useAppSelector(selectPlayNames);
  const gameOver = useAppSelector(selectPlayGameOver);
  const length = useAppSelector(selectPlayLength);
  const { seating, humanId, roundHistory } = useAppSelector(selectPlayState);

  usePlayGameEnd();

  const rounds = React.useMemo(() => toRounds(roundHistory, seating), [roundHistory, seating]);
  const players = seating.map((id, seat) => ({
    id: seat + 1,
    name: shownName(names[id] ?? id),
    color: id === humanId ? theme.palette.primary.main : BOT_COLORS[seat % BOT_COLORS.length],
  }));

  const returnHome = () => {
    dispatch(endGame());
    dispatch(goHome());
  };

  return (
    <RankingView
      players={players}
      rounds={rounds}
      length={length}
      emptyText={t('Play a round to see stats')}
      top={
        gameOver && (
          <Button
            variant="contained"
            startIcon={<ReplayIcon />}
            onClick={() => dispatch(playAgain())}
            sx={{ alignSelf: 'center' }}
          >
            {t('Play again')}
          </Button>
        )
      }
      actions={
        <Button
          size="small"
          variant="contained"
          startIcon={gameOver ? <ExitToAppIcon /> : <StyleIcon />}
          onClick={() => (gameOver ? returnHome() : dispatch(setGameView('play')))}
          sx={{ ml: 1 }}
        >
          {gameOver ? t('Home') : t('Table')}
        </Button>
      }
    />
  );
}

export default PlayPlayerRanking;
