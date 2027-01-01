import type { AppDispatch, RootState } from '../../app/store';
import { setGameView } from '../game/gameSlice';
import { initGame } from './playSlice';

/** A new game against the same bots, as difficult and as long. */
export const playAgain = () => (dispatch: AppDispatch, getState: () => RootState) => {
  const { seating, playerNames, humanId, difficulty, length } = getState().play;
  dispatch(
    initGame({
      players: seating.map((id) => ({ name: playerNames[id], isBot: id !== humanId })),
      humanIndex: seating.findIndex((id) => id === humanId),
      difficulty,
      length,
    }),
  );
  dispatch(setGameView('play'));
};
