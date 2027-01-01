import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import gameReducer from '../game/gameSlice';
import statsReducer from '../stats/statsSlice';
import settingsReducer from '../settings/settingsSlice';
import playReducer, { initGame, markGameOver, restoreGame } from './playSlice';
import { setLanguage } from '../../app/language';
import { GameEndDialog } from './GameEndDialog';
import { roundSound } from './sounds';
import { turnHint } from './playText';
import { discardProblem } from './engine/combos';
import { sortHand, type Card } from './engine/cards';

const card = (id: string): Card => {
  const [suit, rank] = id.split('-');
  return { id, suit, rank } as Card;
};
const cards = (...ids: string[]) => ids.map(card);

beforeEach(() => setLanguage('en'));

function setup() {
  const store = configureStore({
    reducer: { game: gameReducer, stats: statsReducer, play: playReducer, settings: settingsReducer },
  });
  store.dispatch(
    initGame({
      players: [{ name: 'You', isBot: false }, { name: 'Sanne', isBot: true }],
      humanIndex: 0,
      difficulty: 'godlike',
      length: 'bo10',
    }),
  );
  const [you, sanne] = store.getState().play.seating;
  const result = (playerId: string, events: 'yasat'[]) => ({
    playerId, handPoints: 5, pointsAdded: 0, newTotal: 0, events,
  });
  store.dispatch(
    restoreGame({
      ...store.getState().play,
      cumulativeTotals: { [you]: 10, [sanne]: 20 },
      roundHistory: [
        { roundIndex: 0, callerId: sanne, callerWon: true, perPlayer: [result(you, []), result(sanne, ['yasat'])] },
      ],
    }),
  );
  render(<Provider store={store}><GameEndDialog /></Provider>);
  return store;
}

describe('GameEndDialog', () => {
  it('shows nothing during the game', () => {
    setup();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the winner and starts again with the same players and settings', async () => {
    const store = setup();
    store.dispatch(markGameOver());
    expect(await screen.findByText('Sanne wins the game')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Play again' }));
    const { play, game } = store.getState();
    expect(Object.values(play.playerNames)).toEqual(['You', 'Sanne']);
    expect(play).toMatchObject({ gameOver: false, roundHistory: [], difficulty: 'godlike', length: 'bo10' });
    expect(play.playerNames[play.humanId ?? '']).toBe('You');
    expect(play.round?.players.map((p) => p.isBot)).toEqual([false, true]);
    expect(game.view).toBe('play');
  });
});

describe('your turn', () => {
  it('sorts a hand by rank', () => {
    const hand = cards('clubs-K', 'hearts-10', 'spades-2', 'diamonds-A', 'clubs-10');
    expect(sortHand(hand).map((c) => c.rank)).toEqual(['A', '2', '10', '10', 'K']);
  });

  it('says why cards may not go together', () => {
    expect(discardProblem(cards('clubs-K', 'hearts-K'))).toBeNull();
    expect(discardProblem(cards('clubs-K', 'hearts-Q'))).toBe('not-a-pair');
    expect(discardProblem(cards('clubs-4', 'hearts-5', 'spades-6'))).toBe('mixed-colors');
    expect(discardProblem(cards('clubs-4', 'spades-5', 'spades-9'))).toBe('not-in-a-row');
    expect(discardProblem(cards('clubs-4', 'spades-5', 'spades-6'))).toBeNull();
  });

  it('points to Yasat when it is allowed', () => {
    expect(turnHint([], true)).toMatch(/Yasat/);
    expect(turnHint([], false)).not.toMatch(/Yasat/);
  });

  it('has a sound for how a round went for you', () => {
    const of = (events: string[]) => roundSound({ events } as Parameters<typeof roundSound>[0]);
    expect(of(['yasat', 'kill'])).toBe('roundGood');
    expect(of(['owned', 'multi-owned'])).toBe('roundBad');
    expect(of([])).toBeNull();
  });
});
