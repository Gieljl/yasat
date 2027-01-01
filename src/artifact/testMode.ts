/**
 * Takes the place of app/testMode.ts in the artifact, which is one page
 * without addresses of its own: the hash says which version is shown.
 */
const read = () => window.location.hash !== '#app';

export let isTestMode = read();
export const TEST_URL = '#test';
export const APP_URL = '#app';
/** Both versions share one state: the real games are on the real site. */
export const PERSIST_KEY = 'artifact';

/** Calls back when the other version is asked for. */
export function onModeChange(listener: () => void): void {
  window.addEventListener('hashchange', () => {
    isTestMode = read();
    listener();
  });
}
