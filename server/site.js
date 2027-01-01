import fs from 'node:fs/promises';
import path from 'node:path';
import compression from 'compression';
import express from 'express';
import { ROOT, config } from './config.js';
import { createApi } from './app.js';
import { getPost, getPublic } from './content.js';
import { fillPage } from './seo.js';
import { pageSeo } from '../src/lib/seo.js';

const dist = path.join(ROOT, 'dist');
const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8').catch(() => {
  throw new Error('No build found. Run "npm run build" first.');
});

/** The page for one address, with the content in it so the first paint does not wait for a second request. */
function render(content, seo) {
  const data = `<script type="application/json" id="nexora-content">${JSON.stringify(content).replace(/</g, '\\u003c')}</script>`;
  return fillPage(template, content, seo).replace('</head>', () => `  ${data}\n  </head>`);
}

/** The whole website: pages, API and files. Used by index.js, and by vercel.js for the live site. */
export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

const site = new URL(config.siteUrl);
app.use((req, res, next) => {
  // One address for every page. With two, search engines split the site's standing between them.
  if (req.hostname === `www.${site.hostname}`) return res.redirect(301, site.origin + req.originalUrl);
  if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000');
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://res.cloudinary.com https://i.ytimg.com",
      "media-src 'self' https:",
      "connect-src 'self' https://api.cloudinary.com https://res.cloudinary.com",
      "frame-src 'self' https://maps.google.com https://www.google.com https://www.youtube-nocookie.com https://player.vimeo.com https://drive.google.com https://www.instagram.com",
      "object-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; '),
  });
  next();
});

// Vercel does this itself.
if (!config.live) app.use(compression());
app.use(createApi());
// Built files carry a fingerprint in their name, so browsers can keep them for good.
app.use('/build', express.static(path.join(dist, 'build'), { maxAge: '1y', immutable: true, fallthrough: false }));
app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '30d' }));
app.use('/fonts', express.static(path.join(dist, 'fonts'), { maxAge: '1y', immutable: true }));
app.use(express.static(dist, { index: false, maxAge: '1h' }));
app.get('/{*path}', async (req, res) => {
  let content = await getPublic();
  let seo = pageSeo(content, req.path);
  const { search } = new URL(req.originalUrl, 'http://localhost');
  const preview = req.query.preview === '1';
  // "/Events/" and the like lead to the one right address, for good. A year without a team leads to the
  // newest one only for now, since browsers would remember it and skip that year once it is published.
  if (seo.status === 200 && seo.path !== decodeURIComponent(req.path) && !preview) {
    return res.redirect(seo.kind === 'team' && !seo.item && /^\/team\/[^/]/i.test(req.path) ? 302 : 301, encodeURI(seo.path) + search);
  }
  if (seo.kind === 'post') {
    // A post opened from a shared link arrives complete, without a second request.
    const at = content.posts.indexOf(seo.item);
    content = { ...content, posts: content.posts.with(at, await getPost(seo.item.slug)) };
    seo = pageSeo(content, req.path);
  }
  if (!seo.index || preview) res.set('X-Robots-Tag', 'noindex');
  res.status(seo.status).set('Cache-Control', 'no-cache').type('html').send(render(content, seo));
});
