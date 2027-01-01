import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { connected, isCurrent, loadContent, loadCopy, saveAll, saveOne } from './database.js';
import { backupContent, listFiles, readJson, shippedDir, withLock, writeJson } from './storage.js';
import { SECTIONS, collectUsed, fullPost, publicView, withPrivateFiles, withoutFiles } from './schema.js';
import { visibleTo } from '../src/lib/visible.js';
import { seed } from './seed.js';

const FRESH_MS = 30_000;
const COPY_MS = 3_000;
let cache = null;
let checkedAt = 0;

// Sections added in a later version start from the seed instead of being missing.
function complete(saved) {
  const base = { updatedAt: new Date().toISOString(), ...seed() };
  return saved ? { ...base, ...saved, revisions: { ...base.revisions, ...saved.revisions } } : base;
}

/** What visitors may see, with the full posts. This is what the live site is made from. */
export function copyOf(saved) {
  const { revisions, ...content } = complete(saved);
  return visibleTo(content);
}

/** With Firestore, content.json is only a spare copy, so a full disk must not fail a save that already worked. */
const keepCopy = (content) => writeJson('content', content).catch((error) => console.warn('[nexora] Could not write the spare copy:', error.message));

async function loadFromFirestore() {
  const spare = await readJson('content', null);
  try {
    let saved = await loadContent();
    if (!saved) {
      // First start with this database: move in what the site already had.
      await saveAll(complete(spare), copyOf, { onlyIfEmpty: true });
      saved = await loadContent();
      console.log('[nexora] Firestore was empty, so the current site content was copied into it.');
    } else if (spare && spare.updatedAt !== saved.updatedAt) {
      await backupContent(spare).catch(() => {});
    }
    const content = complete(saved);
    await keepCopy(content);
    return content;
  } catch (error) {
    if (!spare) throw error;
    console.warn(`[nexora] ${error.message} Showing the spare copy until Firestore answers.`);
    return complete(spare);
  }
}

async function loadFromDisk() {
  const saved = await readJson('content', null);
  const content = complete(saved);
  if (!saved) await writeJson('content', content);
  return content;
}

/** Notices what another server saved, such as the live site while you work on localhost. */
async function refresh() {
  checkedAt = Date.now();
  if (await isCurrent(cache.revisions)) return;
  await withLock('content', async () => {
    const saved = await loadContent();
    if (!saved) return;
    cache = complete(saved);
    await keepCopy(cache);
  });
}

/** Visitors get the kept copy at once while it is checked in the background. Admins wait for the latest. */
export async function getContent({ latest = false } = {}) {
  // Nothing private is kept in memory on the live site: each admin request reads it with its own rights.
  if (config.live) return complete(await loadContent());
  if (!cache) {
    await withLock('content', async () => {
      if (cache) return;
      cache = await (connected ? loadFromFirestore() : loadFromDisk());
      checkedAt = Date.now();
    });
  } else if (connected && latest) {
    await refresh();
  } else if (connected && Date.now() - checkedAt > FRESH_MS) {
    refresh().catch((error) => console.warn('[nexora]', error.message));
  }
  return cache;
}

let copy = null;
let asking = null;

/**
 * The visitors' copy for the live site, never more than a few seconds old. If the database cannot be
 * reached, the last one is used, and right after a start the one that came with the code.
 */
async function getCopy() {
  if (copy && Date.now() - checkedAt < COPY_MS) return copy;
  asking ??= (async () => {
    try {
      const found = await loadCopy();
      if (!found) throw new Error('The database has no copy of the site yet.');
      if (found.updatedAt !== copy?.updatedAt) copy = withoutFiles(found, new Set((await listFiles()).map((f) => f.id)));
    } catch (error) {
      console.warn('[nexora] Using the kept copy of the site:', error.message);
      copy ??= JSON.parse(await fs.readFile(path.join(shippedDir, 'site.json'), 'utf8'));
    }
    checkedAt = Date.now();
  })().finally(() => { asking = null; });
  await asking;
  return copy;
}

let shown = { from: null };

/** What visitors get. Worked out once after every change instead of on every visit. */
async function getShown() {
  const from = await (config.live ? getCopy() : getContent());
  if (shown.from !== from) {
    const { revisions, ...content } = from;
    const visible = visibleTo(content);
    shown = { from, view: publicView(content), files: collectUsed(visible).files, posts: visible.posts };
  }
  return shown;
}

export const getPublic = async () => (await getShown()).view;

/** A document is public only while something that visitors can see links to it. */
export const isPublicFile = async (id) => (await getShown()).files.has(id);

/** The same with every draft, for a signed-in admin. */
export async function getPreview() {
  const { revisions, ...content } = await getContent();
  return withPrivateFiles({ ...content, posts: content.posts.map(fullPost), preview: true });
}

export async function getPost(slug) {
  const post = (await getShown()).posts.find((p) => p.slug === slug);
  return post ? fullPost(post) : null;
}

export async function saveSection(name, value, revision) {
  const clean = SECTIONS[name](value);
  if (config.live) {
    if (!(await saveOne(name, clean, revision, new Date().toISOString(), copyOf))) return { conflict: true };
    checkedAt = 0;
    return { value: clean, revision: revision + 1 };
  }
  await getContent();
  return withLock('content', async () => {
    if (!connected && revision !== cache.revisions[name]) return { conflict: true };
    const updatedAt = new Date().toISOString();
    const before = cache;
    const next = { ...before, [name]: clean, revisions: { ...before.revisions, [name]: revision + 1 }, updatedAt };
    if (connected) {
      if (!(await saveOne(name, clean, revision, updatedAt, copyOf))) return { conflict: true };
      await backupContent(before).catch(() => {});
      await keepCopy(next);
    } else {
      await backupContent(before);
      await writeJson('content', next);
    }
    cache = next;
    return { value: clean, revision: revision + 1 };
  });
}

export async function replaceAll(incoming) {
  const now = await getContent({ latest: true });
  return withLock('content', async () => {
    const before = config.live ? now : cache;
    const next = { revisions: {}, updatedAt: new Date().toISOString() };
    for (const [name, clean] of Object.entries(SECTIONS)) {
      next[name] = name in incoming ? clean(incoming[name]) : before[name];
      next.revisions[name] = (before.revisions[name] || 0) + 1;
    }
    if (config.live) {
      await saveAll(next, copyOf);
      checkedAt = 0;
      return next;
    }
    await backupContent(cache).catch((error) => { if (!connected) throw error; });
    if (connected) {
      await saveAll(next, copyOf);
      await keepCopy(next);
    } else {
      await writeJson('content', next);
    }
    cache = next;
    return next;
  });
}

export async function usedMedia() {
  return collectUsed(await getContent({ latest: true }));
}
