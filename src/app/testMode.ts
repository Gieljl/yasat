/**
 * The test version of the app, at /test/: the same app, with a panel to set
 * up a round (features/testlab). It keeps its own saved state, so a real
 * game on the same device is left alone.
 */
export const isTestMode = /^\/test(\/|$)/.test(window.location.pathname);

/** The redux-persist key; the state is stored under "persist:<key>". */
export const PERSIST_KEY = isTestMode ? 'test' : 'root';
