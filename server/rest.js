/**
 * Firestore over plain HTTPS, for the live site. It holds no private key: every request carries the
 * rights of whoever is signed in, and firestore.rules decides what those are. Without a sign-in only
 * the published copy of the site can be read.
 *
 * It offers the few calls that database.js needs, under the same names as Google's own library.
 */
import { config } from './config.js';

const host = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com';
const ROOT = `projects/${config.firestore?.projectId}/databases/(default)/documents`;
const TRIES = 5;

const fields = (object) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, encode(value)]));
function encode(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isSafeInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  if (typeof value === 'object') return { mapValue: { fields: fields(value) } };
  throw new TypeError(`Firestore cannot keep a value of the type "${typeof value}".`);
}

const plain = (map) => Object.fromEntries(Object.entries(map ?? {}).map(([key, value]) => [key, decode(value)]));
function decode(value) {
  const [[kind, inner]] = Object.entries(value);
  if (kind === 'nullValue') return null;
  if (kind === 'integerValue' || kind === 'doubleValue') return Number(inner);
  if (kind === 'arrayValue') return (inner.values ?? []).map(decode);
  if (kind === 'mapValue') return plain(inner.fields);
  return inner;
}

const snapshot = (name, doc) => ({ name, exists: Boolean(doc), updateTime: doc?.updateTime ?? null, data: () => (doc ? plain(doc.fields) : undefined) });

export class RestError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function restDatabase(token) {
  const call = async (method, body) => {
    const response = await fetch(`${host}/v1/${ROOT}:${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const answer = await response.json().catch(() => null);
    const error = (Array.isArray(answer) ? answer.find((x) => x.error) : answer)?.error;
    if (!response.ok || error) throw new RestError(error?.message ?? `Firestore answered ${response.status}`, error?.code ?? response.status, error?.status);
    return answer;
  };

  const getAll = async (...refs) => {
    const answer = await call('batchGet', { documents: refs.map((ref) => ref.name) });
    const found = new Map(answer.filter((x) => x.found).map((x) => [x.found.name, x.found]));
    return refs.map((ref) => snapshot(ref.name, found.get(ref.name)));
  };
  const list = async (collectionId) => {
    const answer = await call('runQuery', { structuredQuery: { from: [{ collectionId }] } });
    return { docs: answer.filter((x) => x.document).map((x) => snapshot(x.document.name, x.document)) };
  };

  const doc = (path) => {
    const ref = { name: `${ROOT}/${path}` };
    return Object.assign(ref, { get: async () => (await getAll(ref))[0] });
  };
  const collection = (name) => ({ list: name, doc: (id) => doc(`${name}/${id}`), get: () => list(name) });

  /**
   * Everything in a transaction is written together or not at all. Each document that was read has to
   * be unchanged by then. If it is not, the whole task starts over with the newer version.
   */
  async function runTransaction(task) {
    for (let attempt = 1; ; attempt++) {
      const seen = new Map();
      const writes = [];
      const note = (found) => { seen.set(found.name, found.updateTime); return found; };
      const result = await task({
        getAll: async (...refs) => (await getAll(...refs)).map(note),
        get: async (from) => {
          if (!from.list) return note(await from.get());
          const found = await from.get();
          found.docs.forEach(note);
          return found;
        },
        set: (ref, value) => writes.push({ name: ref.name, update: { name: ref.name, fields: fields(value) } }),
        delete: (ref) => writes.push({ name: ref.name, delete: ref.name }),
      });
      if (!writes.length) return result;
      try {
        await call('commit', {
          writes: writes.map(({ name, ...write }) => {
            if (!seen.has(name)) return write;
            const updateTime = seen.get(name);
            return { ...write, currentDocument: updateTime ? { updateTime } : { exists: false } };
          }),
        });
        return result;
      } catch (error) {
        const changed = ['ABORTED', 'FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND'].includes(error.code);
        if (!changed || attempt === TRIES) throw error;
        await new Promise((resolve) => setTimeout(resolve, 60 * 2 ** attempt * (0.5 + Math.random())));
      }
    }
  }

  return { getAll, collection, runTransaction };
}
