import path from 'node:path';
import express from 'express';
import { ROOT, config } from './config.js';
import { cloudReady, deleteMedia, listMedia, uploadTicket } from './cloudinary.js';
import { getContent, getPost, getPreview, getPublic, isPublicFile, replaceAll, saveSection, usedMedia } from './content.js';
import { DatabaseOffline, asAdmin, connected } from './database.js';
import { InvalidContent, SECTIONS } from './schema.js';
import { robots, sitemap } from './seo.js';
import { MIN_PASSWORD, changePassword, currentSession, ensureAuth, login, logout, requireAdmin, retryAfter } from './session.js';
import { drawEvent } from './share.js';
import { deleteFiles, describeUpload, findFile, listFiles, saveFile } from './storage.js';

const GRACE_MS = 24 * 60 * 60 * 1000;

export function createApi() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use('/api', (req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' });
    next();
  });

  const json = express.json({ limit: '4mb' });

  /* ---------- Public ---------- */

  app.get('/api/content', async (req, res) => {
    // Admins can look at drafts before publishing them.
    const session = req.query.preview === '1' && (await currentSession(req));
    if (session) return res.json(await asAdmin(session, getPreview));
    res.set('Cache-Control', 'no-cache').json(await getPublic());
  });

  app.get('/api/posts/:slug', async (req, res) => {
    const post = await getPost(req.params.slug);
    if (!post) return res.status(404).json({ error: 'This post is not available.' });
    res.set('Cache-Control', 'no-cache').json(post);
  });

  /* ---------- For search engines ---------- */

  app.get('/robots.txt', (req, res) => { res.type('text').set('Cache-Control', 'public, max-age=3600').send(robots()); });
  app.get('/sitemap.xml', async (req, res) => { res.type('application/xml').set('Cache-Control', 'public, max-age=600').send(sitemap(await getPublic())); });

  /* ---------- Pictures for shared links ---------- */

  const sharePicture = (read, cache) => async (req, res, next) => {
    const event = (await read()).events.find((e) => `${e.slug}.png` === req.params.name);
    if (!event) return next();
    res.type('png').set('Cache-Control', cache).send(await drawEvent(event));
  };
  app.get('/share/:name', sharePicture(getPublic, 'public, max-age=86400'));
  // Drafts, for the admin panel. The sign-in cookie is only sent to addresses under /api.
  app.get('/api/admin/share/:name', requireAdmin, sharePicture(getPreview, 'no-store'));

  /* ---------- Documents ---------- */

  // Fonts and picture decoders that some PDFs need when they are shown on the site.
  for (const folder of ['cmaps', 'standard_fonts', 'wasm']) {
    app.use(`/files/reader/${folder}`, express.static(path.join(ROOT, 'node_modules/pdfjs-dist', folder), { maxAge: '30d', fallthrough: false }));
  }

  const sendDocument = (allowed, cache) => async (req, res) => {
    const file = /^[a-f0-9]{18}$/.test(req.params.id) && (await allowed(req.params.id)) ? await findFile(req.params.id) : null;
    if (!file) return res.status(404).type('text').send('This document is no longer available.');
    const inline = file.ext === 'pdf' && req.query.download !== '1';
    res.set({
      'Content-Type': file.mime,
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${file.name.replace(/["\\]/g, '')}"`,
      'X-Content-Type-Options': 'nosniff',
      // Search results lead to the page about a document, not to a bare file that may be out of date.
      'X-Robots-Tag': 'noindex',
      'Cache-Control': cache,
    });
    res.sendFile(file.path, { dotfiles: 'allow', cacheControl: false });
  };
  // A replaced document gets a new address, so a kept copy is never out of date.
  app.get('/files/:id/:name', sendDocument(isPublicFile, 'public, max-age=604800, immutable'));
  // Also the ones that are switched off or not saved yet, for the admin panel and its previews.
  app.get('/api/admin/files/:id/:name', requireAdmin, sendDocument(() => true, 'no-store'));

  /* ---------- Sign in ---------- */

  app.post('/api/admin/login', json, async (req, res) => {
    const wait = retryAfter(req.ip);
    if (wait) return res.status(429).json({ error: `Too many wrong passwords. Try again in ${Math.ceil(wait / 60)} minutes.` });
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 200) : '';
    if (!password) return res.status(400).json({ error: 'Type the password.' });
    const { status, ...body } = await login(req, res, password);
    res.status(status).json(body);
  });

  app.get('/api/admin/session', async (req, res) => {
    await ensureAuth();
    const session = await currentSession(req);
    res.json({ signedIn: Boolean(session), isInitial: Boolean(session?.isInitial) });
  });

  /* ---------- Everything below needs a signed-in admin ---------- */

  const admin = express.Router();
  admin.use(requireAdmin);

  admin.post('/logout', async (req, res) => {
    await logout(req, res);
    res.json({ ok: true });
  });

  admin.post('/password', json, async (req, res) => {
    const { current, next } = req.body || {};
    if (typeof current !== 'string' || typeof next !== 'string') return res.status(400).json({ error: 'Fill in both passwords.' });
    const { status, ...body } = await changePassword(req, current.slice(0, 200), next.slice(0, 200));
    res.status(status).json({ ...body, minimum: MIN_PASSWORD });
  });

  admin.get('/content', async (req, res) => {
    res.json({ ...(await getContent({ latest: true })), cloudReady: await cloudReady(), database: connected ? config.firestore.projectId : null, live: config.live });
  });

  admin.put('/content/:section', json, async (req, res) => {
    const { section } = req.params;
    if (!Object.hasOwn(SECTIONS, section)) return res.status(404).json({ error: 'Unknown section.' });
    const result = await saveSection(section, req.body?.value, req.body?.revision);
    if (result.conflict) {
      return res.status(409).json({ error: 'Someone else changed this in another tab or device. Reload to get the latest version.' });
    }
    res.json(result);
  });

  admin.post('/upload-ticket', json, async (req, res) => {
    if (!(await cloudReady())) return res.status(503).json({ error: 'Cloudinary is not set up. Add its keys to the .env file.' });
    const ticket = await uploadTicket(req.body?.folder, req.body?.label, req.body?.kind);
    if (!ticket) return res.status(400).json({ error: 'Unknown folder or kind of file.' });
    res.json(ticket);
  });

  admin.post('/files', (req, res, next) => {
    if (config.live) return res.status(400).json({ error: 'The live site cannot keep new files. Add them in the admin panel on the club\'s computer.' });
    next();
  }, express.raw({ type: () => true, limit: config.maxFileBytes }), async (req, res) => {
    const name = decodeURIComponent(req.get('x-file-name') || '');
    const kind = describeUpload(name, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0));
    if (kind.error) return res.status(400).json({ error: kind.error });
    res.json(await saveFile(name, req.body, kind.ext));
  });

  async function findUnused() {
    const used = await usedMedia();
    const old = (date) => Date.now() - new Date(date).getTime() > GRACE_MS;
    const [media, files] = await Promise.all([(await cloudReady()) ? listMedia() : [], listFiles()]);
    return {
      media, files,
      unusedMedia: media.filter((m) => !used.media.has(m.publicId) && old(m.createdAt)),
      unusedFiles: config.live ? [] : files.filter((f) => !used.files.has(f.id) && old(f.uploadedAt)),
    };
  }
  const total = (items, key) => items.reduce((sum, item) => sum + (item[key] || 0), 0);

  admin.get('/storage', async (req, res) => {
    const { media, files, unusedMedia, unusedFiles } = await findUnused();
    res.json({
      media: { count: media.length, bytes: total(media, 'bytes'), unused: unusedMedia.length },
      files: { count: files.length, bytes: total(files, 'size'), unused: unusedFiles.length },
    });
  });

  admin.post('/storage/clean', async (req, res) => {
    const { unusedMedia, unusedFiles } = await findUnused();
    await deleteMedia(unusedMedia);
    if (!config.live) await deleteFiles(unusedFiles.map((f) => f.id));
    res.json({ media: unusedMedia.length, files: unusedFiles.length });
  });

  admin.get('/backup', async (req, res) => {
    const { revisions, ...content } = await getContent({ latest: true });
    res.attachment(`nexora-content-${new Date().toISOString().slice(0, 10)}.json`).json(content);
  });

  admin.post('/restore', express.json({ limit: '12mb' }), async (req, res) => {
    const looksRight = req.body && Array.isArray(req.body.teams) && Array.isArray(req.body.events);
    if (!looksRight) return res.status(400).json({ error: 'That is not a Nexora backup file.' });
    res.json(await replaceAll(req.body));
  });

  app.use('/api/admin', admin);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof InvalidContent) return res.status(400).json({ error: error.message });
    if (error instanceof DatabaseOffline) {
      console.error(`[nexora] ${req.method} ${req.path}`, error.message);
      return res.status(503).json({ error: 'The database did not answer, so this could not be confirmed. Check the internet connection, reload, and try again.' });
    }
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ error: `That file is too big. The limit is ${Math.round(config.maxFileBytes / 1048576)} MB.` });
    }
    if (error instanceof URIError || (error.status && error.status < 500)) return res.status(error.status || 400).json({ error: 'That request could not be read.' });
    console.error(`[nexora] ${req.method} ${req.path}`, error);
    res.status(500).json({ error: 'Something went wrong on the server. Nothing was saved.' });
  });

  return app;
}
