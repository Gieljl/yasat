import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { SnackbarProvider } from 'notistack';
import { store } from '../../app/store';
import { openInTracker, SCENARIOS } from '../testlab/scenario';
import { changeSettings } from '../settings/settingsSlice';
import { ScoreEntryDialog } from './scoreEntryDialog';
import { entryError, isComplete, onlyCaller } from './roundEntry';

describe('entering a round', () => {
  beforeEach(() => {
    store.dispatch(changeSettings({ sound: false, lessMotion: true }));
    store.dispatch(openInTracker(SCENARIOS[0]));
    render(
      <Provider store={store}>
        <SnackbarProvider />
        <ScoreEntryDialog />
      </Provider>,
    );
    fireEvent.click(screen.getByLabelText('Add round scores'));
  });
  const field = (name: string) => screen.getByLabelText(`Points of ${name}`);
  const type = (name: string, value: string) =>
    fireEvent.change(field(name), { target: { value } });
  const totals = () => store.getState().scores.present.playerscores.map((p) => p.score);

  it('goes to the next field once a number is complete', () => {
    expect(field('A')).toHaveFocus();
    type('A', '5');
    expect(field('B')).toHaveFocus();
    type('B', '2');
    expect(field('B')).toHaveFocus();
    fireEvent.keyDown(field('B'), { key: 'Enter' });
    expect(field('C')).toHaveFocus();
  });

  it('says what is missing', () => {
    fireEvent.click(screen.getByText('Save'));
    expect(screen.getByRole('status')).toHaveTextContent('Enter all scores');
    type('A', '5');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('finds the only possible caller and saves the round', () => {
    type('A', '5');
    type('B', '20');
    expect(screen.queryByText('Caller: A')).not.toBeInTheDocument();
    type('C', '30');
    expect(screen.getByText('Caller: A')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Save'));
    expect(totals()).toEqual([10, 40, 60]);
  });

  it('asks who called Yasat when more than one could have', () => {
    type('A', '5');
    type('B', '3');
    type('C', '30');
    const before = totals();
    fireEvent.click(screen.getByText('Save'));
    expect(totals()).toEqual(before);
    fireEvent.click(screen.getByLabelText('A called Yasat'));
    fireEvent.click(screen.getByText('Save'));
    expect(totals()).toEqual([45, 20, 60]);
  });
});

describe('the entry of a round', () => {
  it.each([
    [{ 1: '5' }, 1, 'Enter all scores'],
    [{ 1: '5', 2: '7.5' }, 1, 'Scores must be whole numbers'],
    [{ 1: '5', 2: '45' }, 1, 'Scores must be at least 1 and cannot be higher than 44'],
    [{ 1: '5', 2: '6' }, null, 'Select the player who called Yasat 🎉'],
    [{ 1: '5', 2: '20' }, 2, 'Yasat player score should be 7 or less'],
    [{ 1: '5', 2: '20' }, 1, null],
  ])('%j with caller %s: %s', (inputs, caller, error) => {
    expect(entryError([1, 2], inputs, caller)).toBe(error);
  });

  it('knows when a number is complete', () => {
    expect(['5', '9', '12', '44'].every(isComplete)).toBe(true);
    expect(['', '1', '4', '0'].some(isComplete)).toBe(false);
  });

  it('has no only caller before all points are in', () => {
    expect(onlyCaller([1, 2], { 1: '5' })).toBeNull();
    expect(onlyCaller([1, 2], { 1: '5', 2: '20' })).toBe(1);
  });
});
