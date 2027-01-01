import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { changeAuth, connected, loadAuth } from './database.js';
import { readJson, removeJson, writeJson, withLock } from './storage.js';

const scrypt = promisify(crypto.scrypt);
const PARAMS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SESSION_MS = 12 * 60 * 60 * 1000;
const COOKIE = 'nx_session';
export const MIN_PASSWORD = 8;

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64, PARAMS);
  return { salt: salt.toString('hex'), hash: key.toString('hex') };
}

async function matches(password, record) {
  const key = await scrypt(password, Buffer.from(record.salt, 'hex'), 64, PARAMS);
  return crypto.timingSafeEqual(key, Buffer.from(record.hash, 'hex'));
}

/* ---------- Where the login is kept ---------- */

const KEEP_MS = 15_000;
let kept = null;
let changes = 0;

/** The saved login. Firestore is asked at most every 15 seconds, because every admin request needs this. */
async function readAuth() {
  if (!connected) return readJson('auth', null);
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.auth;
  const before = changes;
  const auth = await loadAuth();
  // Not kept if the login changed while this was loading.
  if (before === changes) kept = { at: Date.now(), auth };
  return auth;
}

/** Changes the login one step at a time. A change that returns null leaves it as it is. */
function updateAuth(change) {
  return withLock('auth', async () => {
    if (connected) {
      try {
        return await changeAuth(change);
      } finally {
        changes += 1;
        kept = null;
      }
    }
    const next = await change(await readJson('auth', null));
    if (next) await writeJson('auth', next);
    return next;
  });
}

/** Creates the login the first time only: from this computer's saved one, or from ADMIN_INITIAL_PASSWORD. */
export async function ensureAuth() {
  const existing = await readAuth();
  if (existing) return existing;
  const local = connected ? await readJson('auth', null) : null;
  if (!local && !config.initialPassword) return null;
  const first = local ?? { ...(await hashPassword(config.initialPassword)), isInitial: true, sessions: [] };
  const auth = await updateAuth((found) => found ?? first);
  // Moved, not copied. Otherwise resetting the login in Firestore would bring the old password back.
  if (local) await removeJson('auth');
  return auth;
}

/* ---------- Slow down password guessing ---------- */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 6;
const failures = new Map();

export function retryAfter(ip) {
  const entry = failures.get(ip);
  if (!entry) return 0;
  const left = entry.first + WINDOW_MS - Date.now();
  if (left <= 0) {
    failures.delete(ip);
    return 0;
  }
  return entry.count >= MAX_FAILURES ? Math.ceil(left / 1000) : 0;
}

function countFailure(ip) {
  if (failures.size > 5000) failures.clear();
  const entry = failures.get(ip);
  if (entry) entry.count += 1;
  else failures.set(ip, { first: Date.now(), count: 1 });
}

/* ---------- Sessions ---------- */

const live = (sessions) => sessions.filter((s) => s.expires > Date.now());

function readToken(req) {
  const match = (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return match ? match[1] : null;
}

function setCookie(req, res, token, maxAge) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: req.secure,
    path: '/api',
    maxAge,
  });
}

export async function login(req, res, password) {
  const auth = await ensureAuth();
  if (!auth) return { status: 503, error: 'Admin login is not set up. Add ADMIN_INITIAL_PASSWORD to the .env file and restart.' };
  // Count the attempt before the slow check, so parallel guesses cannot slip past the limit.
  countFailure(req.ip);
  if (!(await matches(password, auth))) return { status: 401, error: 'Wrong password.' };
  failures.delete(req.ip);

  const token = crypto.randomBytes(32).toString('hex');
  await updateAuth((fresh) => ({
    ...fresh,
    sessions: [...live(fresh.sessions), { id: sha256(token), expires: Date.now() + SESSION_MS }].slice(-20),
  }));
  setCookie(req, res, token, SESSION_MS);
  return { status: 200, isInitial: Boolean(auth.isInitial) };
}

export async function currentSession(req) {
  const token = readToken(req);
  if (!token) return null;
  const auth = await readAuth();
  if (!auth) return null;
  const id = sha256(token);
  const session = live(auth.sessions).find((s) => s.id === id);
  return session ? { id, isInitial: Boolean(auth.isInitial) } : null;
}

export async function logout(req, res) {
  const session = await currentSession(req);
  if (session) {
    await updateAuth((auth) => ({ ...auth, sessions: auth.sessions.filter((s) => s.id !== session.id) }));
  }
  setCookie(req, res, '', 0);
}

export async function changePassword(req, current, next) {
  const auth = await readAuth();
  const wait = retryAfter(req.ip);
  if (wait) return { status: 429, error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} minutes.` };
  if (!(await matches(current, auth))) {
    countFailure(req.ip);
    return { status: 400, error: 'Your current password is not correct.' };
  }
  if (next.length < MIN_PASSWORD) return { status: 400, error: `Use at least ${MIN_PASSWORD} characters.` };
  if (next === current) return { status: 400, error: 'Choose a password you are not already using.' };
  const session = await currentSession(req);
  const hashed = await hashPassword(next);
  // Every other device is signed out.
  await updateAuth((fresh) => ({ ...hashed, isInitial: false, sessions: fresh.sessions.filter((s) => s.id === session.id) }));
  return { status: 200 };
}

export async function requireAdmin(req, res, next) {
  const session = await currentSession(req);
  if (!session) return res.status(401).json({ error: 'Please sign in again.' });
  // Other sites cannot send this header, so they cannot act as a signed-in admin.
  if (req.method !== 'GET' && req.get('x-nexora') !== '1') return res.status(403).json({ error: 'Request blocked.' });
  req.session = session;
  next();
}
