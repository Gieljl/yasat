/** The address that opens a shared game, and its code as people read it. */
import { readCode } from '../../../server/src/sharedGame';

export const linkTo = (code: string) => `${window.location.origin}/?join=${code}`;

/** ABC DEF: easier to read out and to type over. */
export const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

/** The code in the address of the page. It is taken out, so a reload does not join again. */
export function takeCodeFromAddress(): string | null {
  const url = new URL(window.location.href);
  const given = url.searchParams.get('join');
  if (given === null) return null;
  url.searchParams.delete('join');
  window.history.replaceState(null, '', url);
  return readCode(given);
}
