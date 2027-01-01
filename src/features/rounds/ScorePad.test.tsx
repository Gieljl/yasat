import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { Provider } from 'react-redux';
import { SnackbarProvider } from 'notistack';
import { newDesignTheme } from '../../app/design';
import { store } from '../../app/store';
import { changeSettings } from '../settings/settingsSlice';
import { openInTracker, SCENARIOS } from '../testlab/scenario';
import { ScoreEntryDialog } from './scoreEntryDialog';

describe('entering a round in the new design', () => {
  beforeEach(() => {
    store.dispatch(changeSettings({ sound: false, lessMotion: true }));
    store.dispatch(openInTracker(SCENARIOS[0]));
    render(
      <ThemeProvider theme={newDesignTheme('dark')}>
        <Provider store={store}>
          <SnackbarProvider />
          <ScoreEntryDialog />
        </Provider>
      </ThemeProvider>,
    );
    fireEvent.click(screen.getByLabelText('Add round scores'));
  });
  const press = (keys: string) =>
    [...keys].forEach((k) => fireEvent.click(screen.getByRole('button', { name: k })));
  const totals = () => store.getState().scores.present.playerscores.map((p) => p.score);

  it('goes on to the next player and saves the round', () => {
    press('52030');
    expect(screen.getByRole('status')).toHaveTextContent('Caller: A');
    fireEvent.click(screen.getByText('Save'));
    expect(totals()).toEqual([10, 40, 60]);
  });

  it('corrects a number, and starts again when it is full', () => {
    press('52');
    fireEvent.click(screen.getByLabelText('Delete the last digit'));
    expect(screen.getByLabelText('B, no points yet')).toBeInTheDocument();
    press('2130');
    fireEvent.click(screen.getByLabelText('B, 21 points'));
    press('20');
    expect(screen.getByLabelText('B, 20 points')).toBeInTheDocument();
  });

  it('takes the keys of a computer, and lets you choose the caller', () => {
    for (const key of ['5', '3', 'Enter', '3', '0']) fireEvent.keyDown(document.body, { key });
    const before = totals();
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(totals()).toEqual(before);
    fireEvent.click(screen.getByLabelText('A called Yasat'));
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(totals()).toEqual([45, 20, 60]);
  });
});
