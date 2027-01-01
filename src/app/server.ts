/** The address of the server (server/): statistics and shared games. Empty when the app is built without one. */
export const STATS_SERVER = (process.env.REACT_APP_STATS_SERVER ?? '').replace(/\/+$/, '');
