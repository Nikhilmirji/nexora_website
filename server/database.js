/**
 * Firestore, where the site's text, teams, events and admin login live.
 * Without a private key the site still runs and saves to the data folder instead.
 *
 *   site/{settings, home, people, structure, sponsors, faqs, meta}
 *   teams/{id}  gallery/{id}  events/{id}  posts/{id}   one document each, with an order
 *   private/auth                                 the scrambled admin password of the club's own computer
 *
 * For the live site, which has no private key (see rest.js, auth-live.js and firestore.rules):
 *   live/site        a copy of what visitors may see, written together with every save
 *   live/sign-in     the public key of the sign-in service
 *   admins/{uid}     who may sign in
 *   private/keys     the Cloudinary keys, which only a signed-in admin can read
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import { config } from './config.js';
import { restDatabase } from './rest.js';
import { InvalidContent } from './schema.js';

const LISTS = ['teams', 'gallery', 'events', 'posts'];
const SINGLES = ['settings', 'home', 'people', 'structure', 'sponsors', 'faqs'];
const MAX_DOC_BYTES = 950_000; // Firestore's own limit is 1 MiB.
const READ_MS = 8_000;
const WRITE_MS = 20_000;

export class DatabaseOffline extends Error {}

const settings = config.firestore;
export const connected = Boolean(settings);

const own = connected && !config.live && (await (async () => {
  const { Firestore } = await import('@google-cloud/firestore');
  return new Firestore(settings);
})());

/** On the live site every request reads and writes with the rights of the admin who sent it. */
const who = new AsyncLocalStorage();
export const asAdmin = (session, task) => (session.token ? who.run(session.token, task) : task());
const db = () => own || restDatabase(who.getStore());

/** Turns connection trouble into one clear error, and never leaves the admin waiting for minutes. */
async function run(limit, task) {
  let timer;
  try {
    return await Promise.race([
      task(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Firestore took too long to answer.')), limit); }),
    ]);
  } catch (error) {
    if (error instanceof InvalidContent) throw error;
    throw new DatabaseOffline(error.message, { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

const site = (name) => db().collection('site').doc(name);
const authDoc = () => db().collection('private').doc('auth');

function checked(doc, name) {
  if (Buffer.byteLength(JSON.stringify(doc)) > MAX_DOC_BYTES) {
    throw new InvalidContent(`"${name}" has too much in it to save. Split it into two.`);
  }
  return doc;
}

/** The documents of one list, in the admin's order. */
async function readList(query) {
  const found = await query;
  return found.docs.map((d) => d.data()).sort((a, b) => a.order - b.order);
}

const withoutOrder = ({ order, ...rest }) => rest;

/** Saves only the documents of a list that changed, and removes the ones that are gone. */
function writeList(tx, name, before, after) {
  const old = new Map(before.map((doc) => [doc.id, doc]));
  const ids = new Set();
  after.forEach((entry, order) => {
    if (ids.has(entry.id)) throw new InvalidContent('Two entries share the same id. Reload the page and try again.');
    ids.add(entry.id);
    const doc = checked({ ...entry, order }, entry.name || entry.title || entry.label);
    if (!same(old.get(entry.id), doc)) tx.set(db().collection(name).doc(entry.id), doc);
  });
  for (const id of old.keys()) if (!ids.has(id)) tx.delete(db().collection(name).doc(id));
}

/** Firestore gives keys back in its own order, so compare by value. */
function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => same(a[key], b[key]));
}

const writeSingle = (tx, name, value) => tx.set(site(name), checked(name === 'faqs' ? { items: value } : value, name));

const readRevisions = async () => (await site('meta').get()).data()?.revisions;

/** A section added in a later version has no revision in the database yet. That counts as its first one. */
const filled = (revisions) => ({ ...Object.fromEntries([...SINGLES, ...LISTS].map((name) => [name, 1])), ...revisions });

/** Everything that is saved, or null if the database is empty. */
async function readAll(getAll, list) {
  const [[meta, ...singles], ...lists] = await Promise.all([getAll(site('meta'), ...SINGLES.map(site)), ...LISTS.map((name) => readList(list(name)))]);
  if (!meta.exists) return null;
  const content = { ...meta.data() };
  singles.forEach((doc, i) => {
    if (doc.exists) content[SINGLES[i]] = SINGLES[i] === 'faqs' ? doc.data().items : doc.data();
  });
  LISTS.forEach((name, i) => { content[name] = lists[i].map(withoutOrder); });
  return content;
}
const readInside = (tx) => readAll((...refs) => tx.getAll(...refs), (name) => tx.get(db().collection(name)));

/** What visitors may see, kept apart for the live site. It is saved together with the change, so it can never fall behind. */
function writeCopy(tx, { updatedAt, ...copy }) {
  const json = JSON.stringify(copy);
  if (Buffer.byteLength(json) > MAX_DOC_BYTES) throw new InvalidContent('The website has too much text in it to save. Remove something old first.');
  tx.set(db().collection('live').doc('site'), { updatedAt, json });
}

/**
 * Reads everything, or returns null if the database is empty. Not a read-only transaction on purpose:
 * when one of those fails, the Firestore library leaves an error uncaught and the whole server stops.
 * Matching revisions before and after prove that nobody saved halfway through.
 */
export const loadContent = () => run(READ_MS, async () => {
  for (let attempt = 0; attempt < 4; attempt++) {
    const content = await readAll((...refs) => db().getAll(...refs), (name) => db().collection(name).get());
    if (!content || same(await readRevisions(), content.revisions)) return content;
  }
  throw new Error('The content kept changing while it was being read.');
});

/** One small read that tells whether another server has saved something: every save raises a revision. */
export const isCurrent = (revisions) => run(READ_MS, async () => same(filled(await readRevisions()), filled(revisions)));

/** Returns false when somebody else saved this section first. `copyOf` picks what visitors may see. */
export const saveOne = (name, value, revision, updatedAt, copyOf) => run(WRITE_MS, () => db().runTransaction(async (tx) => {
  const saved = await readInside(tx);
  if (!saved || filled(saved.revisions)[name] !== revision) return false;
  if (LISTS.includes(name)) writeList(tx, name, saved[name].map((entry, order) => ({ ...entry, order })), value);
  else writeSingle(tx, name, value);
  tx.set(site('meta'), { revisions: { ...saved.revisions, [name]: revision + 1 }, updatedAt });
  writeCopy(tx, copyOf({ ...saved, [name]: value, updatedAt }));
  return true;
}));

/** Writes everything. With onlyIfEmpty it returns false instead of replacing content that is already there. */
export const saveAll = (content, copyOf, { onlyIfEmpty = false } = {}) => run(WRITE_MS, () => db().runTransaction(async (tx) => {
  if ((await tx.get(site('meta'))).exists && onlyIfEmpty) return false;
  const before = {};
  for (const name of LISTS) before[name] = await readList(tx.get(db().collection(name)));
  for (const name of LISTS) writeList(tx, name, before[name], content[name]);
  for (const name of SINGLES) writeSingle(tx, name, content[name]);
  tx.set(site('meta'), { revisions: content.revisions, updatedAt: content.updatedAt });
  writeCopy(tx, copyOf(content));
  return true;
}));

/* ---------- For the live site ---------- */

/** Brings the visitors' copy up to date without changing anything else. */
export const refreshCopy = (copyOf) => run(WRITE_MS, () => db().runTransaction(async (tx) => writeCopy(tx, copyOf(await readInside(tx)))));

/** What visitors may see. No sign-in is needed for this, and nothing else can be read without one. */
export const loadCopy = () => run(READ_MS, async () => {
  const saved = (await restDatabase().collection('live').doc('site').get()).data();
  return saved ? { ...JSON.parse(saved.json), updatedAt: saved.updatedAt } : null;
});

let key = null;
/** Names our Firebase project to the sign-in service. Public by design, and worth nothing without a password. */
export async function signInKey() {
  key ??= (await run(READ_MS, () => restDatabase().collection('live').doc('sign-in').get())).data()?.key ?? null;
  return key ?? '';
}

/** The rules only answer when the sign-in is real and is listed as an admin. */
export const isAdmin = (token, uid) => run(READ_MS, async () => {
  try {
    return (await restDatabase(token).collection('admins').doc(uid).get()).exists;
  } catch (error) {
    if (error.status === 401 || error.status === 403) return false;
    throw error;
  }
});

/** The Cloudinary keys. */
export const loadKeys = () => run(READ_MS, async () => (await db().collection('private').doc('keys').get()).data() ?? {});

export const loadAuth = () => run(READ_MS, async () => (await authDoc().get()).data() ?? null);

/** Changes the login in one step, so two sign-ins at the same moment cannot undo each other. */
export const changeAuth = (change) => run(WRITE_MS, () => db().runTransaction(async (tx) => {
  const next = await change((await tx.get(authDoc())).data() ?? null);
  if (next) tx.set(authDoc(), next);
  return next;
}));
