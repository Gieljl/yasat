import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Flip7Game } from './Flip7Game';

const startRound = async () => {
  const user = userEvent.setup();
  render(<Flip7Game onExit={() => {}} />);
  for (const name of ['Anna', 'Bram']) {
    await user.type(screen.getByPlaceholderText('Player name'), `${name}{Enter}`);
  }
  await user.click(screen.getByRole('button', { name: 'START GAME' }));
  await user.click(screen.getByRole('button', { name: 'ENTER ROUND 1' }));
  return { user, fields: screen.getAllByLabelText('Number cards (sum)') as HTMLInputElement[] };
};

describe('Flip 7 round entry', () => {
  it('starts empty, shows just what you type and can be cleared', async () => {
    const { user, fields } = await startRound();
    expect(fields.map((field) => field.value)).toEqual(['', '']);

    await user.type(fields[0], '25');
    expect(fields[0].value).toBe('25');
    expect(screen.getByText('+25')).toBeInTheDocument();

    await user.clear(fields[0]);
    expect(fields[0].value).toBe('');

    await user.type(fields[0], '0');
    expect(fields[0].value).toBe('0');
    await user.type(fields[0], '5');
    expect(fields[0].value).toBe('5');

    await user.type(fields[0], '00');
    expect(fields[0].value).toBe('78');
  });

  it('counts an empty field as 0 and empties the field after a bust', async () => {
    const { user, fields } = await startRound();
    await user.type(fields[0], '30');
    await user.click(screen.getAllByRole('button', { name: 'Busted' })[0]);
    await user.click(screen.getAllByRole('button', { name: 'Stayed / Flip 7' })[0]);
    const again = screen.getAllByLabelText('Number cards (sum)') as HTMLInputElement[];
    expect(again[0].value).toBe('');

    await user.type(again[1], '12');
    await user.click(screen.getByRole('button', { name: 'Save round' }));
    const total = (name: string) =>
      within(screen.getByText(name).parentElement!.parentElement!);
    expect(await screen.findByText('+12')).toBeInTheDocument();
    expect(total('Anna').getByText('0')).toBeInTheDocument();
    expect(total('Bram').getByText('12')).toBeInTheDocument();
  });
});
