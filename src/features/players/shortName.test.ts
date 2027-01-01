import { shortName } from './shortName';

it.each([
  ['Bob', 'Bob'],
  ['Marijn', 'Marijn'],
  ['Christina', 'Chris'],
  ['Jan de Vries', 'Jan V'],
  ['Christina b', 'Chri B'],
  ['  Anna ', 'Anna'],
  ['🎲🎲🎲🎲🎲🎲🎲', '🎲🎲🎲🎲🎲'],
  ['', ''],
])('shortens %j to %j', (name, short) => expect(shortName(name)).toBe(short));
