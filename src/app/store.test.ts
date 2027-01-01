import { migrations } from './store';

describe('migration to v7', () => {
  const players = [
    { id: 1, name: 'Anna', color: '#f00' },
    { id: 2, name: 'Bob', color: '#0f0' },
  ];
  const scores = { past: [], present: { playerscores: [] }, future: [] };

  it('keeps a running score-tracker game', () => {
    const state = {
      players,
      scores,
      game: { status: 'started', type: 'unranked', view: 'new', length: 'classic' },
    };
    expect(migrations[7](state)).toEqual(state);
  });

  it('gives players that share an id their own and drops the scores', () => {
    const out = migrations[7]({
      players: [...players, { id: 1, name: 'Carl', color: '#00f' }],
      scores,
      game: { status: 'started', type: 'unranked', view: 'new' },
    });
    expect(out.players.map((p: { id: number }) => p.id)).toEqual([1, 2, 3]);
    expect(out.scores).toBeUndefined();
    expect(out.game.status).toBe('home');
  });

  it('sends a play game without saved cards home', () => {
    const out = migrations[7]({
      players: [],
      scores,
      game: { status: 'started', type: 'play', view: 'play' },
    });
    expect(out.game.status).toBe('home');
  });
});

it('clears the log of a play game in the migration to v8', () => {
  const play = { seating: ['a'], log: [{ id: 1, message: 'You drew from deck' }] };
  expect(migrations[8]({ play }).play).toEqual({ seating: ['a'], log: [] });
  expect(migrations[8]({ players: [] })).toEqual({ players: [] });
});

it('starts with the new design, and keeps the other settings, in the migration to v9', () => {
  const settings = { theme: 'light', sound: false };
  expect(migrations[9]({ settings }).settings).toEqual({ ...settings, design: 'new' });
  expect(migrations[9]({ players: [] })).toEqual({ players: [] });
});
