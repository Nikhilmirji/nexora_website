import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  // No .env file: settings come from the host's environment instead.
}

const env = process.env;

/** Names that every visitor can see anyway, in the address of each photo for example. They are not secrets. */
const PROJECT = 'nexora-main-website';
const CLOUD = 'corjqmhq';

/** On the live site (server/vercel.js) there are no private keys: see auth-live.js and rest.js. */
const live = env.NEXORA_LIVE === '1';
const dataDir = path.resolve(ROOT, env.DATA_DIR || 'data');

/** The Firebase private key: from the host's settings, or a file dropped into the data folder. */
function readFirebaseKey() {
  let raw = env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (raw && !raw.startsWith('{')) raw = Buffer.from(raw, 'base64').toString('utf8');
  if (!raw) {
    const names = fs.existsSync(dataDir) ? fs.readdirSync(dataDir) : [];
    const name = names.find((n) => n === 'firebase-key.json' || /firebase-adminsdk.*\.json$/.test(n));
    if (!name) return null;
    raw = fs.readFileSync(path.join(dataDir, name), 'utf8');
  }
  let key;
  try {
    key = JSON.parse(raw);
  } catch {
    // Never print the parser's message: it can quote part of the key.
    throw new Error('The Firebase private key could not be read. Download a new one from Firebase.');
  }
  if (!key.private_key || !key.client_email) throw new Error('That file is not a Firebase private key. Use Project settings > Service accounts > Generate new private key.');
  return key;
}

function firestoreSettings() {
  const projectId = env.FIREBASE_PROJECT_ID;
  if (env.FIRESTORE_EMULATOR_HOST) return { projectId: projectId || 'demo-nexora' };
  const key = readFirebaseKey();
  if (!key) {
    if (projectId) console.warn(`[nexora] No Firebase private key found, so changes are saved in the data folder and not in Firestore (${projectId}).`);
    return null;
  }
  if (projectId && key.project_id !== projectId) throw new Error(`The Firebase key belongs to "${key.project_id}", but the site is set to use "${projectId}".`);
  return { projectId: key.project_id, credentials: { client_email: key.client_email, private_key: key.private_key } };
}

/** The one public address of the site. Search engines are told to list the pages under it. */
function siteAddress() {
  try {
    return new URL(env.SITE_URL || 'https://nexoravibe.in').origin;
  } catch {
    throw new Error('SITE_URL must be a full address, such as https://nexoravibe.in');
  }
}

export const config = {
  live,
  siteUrl: siteAddress(),
  port: Number(env.PORT) || 3000,
  production: env.NODE_ENV === 'production',
  dataDir,
  maxFileBytes: (Number(env.MAX_FILE_MB) || 40) * 1024 * 1024,
  // A number means how many proxies sit in front of the site.
  trustProxy: live ? 1 : /^\d+$/.test(env.TRUST_PROXY || '') ? Number(env.TRUST_PROXY) : env.TRUST_PROXY || 'loopback',
  initialPassword: env.ADMIN_INITIAL_PASSWORD || '',
  firestore: live ? { projectId: PROJECT } : firestoreSettings(),
  cloudinary: {
    cloudName: env.CLOUDINARY_CLOUD_NAME || CLOUD,
    apiKey: env.CLOUDINARY_API_KEY || '',
    apiSecret: env.CLOUDINARY_API_SECRET || '',
  },
};
