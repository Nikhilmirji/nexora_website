/**
 * The admin login of the live site. Google checks the password (Firebase Authentication), and the
 * database rules check on every request that the login belongs to an admin. So there is no secret here.
 * The calls are the same as in auth.js, which is used on the club's own computer.
 */
import crypto from 'node:crypto';
import { DatabaseOffline, asAdmin, isAdmin, signInKey } from './database.js';

/** The club's address. It is the name of the login in Firebase. */
const EMAIL = 'nexora@nmit.ac.in';
const SESSION_MS = 12 * 60 * 60 * 1000;
const CHECK_MS = 60_000;
const [PASS, RENEW] = ['nx_pass', 'nx_session'];
export const MIN_PASSWORD = 8;

const emulator = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const service = (name) => (emulator ? `http://${emulator}/${name}` : `https://${name}`);

/** Talks to Google's sign-in service. Its refusals come back as `refused`. Silence counts as being offline. */
async function google(address, body, type = 'application/json') {
  let response;
  let answer;
  try {
    response = await fetch(`${address}?key=${await signInKey()}`, { method: 'POST', headers: { 'Content-Type': type }, body: type === 'application/json' ? JSON.stringify(body) : new URLSearchParams(body).toString(), signal: AbortSignal.timeout(10_000) });
    answer = await response.json();
  } catch (error) {
    throw error instanceof DatabaseOffline ? error : new DatabaseOffline('The sign-in service did not answer.', { cause: error });
  }
  if (response.status >= 500) throw new DatabaseOffline('The sign-in service is not available.');
  return response.ok ? answer : { refused: String(answer.error?.message ?? 'REFUSED').split(' ')[0] };
}
const accounts = (method, body) => google(service(`identitytoolkit.googleapis.com/v1/accounts:${method}`), body);

const factsOf = (pass) => {
  try {
    return JSON.parse(Buffer.from(pass.split('.')[1], 'base64url').toString('utf8'));
  } catch {
    return {};
  }
};

/* ---------- Cookies: a pass that works for an hour, and the means to renew it ---------- */

const readCookie = (req, name) => (req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${name}=([\\w.~+/=%-]+)`))?.[1];
const options = (req, maxAge) => ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api', maxAge });

function keep(req, { idToken, refreshToken }) {
  const left = Math.max(0, factsOf(idToken).auth_time * 1000 + SESSION_MS - Date.now()) || 0;
  req.res.cookie(PASS, idToken, { ...options(req, Math.min(left, 55 * 60 * 1000)), encode: String });
  req.res.cookie(RENEW, refreshToken, options(req, left));
}
function forget(req) {
  for (const name of [PASS, RENEW]) req.res.cookie(name, '', options(req, 0));
}

/* ---------- Who is signed in ---------- */

const known = new Map();

/** Google says whether the pass is real and still wanted. The rules only answer for an admin. */
async function verify(pass) {
  const facts = factsOf(pass);
  const now = Date.now();
  if (!facts.user_id || facts.exp * 1000 < now || facts.auth_time * 1000 + SESSION_MS < now) return null;
  const id = crypto.createHash('sha256').update(pass).digest('hex');
  if (known.get(id) > now) return { id, token: pass };
  const [account, allowed] = await Promise.all([accounts('lookup', { idToken: pass }), isAdmin(pass, facts.user_id)]);
  const user = account.users?.[0];
  if (!user || user.disabled || Number(user.validSince ?? 0) > facts.iat || !allowed) return null;
  if (known.size > 200) known.clear();
  known.set(id, Math.min(now + CHECK_MS, facts.exp * 1000));
  return { id, token: pass };
}

export async function currentSession(req) {
  const pass = readCookie(req, PASS);
  const session = pass && (await verify(pass));
  if (session) return session;
  const refreshToken = readCookie(req, RENEW);
  if (!refreshToken) return null;
  const fresh = await google(service('securetoken.googleapis.com/v1/token'), { grant_type: 'refresh_token', refresh_token: decodeURIComponent(refreshToken) }, 'application/x-www-form-urlencoded');
  const renewed = !fresh.refused && (await verify(fresh.id_token));
  if (!renewed) return null;
  keep(req, { idToken: fresh.id_token, refreshToken: fresh.refresh_token });
  return renewed;
}

const wrong = ['INVALID_LOGIN_CREDENTIALS', 'INVALID_PASSWORD', 'EMAIL_NOT_FOUND'];
function explain(refused, text) {
  if (wrong.includes(refused)) return { status: 401, error: text };
  if (refused === 'TOO_MANY_ATTEMPTS_TRY_LATER') return { status: 429, error: 'Too many wrong passwords. Try again in a few minutes.' };
  return { status: 503, error: 'The admin login of the live site is not set up in Firebase yet.' };
}

const signIn = (password) => accounts('signInWithPassword', { email: EMAIL, password, returnSecureToken: true });

export async function login(req, res, password) {
  const answer = await signIn(password);
  if (answer.refused) return explain(answer.refused, 'Wrong password.');
  if (!(await verify(answer.idToken))) return explain('NOT_AN_ADMIN');
  keep(req, answer);
  return { status: 200, isInitial: false };
}

export async function logout(req) {
  forget(req);
}

export async function changePassword(req, current, next) {
  if (next.length < MIN_PASSWORD) return { status: 400, error: `Use at least ${MIN_PASSWORD} characters.` };
  if (next === current) return { status: 400, error: 'Choose a password you are not already using.' };
  const answer = await signIn(current);
  if (answer.refused) return { ...explain(answer.refused, 'Your current password is not correct.'), ...(wrong.includes(answer.refused) && { status: 400 }) };
  // Firebase ends every other session when the password changes.
  const changed = await accounts('update', { idToken: answer.idToken, password: next, returnSecureToken: true });
  if (changed.refused) return { status: 400, error: 'Firebase did not accept that password. Choose a longer one.' };
  known.clear();
  keep(req, changed);
  return { status: 200 };
}

export async function requireAdmin(req, res, next) {
  const session = await currentSession(req);
  if (!session) return res.status(401).json({ error: 'Please sign in again.' });
  // Other sites cannot send this header, so they cannot act as a signed-in admin.
  if (req.method !== 'GET' && req.get('x-nexora') !== '1') return res.status(403).json({ error: 'Request blocked.' });
  req.session = session;
  asAdmin(session, next);
}

/** The login is made in Firebase, and Google slows down password guessing. */
export const ensureAuth = async () => null;
export const retryAfter = () => 0;
