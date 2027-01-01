import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';

vi.mock('../../app/testMode', async (original) => ({
  ...(await original<object>()),
  isTestMode: true,
}));
vi.mock('../testlab/TestLab', () => ({ default: () => null }));

import App from '../../App';
import { setLanguage } from '../../app/language';
import { store } from '../../app/store';
import { changeSettings } from '../settings/settingsSlice';
import { START_STATES, openState } from '../testlab/states';
import { connectToDemo, createDemoRoom, ROBOT_MS } from './demoRoom';
import { gameOf } from './shareSession';
import { shareLeft } from './shareSlice';

const open = (id: string) => store.dispatch(openState(START_STATES.find((s) => s.id === id)!));
const rounds = () => store.getState().scores.past.length;
const totals = () => store.getState().scores.present.playerscores.map((s) => s.score);
const show = () =>
  render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
const online = () => waitFor(() => expect(store.getState().share?.online).toBe(true));
const connect = (code: string, key: string | null, you: number | null) =>
  connectToDemo({ code, key, you }, { onGame: () => undefined, onGone: () => undefined, onOnline: () => undefined });

beforeEach(() => {
  setLanguage('en');
  store.dispatch(changeSettings({ design: 'classic', sound: false, lessMotion: true }));
});
afterEach(() => {
  act(() => void store.dispatch(shareLeft()));
  localStorage.clear();
});

it('shares a game, and takes in what another device enters', async () => {
  open('six-rounds');
  show();
  const before = totals();
  fireEvent.click(screen.getByLabelText('Menu'));
  fireEvent.click(screen.getByText('Share this game'));
  fireEvent.click(screen.getByLabelText(/^Enter everything/));
  fireEvent.click(screen.getByRole('button', { name: 'Share' }));
  await online();
  expect(screen.getByLabelText('QR code to join this game')).toBeInTheDocument();
  // Sharing changes nothing in the game itself.
  expect([rounds(), totals()]).toEqual([7, before]);

  const other = connect(store.getState().share!.code, null, null);
  await act(() => other.send({ type: 'round', at: 7, hands: { 1: 3, 2: 9, 3: 9, 4: 9 }, caller: 1 }));
  expect(rounds()).toBe(8);

  // The rounds can be undone one by one, as in any game.
  fireEvent.click(screen.getByText('Close'));
  await act(async () => fireEvent.click(screen.getByLabelText('Undo', { selector: 'button' })));
  expect([rounds(), totals()]).toEqual([7, before]);
  await act(async () => fireEvent.click(screen.getByLabelText('Redo', { selector: 'button' })));
  expect(rounds()).toBe(8);
  other.close();
});

it('lets a player enter only their own points', async () => {
  show();
  act(() => open('shared-own'));
  await online();
  expect(screen.queryByLabelText('Undo')).not.toBeInTheDocument();
  fireEvent.click(within(await screen.findByRole('dialog')).getByLabelText('Bram'));
  await waitFor(() => expect(screen.queryByText('Who are you?')).not.toBeInTheDocument());
  fireEvent.click(screen.getByLabelText('Add round scores'));
  expect(screen.queryByLabelText('Points of Anna')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Points of Bram'), { target: { value: '9' } });
  fireEvent.click(screen.getByLabelText('I called Yasat'));
  fireEvent.click(screen.getByText('Done'));
  expect(screen.getByText('Yasat player score should be 7 or less')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('I called Yasat'));
  await act(async () => fireEvent.click(screen.getByText('Done')));
  expect(screen.getByText(/Your points are in/)).toBeInTheDocument();
  expect(store.getState().share?.draft.hands).toEqual({ 2: 9 });
  // The others follow, and the round is there.
  await waitFor(() => expect(rounds()).toBe(6), { timeout: 4 * ROBOT_MS });
}, 10_000);

it('fills in for the host what the others have entered', async () => {
  show();
  act(() => open('shared-host'));
  await waitFor(() => expect(Object.keys(store.getState().share!.draft.hands)).toHaveLength(3), {
    timeout: 5 * ROBOT_MS,
  });
  fireEvent.click(screen.getByLabelText('Add round scores'));
  expect(screen.getByLabelText('Points of Bram')).not.toHaveValue('');
  fireEvent.change(screen.getByLabelText('Points of Anna'), { target: { value: '20' } });
  await act(async () => fireEvent.click(screen.getByText('Save')));
  expect(rounds()).toBe(6);
}, 10_000);

it('only watches when that is what the host chose', async () => {
  show();
  act(() => open('shared-watch'));
  await online();
  expect(screen.getByText('You are watching')).toBeInTheDocument();
  expect(screen.queryByLabelText('Add round scores')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Undo')).not.toBeInTheDocument();
});

it('joins with a code, uses the weights of the host, and sees it end', async () => {
  open('six-rounds');
  const weights = store.getState().stats.weightedStats.map((w) => ({ ...w, weight: 1 }));
  const { code, key } = createDemoRoom({ ...gameOf(store.getState(), 'view'), weights });
  const expected = totals();
  open('known-players');
  show();
  fireEvent.click(screen.getByText('Join a game'));
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'ZZZ ZZZ' } });
  fireEvent.click(screen.getByText('Join'));
  expect(await screen.findByText('There is no shared game with this code.')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Code'), { target: { value: code.toLowerCase() } });
  fireEvent.click(screen.getByText('Join'));
  await online();
  expect(totals()).toEqual(expected);
  expect(store.getState().share?.weights).toEqual(weights);
  // Its own weights are still there for its own games.
  expect(store.getState().stats.weightedStats).not.toEqual(weights);

  const host = connect(code, key, null);
  await act(() => host.send({ type: 'end' }));
  expect(screen.getByText('Sharing has stopped. These are the last scores.')).toBeInTheDocument();
  expect(totals()).toEqual(expected);
});
