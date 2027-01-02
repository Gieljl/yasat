import React from 'react';
import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { goHome, startGame, setGameLength } from '../game/gameSlice';
import { GAME_LENGTH_OPTIONS, GAME_LENGTH_DESCRIPTION, type GameLength } from '../game/gameLength';
import { changeSettings, selectSettings } from '../settings/settingsSlice';
import { initGame } from './playSlice';
import { HUMAN_NAME } from './playText';
import type { Difficulty } from './ai/botPolicy';
import '../../App.css';
import { Logo } from '../../components/Logo';
import { useIsNewDesign } from '../../app/design';
import { t, type Text } from '../../app/language';

const BOT_NAMES = [
  'Sanne',
  'Daan',
  'Lotte',
  'Jeroen',
  'Femke',
  'Bram',
  'Fleur',
  'Thijs',
  'Anouk',
  'Sven',
  'Eva',
  'Niels',
  'Marieke',
  'Joris',
  'Bas',
  'Lieke',
  'Pieter',
  'Esmee',
  'Tim',
  'Noa',
];

/** Fisher–Yates shuffle returning a new array. */
function shuffled<T>(arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const PlayCreator: React.FC = () => {
  const dispatch = useAppDispatch();
  const isNew = useIsNewDesign();
  const { bots } = useAppSelector(selectSettings);
  const [numBots, setNumBots] = React.useState(bots.count);
  const [difficulty, setDifficulty] = React.useState<Difficulty>(bots.difficulty);
  const [length, setLength] = React.useState<GameLength>(bots.length);

  const difficultyHint: Record<Difficulty, Text> = {
    easy: 'Easy: bots play simpler and declare Yasat earlier.',
    normal: 'Normal: bots play for weighted stats and better long-term value.',
    godlike: 'Godlike: bots use one-turn lookahead and optimise for weighted stats.',
  };

  const start = () => {
    const picks = shuffled(BOT_NAMES);
    const opponents = Array.from({ length: numBots }, (_, i) => ({
      name: picks[i] ?? `Bot${i + 1}`,
      isBot: true,
    }));
    const players = [
      { name: HUMAN_NAME, isBot: false },
      ...opponents,
    ];
    dispatch(
      initGame({
        players,
        humanIndex: 0,
        difficulty,
        length,
      }),
    );
    dispatch(changeSettings({ bots: { count: numBots, difficulty, length } }));
    dispatch(setGameLength(length));
    dispatch(startGame());
  };

  return (
    <>
      <IconButton
        aria-label={t('Back to home')}
        color="primary"
        onClick={() => dispatch(goHome())}
        sx={{ position: 'absolute', top: 8, left: 8 }}
      >
        <ArrowBackIcon />
      </IconButton>
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2.5, mb: -2 }}>
        <Logo size="small" />
      </Box>
      <Stack
        direction="column"
        alignItems="center"
        spacing={3}
        sx={{
          width: '100%',
          pt: 4,
          pb: 10,
          maxWidth: 360,
          mx: 'auto',
          px: 2,
          // On one big card.
          ...(isNew && {
            width: 'min(360px, 92vw)',
            boxSizing: 'border-box',
            flexShrink: 0,
            bgcolor: 'background.paper',
            borderRadius: 2,
            pb: 4,
            mt: 5,
            mb: 12,
          }),
        }}
      >
      <Typography variant="h6" color="primary">
        {t('Play vs. AI')}
      </Typography>

      <Stack direction="row" spacing={2} alignItems="center">
        <Typography>{t('Opponents:')}</Typography>
        <IconButton
          size="small"
          aria-label={t('Fewer opponents')}
          onClick={() => setNumBots((n) => Math.max(1, n - 1))}
          disabled={numBots <= 1}
        >
          <RemoveIcon />
        </IconButton>
        <Typography variant="h6" sx={{ minWidth: 24, textAlign: 'center' }}>
          {numBots}
        </Typography>
        <IconButton
          size="small"
          aria-label={t('More opponents')}
          onClick={() => setNumBots((n) => Math.min(3, n + 1))}
          disabled={numBots >= 3}
        >
          <AddIcon />
        </IconButton>
      </Stack>

      <Stack direction="row" spacing={2} alignItems="center">
        <Typography>{t('Difficulty:')}</Typography>
        <Select
          size="small"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as Difficulty)}
        >
          <MenuItem value="easy">{t('Easy')}</MenuItem>
          <MenuItem value="normal">{t('Normal')}</MenuItem>
          <MenuItem value="godlike">{t('Godlike')}</MenuItem>
        </Select>
      </Stack>

      <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 320, textAlign: 'center', mt: -1 }}>
        {t(difficultyHint[difficulty])}
      </Typography>

      <Stack direction="row" spacing={2} alignItems="center">
        <Typography>{t('Length:')}</Typography>
        <Select
          size="small"
          value={length}
          onChange={(e) => setLength(e.target.value as GameLength)}
        >
          {GAME_LENGTH_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {t(opt.label)}
            </MenuItem>
          ))}
        </Select>
      </Stack>

      <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 320, textAlign: 'center', mt: -1 }}>
        {t(GAME_LENGTH_DESCRIPTION[length])}
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
        <Button variant="contained" size="large" onClick={start}>
          {t('Start game')}
        </Button>
      </Box>
    </Stack>
    </>
  );
};

export default PlayCreator;
