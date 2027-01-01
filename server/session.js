import { config } from './config.js';

/** Signing in works one way on the club's own computer (auth.js) and another on the live site (auth-live.js). */
export const { MIN_PASSWORD, changePassword, currentSession, ensureAuth, login, logout, requireAdmin, retryAfter } =
  await (config.live ? import('./auth-live.js') : import('./auth.js'));
