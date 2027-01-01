import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, config } from './config.js';

const BACKUPS_TO_KEEP = 30;
const filesDir = path.join(config.dataDir, 'files');
const backupDir = path.join(config.dataDir, 'backups');

const locks = new Map();

/** Run writes to the same document one after another. */
export function withLock(name, task) {
  const previous = locks.get(name) ?? Promise.resolve();
  const next = previous.then(task, task);
  locks.set(name, next.catch(() => {}));
  return next;
}

export async function readJson(name, fallback) {
  try {
    return JSON.parse(await fs.readFile(path.join(config.dataDir, `${name}.json`), 'utf8'));
  } catch (error) {
    // Only a missing file may fall back. A damaged file must never be silently replaced.
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

export async function writeJson(name, value) {
  await fs.mkdir(config.dataDir, { recursive: true });
  const target = path.join(config.dataDir, `${name}.json`);
  const temp = `${target}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(temp, JSON.stringify(value, null, 2), { mode: 0o600 });
  // Windows can briefly refuse a rename while another process has the file open.
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(temp, target);
      return;
    } catch (error) {
      if (attempt >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) {
        await fs.rm(temp, { force: true });
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 40 * (attempt + 1)));
    }
  }
}

export const removeJson = (name) => fs.rm(path.join(config.dataDir, `${name}.json`), { force: true });

export async function backupContent(content) {
  await fs.mkdir(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  await fs.writeFile(path.join(backupDir, `content-${stamp}.json`), JSON.stringify(content), { mode: 0o600 });
  const names = (await fs.readdir(backupDir)).filter((n) => n.startsWith('content-')).sort();
  await Promise.all(
    names.slice(0, -BACKUPS_TO_KEEP).map((n) => fs.rm(path.join(backupDir, n), { force: true })),
  );
}

/* ---------- Uploaded documents (PDF, PPT) ---------- */

/**
 * The live site cannot keep files, so the published documents travel with its code, in this folder.
 * `npm run ship` fills it from the data folder (see ship.js).
 */
export const shippedDir = path.join(ROOT, 'shipped');
const readIndex = async () => (config.live ? JSON.parse(await fs.readFile(path.join(shippedDir, 'files.json'), 'utf8')) : readJson('files', {}));

const KINDS = {
  pdf: { mime: 'application/pdf', magic: '25504446' },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', magic: '504b0304' },
  ppt: { mime: 'application/vnd.ms-powerpoint', magic: 'd0cf11e0' },
};

export function describeUpload(name, buffer) {
  const ext = path.extname(name).slice(1).toLowerCase();
  const kind = KINDS[ext];
  if (!kind) return { error: 'Only PDF, PPT and PPTX files can be uploaded.' };
  if (buffer.subarray(0, 4).toString('hex') !== kind.magic) {
    return { error: `That file is not a valid ${ext.toUpperCase()}.` };
  }
  return { ext, mime: kind.mime };
}

export async function saveFile(name, buffer, ext) {
  await fs.mkdir(filesDir, { recursive: true });
  const id = crypto.randomBytes(9).toString('hex');
  await fs.writeFile(path.join(filesDir, `${id}.${ext}`), buffer);
  const base = path.basename(name, path.extname(name)).replace(/[^\w.\- ]+/g, '').trim().slice(0, 80) || 'document';
  const record = { id, name: `${base}.${ext}`, ext, size: buffer.length, uploadedAt: new Date().toISOString() };
  await withLock('files', async () => {
    const index = await readJson('files', {});
    index[id] = record;
    await writeJson('files', index);
  });
  return record;
}

export async function findFile(id) {
  const record = (await readIndex())[id];
  if (!record) return null;
  return { ...record, mime: KINDS[record.ext].mime, path: path.join(config.live ? shippedDir : filesDir, `${id}.${record.ext}`) };
}

export async function listFiles() {
  return Object.values(await readIndex());
}

export async function deleteFiles(ids) {
  await withLock('files', async () => {
    const index = await readJson('files', {});
    for (const id of ids) {
      if (!index[id]) continue;
      await fs.rm(path.join(filesDir, `${id}.${index[id].ext}`), { force: true });
      delete index[id];
    }
    await writeJson('files', index);
  });
}
