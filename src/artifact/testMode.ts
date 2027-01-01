/**
 * Takes the place of app/testMode.ts in the artifact, which is one page
 * without addresses of its own: the hash says which version is shown.
 */
const read = () => window.location.hash !== '#app';

export let isTestMode = read();
export const TEST_URL = '#test';
export const APP_URL = '#app';
/** In one of the iPhones that a computer shows (Desktop.tsx names their frames). */
export const inPhone = window.name.startsWith('phone-');

/**
 * Both versions share one state: the real games are on the real site. Each
 * iPhone has its own, or they would overwrite each other.
 */
export const PERSIST_KEY = inPhone ? `artifact-${window.name}` : 'artifact';

/** Calls back when the other version is asked for. */
export function onModeChange(listener: () => void): void {
  window.addEventListener('hashchange', () => {
    isTestMode = read();
    listener();
  });
}
