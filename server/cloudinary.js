import crypto from 'node:crypto';
import { config } from './config.js';
import { loadKeys } from './database.js';

const { cloudName } = config.cloudinary;
const ROOT_FOLDER = 'nexora';
const FOLDERS = ['members', 'people', 'gallery', 'events', 'projects', 'sponsors', 'site', 'blog'];
const KINDS = { image: 'jpg,png,webp', video: 'mp4,mov,webm,m4v' };

/** From the .env file, or on the live site from the part of the database that only an admin can read. */
const keys = async () => (config.live ? loadKeys() : config.cloudinary);

export const cloudReady = async () => {
  const { apiKey, apiSecret } = await keys();
  return Boolean(cloudName && apiKey && apiSecret);
};

export function sign(params, apiSecret) {
  const text = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('&');
  return crypto.createHash('sha1').update(text + apiSecret).digest('hex');
}

/** One-time permission for the browser to upload a single picture or video. The secret never leaves the server. */
export async function uploadTicket(folder, label, kind = 'image') {
  if (!FOLDERS.includes(folder) || !Object.hasOwn(KINDS, kind)) return null;
  const { apiKey, apiSecret } = await keys();
  const slug = String(label || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const params = {
    allowed_formats: KINDS[kind],
    asset_folder: `${ROOT_FOLDER}/${folder}`,
    overwrite: 'false',
    public_id: `${ROOT_FOLDER}/${folder}/${slug ? `${slug}-` : ''}${crypto.randomBytes(5).toString('hex')}`,
    timestamp: Math.floor(Date.now() / 1000),
  };
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`,
    fields: { ...params, api_key: apiKey, signature: sign(params, apiSecret) },
  };
}

async function adminApi(path, options = {}) {
  const { apiKey, apiSecret } = await keys();
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}${path}`, {
    ...options,
    headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')}` },
    signal: AbortSignal.timeout(20_000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message || `Cloudinary answered ${response.status}`);
  return body;
}

async function listKind(kind) {
  const found = [];
  let cursor = '';
  do {
    const page = await adminApi(
      `/resources/${kind}/upload?prefix=${ROOT_FOLDER}/&max_results=500${cursor ? `&next_cursor=${encodeURIComponent(cursor)}` : ''}`,
    );
    found.push(...page.resources.map((r) => ({ kind, publicId: r.public_id, bytes: r.bytes, createdAt: r.created_at })));
    cursor = page.next_cursor || '';
  } while (cursor);
  return found;
}

/** Every picture and video of this site. */
export const listMedia = async () => (await Promise.all(Object.keys(KINDS).map(listKind))).flat();

export async function deleteMedia(items) {
  for (const kind of Object.keys(KINDS)) {
    const ids = items.filter((m) => m.kind === kind).map((m) => m.publicId);
    for (let i = 0; i < ids.length; i += 100) {
      const query = ids.slice(i, i + 100).map((id) => `public_ids[]=${encodeURIComponent(id)}`).join('&');
      await adminApi(`/resources/${kind}/upload?${query}&invalidate=true`, { method: 'DELETE' });
    }
  }
}
