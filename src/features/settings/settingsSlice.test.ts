import reducer, { MAX_SAVED_PLAYERS, changeSettings, forgetPlayer, savePlayers } from './settingsSlice';

const start = reducer(undefined, { type: 'init' });
const anna = { name: 'Anna', color: '#f00' };
const bob = { name: 'Bob', color: '#0f0' };
const carl = { name: 'Carl', color: '#00f' };

describe('settings', () => {
  it('changes only what is given', () => {
    expect(reducer(start, changeSettings({ sound: false }))).toEqual({ ...start, sound: false });
  });

  it('saves who played, the last ones first and once each', () => {
    let state = reducer(start, savePlayers([anna, bob]));
    state = reducer(state, savePlayers([carl, { ...anna, color: '#fff' }]));
    expect(state.savedPlayers).toEqual([carl, { ...anna, color: '#fff' }, bob]);
    expect(reducer(state, forgetPlayer('Carl')).savedPlayers.map((p) => p.name)).toEqual(['Anna', 'Bob']);
  });

  it('keeps a limited number of players', () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ name: `P${i}`, color: '#000' }));
    expect(reducer(start, savePlayers(many)).savedPlayers).toHaveLength(MAX_SAVED_PLAYERS);
  });
});
