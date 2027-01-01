/**
 * Every value saved from the admin panel passes through here. Unknown fields are
 * dropped, text is trimmed to size, and links and images are checked, so a bad
 * save can never break the public site.
 */
import crypto from 'node:crypto';
import { config } from './config.js';
import { visibleTo } from '../src/lib/visible.js';

export const newId = () => crypto.randomBytes(5).toString('hex');

export class InvalidContent extends Error {}

const text = (value, max = 200) => (typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim().slice(0, max) : '');
const bool = (value, fallback = false) => (typeof value === 'boolean' ? value : fallback);
const oneOf = (value, options, fallback = options[0]) => (options.includes(value) ? value : fallback);
const list = (value, max, clean) => (Array.isArray(value) ? value.slice(0, max).map(clean).filter(Boolean) : []);
const id = (value) => (typeof value === 'string' && /^[\w-]{1,60}$/.test(value) ? value : newId());
const ref = (value) => (typeof value === 'string' && /^[\w-]{1,60}$/.test(value) ? value : '');
const color = (value, fallback) => (/^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback);
const email = (value) => (/^[^\s@:/]+@[^\s@/]+\.[^\s@/]+$/.test(text(value, 200)) ? text(value, 200).toLowerCase() : '');
const phone = (value) => (/^\+?\d[\d\s()-]{6,22}$/.test(text(value, 24)) ? text(value, 24) : '');
const dateOnly = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '');
const dateTime = (value) => (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(value) ? value : '');

export function link(value) {
  let raw = text(value, 600);
  if (!raw) return '';
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  if (raw.startsWith('#')) return raw;
  if (/^[^\s@:/]+@[^\s@/]+\.[^\s@/]+$/.test(raw)) raw = `mailto:${raw}`;
  if (!/^[a-z][a-z\d+.-]*:/i.test(raw)) raw = `https://${raw}`;
  try {
    const url = new URL(raw);
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

/** Saving something without a name must never delete it, so the admin is asked for one. */
function named(value, key, message) {
  if (!text(value[key])) throw new InvalidContent(message);
  return true;
}

export function image(value) {
  if (!value || typeof value !== 'object') return null;
  const url = text(value.url, 600);
  const ours = url.startsWith(`https://res.cloudinary.com/${config.cloudinary.cloudName}/image/upload/`);
  if (!ours && !/^\/assets\/[\w./-]+$/.test(url)) return null;
  const size = (n) => (Number.isFinite(n) && n > 0 && n < 20000 ? Math.round(n) : 0);
  return {
    url,
    publicId: ours ? text(value.publicId, 200) : '',
    width: size(value.width) || 1,
    height: size(value.height) || 1,
    alt: text(value.alt, 200),
  };
}

/** A video uploaded to our own Cloudinary account. Videos from other sites are plain links. */
export function video(value) {
  const url = text(value?.url, 600);
  if (!url.startsWith(`https://res.cloudinary.com/${config.cloudinary.cloudName}/video/upload/`)) return null;
  const size = (n) => (Number.isFinite(n) && n > 0 && n < 20000 ? Math.round(n) : 0);
  return { url, publicId: text(value.publicId, 200), width: size(value.width) || 16, height: size(value.height) || 9 };
}

function file(value) {
  if (!value || typeof value !== 'object' || !/^[a-f0-9]{18}$/.test(value.id)) return null;
  return { id: value.id, name: text(value.name, 120) || 'document.pdf', ext: oneOf(value.ext, ['pdf', 'ppt', 'pptx']), size: Number(value.size) || 0 };
}

export function slugify(value) {
  return text(value, 80).toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^[-.]+|[-.]+$/g, '');
}

const RESERVED = new Set([
  'events', 'gallery', 'team', 'sponsors', 'blog', 'api', 'files', 'assets', 'fonts', 'src', 'server', 'data',
  'share', 'build', 'nexoraadmin', 'nexora-admin', 'admin', 'index.html', 'robots.txt', 'sitemap.xml', 'favicon.ico',
]);

/* ---------- People and team ---------- */

const links = (value = {}) => ({
  linkedin: link(value?.linkedin),
  github: link(value?.github),
  instagram: link(value?.instagram),
  twitter: link(value?.twitter),
  portfolio: link(value?.portfolio),
});

const person = (p) => p && text(p.name) && { id: id(p.id), name: text(p.name, 100), role: text(p.role, 200), photo: image(p.photo), links: links(p.links) };

const people = (value) => ({
  founding: list(value?.founding, 12, person),
  advisors: list(value?.advisors, 24, person),
});

const structure = (value) => ({
  domains: list(value?.domains, 24, (d) => d && named(d, 'name', 'Every domain needs a name. Type one, or remove the domain.') && { id: id(d.id), name: text(d.name, 40), icon: text(d.icon, 30) || 'code' }),
  positions: list(value?.positions, 40, (p) => p && named(p, 'title', 'Every position needs a name. Type one, or remove the position.') && {
    id: id(p.id),
    title: text(p.title, 60),
    scope: oneOf(p.scope, ['domain', 'leadership', 'support']),
    level: Math.min(9, Math.max(1, Math.round(Number(p.level)) || 1)),
  }),
});

const member = (m) => m && text(m.name) && {
  id: id(m.id),
  name: text(m.name, 100),
  positionId: ref(m.positionId),
  domainId: ref(m.domainId),
  title: text(m.title, 80),
  photo: image(m.photo),
  links: links(m.links),
};

const teams = (value) => {
  const cleaned = list(value, 60, (t) => t && named(t, 'label', 'Every core team needs a year.') && {
    id: id(t.id),
    label: text(t.label, 20),
    published: bool(t.published),
    members: list(t.members, 200, member),
  });
  const labels = cleaned.map((t) => t.label.toLowerCase());
  if (new Set(labels).size !== labels.length) throw new InvalidContent('Two core teams have the same year. Give each one its own year.');
  // Newest year first, always.
  return cleaned.sort((a, b) => b.label.localeCompare(a.label, 'en', { numeric: true }));
};

/* ---------- Gallery ---------- */

const photo = (p) => {
  const img = image(p?.image);
  return img && { id: id(p.id), image: img, caption: text(p.caption, 200), featured: bool(p.featured) };
};

const gallery = (value) => {
  const used = new Set();
  return list(value, 200, (s) => {
    if (!s) return null;
    named(s, 'title', 'Every album needs a name.');
    let slug = slugify(s.slug || s.title) || newId();
    while (used.has(slug)) slug = `${slug}-${newId().slice(0, 3)}`;
    used.add(slug);
    return {
      id: id(s.id),
      title: text(s.title, 100),
      slug,
      date: dateTime(s.date),
      description: text(s.description, 600),
      published: bool(s.published, true),
      photos: list(s.photos, 500, photo),
    };
  });
};

/* ---------- Events ---------- */

const item = (fields) => (value) => {
  if (!value || typeof value !== 'object') return null;
  const out = { id: id(value.id) };
  for (const [key, clean] of Object.entries(fields)) out[key] = clean(value[key]);
  return out;
};
const short = (v) => text(v, 160);
const long = (v) => text(v, 4000);

const BLOCKS = {
  text: { body: long, image, side: (v) => oneOf(v, ['right', 'left']) },
  stats: { items: (v) => list(v, 12, item({ value: short, label: short })) },
  countdown: { note: short },
  // Without an icon the words of the title choose the symbol (src/lib/schedule.js).
  timeline: { items: (v) => list(v, 120, item({ day: short, date: dateOnly, time: short, title: short, details: (x) => text(x, 600), icon: (x) => text(x, 30) })) },
  prizes: {
    total: short,
    share: (v) => bool(v, true),
    terms: (v) => text(v, 1200),
    items: (v) => list(v, 30, item({ place: short, amount: short, winners: (x) => Math.min(99, Math.max(1, Math.round(Number(x)) || 1)), note: short, tone: (x) => oneOf(x, ['gold', 'silver', 'bronze', 'cyan', 'violet']) })),
  },
  tracks: { items: (v) => list(v, 40, item({ title: short, prize: short, description: (x) => text(x, 600), icon: (x) => text(x, 30) || 'code' })) },
  projects: {
    items: (v) => list(v, 100, item({
      rank: short, title: short, team: short, members: (x) => text(x, 400), description: (x) => text(x, 1500), track: short,
      image, github: link, demo: link, video: link, slides: file, slidesUrl: link,
    })),
  },
  photos: { items: (v) => list(v, 200, photo), sectionId: ref },
  people: { items: (v) => list(v, 80, item({ name: short, role: short, photo: image, url: link })) },
  faqs: { items: (v) => list(v, 60, item({ question: (x) => text(x, 300), answer: long })) },
  sponsors: { items: (v) => list(v, 60, item({ name: short, logo: image, url: link })) },
  files: { items: (v) => list(v, 40, item({ label: short, file, url: link })) },
  cta: { body: (v) => text(v, 600), label: short, url: link },
};

const block = (b) => {
  const fields = b && BLOCKS[b.type];
  if (!fields) return null;
  const out = {
    id: id(b.id),
    type: b.type,
    title: text(b.title, 120),
    intro: text(b.intro, 600),
    visible: bool(b.visible, true),
    onHome: bool(b.onHome),
  };
  for (const [key, clean] of Object.entries(fields)) out[key] = clean(b[key]);
  return out;
};

/** A website link to the event's own address here would send visitors round in circles. */
const leadsBack = ({ website, slug }) => {
  const { hostname, pathname } = new URL(website);
  const here = ['localhost', '127.0.0.1', new URL(config.siteUrl).hostname].includes(hostname.replace(/^www\./, ''));
  return here && pathname.replace(/\/+$/, '').toLowerCase() === `/${slug}`;
};

const events = (value) => {
  const cleaned = list(value, 300, (e) => {
    if (!e) return null;
    named(e, 'name', 'Every event needs a name.');
    return {
      id: id(e.id),
      name: text(e.name, 100),
      slug: slugify(e.slug || e.name),
      tagline: text(e.tagline, 200),
      summary: text(e.summary, 2000),
      badges: list(e.badges, 8, (b) => text(b, 40)),
      published: bool(e.published),
      onHome: bool(e.onHome),
      homeCover: bool(e.homeCover, true),
      startAt: dateTime(e.startAt),
      endAt: dateTime(e.endAt),
      timer: { on: bool(e.timer?.on, true), endAt: dateTime(e.timer?.endAt), title: text(e.timer?.title, 60), home: oneOf(e.timer?.home, ['', 'events', 'top']) },
      dateText: text(e.dateText, 80),
      venue: text(e.venue, 160),
      registerUrl: link(e.registerUrl),
      registerLabel: text(e.registerLabel, 40),
      registerOpen: bool(e.registerOpen, true),
      finalUrl: link(e.finalUrl),
      finalLabel: text(e.finalLabel, 40),
      finalNote: text(e.finalNote, 160),
      finalOpen: bool(e.finalOpen, true),
      ownSite: bool(e.ownSite),
      website: /^https?:/.test(link(e.website)) ? link(e.website) : '',
      showClub: bool(e.showClub, true),
      banner: image(e.banner),
      logo: image(e.logo),
      theme: {
        accent: color(e.theme?.accent, '#00f0ff'),
        second: color(e.theme?.second, '#facc15'),
        effect: oneOf(e.theme?.effect, ['circuit', 'none']),
        layout: oneOf(e.theme?.layout, ['center', 'split', 'banner']),
      },
      blocks: list(e.blocks, 60, block),
    };
  });
  const seen = new Map();
  for (const e of cleaned) {
    if (!e.slug) throw new InvalidContent(`"${e.name}" needs a page address.`);
    if (RESERVED.has(e.slug)) throw new InvalidContent(`The address /${e.slug} is used by the site itself. Pick another for "${e.name}".`);
    if (seen.has(e.slug)) throw new InvalidContent(`"${e.name}" and "${seen.get(e.slug)}" both use the address /${e.slug}.`);
    if (e.ownSite && !e.website) throw new InvalidContent(`"${e.name}" is set to use its own website. Add the link to it, or switch back to the built-in page.`);
    if (e.website && leadsBack(e)) throw new InvalidContent(`The website link of "${e.name}" leads back to its own page here. Use the address of the separate website.`);
    if (e.startAt && e.endAt && e.endAt < e.startAt) throw new InvalidContent(`"${e.name}" ends before it starts.`);
    seen.set(e.slug, e.name);
  }
  return cleaned;
};

/* ---------- Sponsors ---------- */

const sponsors = (value) => ({
  intro: text(value?.intro, 800),
  contactLabel: text(value?.contactLabel, 40),
  contacts: list(value?.contacts, 8, (c) => c && text(c.name) && { id: id(c.id), name: text(c.name, 80), role: text(c.role, 80), phone: phone(c.phone) }),
  email: email(value?.email),
  tiers: list(value?.tiers, 20, (t) => t && text(t.name) && {
    id: id(t.id),
    name: text(t.name, 60),
    price: text(t.price, 60),
    description: text(t.description, 400),
    perks: list(t.perks, 40, (p) => text(p, 200)),
    highlight: bool(t.highlight),
    slots: text(t.slots, 40),
  }),
  list: list(value?.list, 200, (s) => s && text(s.name) && {
    id: id(s.id), name: text(s.name, 100), tierId: ref(s.tierId), url: link(s.url), about: text(s.about, 400), logo: image(s.logo),
  }),
  documents: list(value?.documents, 40, (d) => {
    const f = file(d?.file);
    return f && {
      id: id(d.id),
      title: text(d.title, 120) || f.name,
      description: text(d.description, 300),
      file: f,
      pages: Math.min(2000, Math.max(0, Math.round(Number(d.pages)) || 0)),
      published: bool(d.published, true),
      onHome: bool(d.onHome),
    };
  }),
});

/* ---------- Blog ---------- */

const POST_BLOCKS = {
  text: { body: (v) => text(v, 20000) },
  image: { image, caption: (v) => text(v, 300) },
  photos: { items: (v) => list(v, 60, photo) },
  video: { url: link, video, caption: (v) => text(v, 300) },
  link: { label: (v) => text(v, 80), url: link, note: (v) => text(v, 200) },
  file: { label: (v) => text(v, 120), file },
  quote: { body: (v) => text(v, 1000), by: (v) => text(v, 120) },
  // Code keeps its indentation, so it is only cut to size and never trimmed.
  code: { body: (v) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').slice(0, 20000) : ''), language: (v) => text(v, 30) },
};

const postBlock = (b) => {
  const fields = b && Object.hasOwn(POST_BLOCKS, b.type) && POST_BLOCKS[b.type];
  if (!fields) return null;
  const out = { id: id(b.id), type: b.type };
  for (const [key, clean] of Object.entries(fields)) out[key] = clean(b[key]);
  return out;
};

const posts = (value) => {
  const cleaned = list(value, 500, (p) => p && named(p, 'title', 'Every post needs a title.') && {
    id: id(p.id),
    title: text(p.title, 140),
    slug: slugify(p.slug || p.title),
    summary: text(p.summary, 300),
    cover: image(p.cover),
    author: text(p.author, 80),
    date: dateTime(p.date),
    tags: [...new Set(list(p.tags, 30, (t) => text(t, 30)))].slice(0, 6),
    published: bool(p.published),
    onHome: bool(p.onHome),
    blocks: list(p.blocks, 80, postBlock),
  });
  const seen = new Map();
  for (const p of cleaned) {
    if (!p.slug) throw new InvalidContent(`"${p.title}" needs a page address.`);
    if (seen.has(p.slug)) throw new InvalidContent(`"${p.title}" and "${seen.get(p.slug)}" both use the address /blog/${p.slug}.`);
    seen.set(p.slug, p.title);
  }
  // Newest first, always. Posts without a date stay where the admin put them, on top.
  return cleaned.sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999'));
};

const plain = (body) => body.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^\s*(#{1,3}|[-*]|\d+\.)\s+/gm, '').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();

/** What a list of posts needs: no body, but a summary, a picture and a reading time. */
export function postCard({ blocks, ...post }) {
  const words = blocks.map((b) => (b.type === 'text' || b.type === 'quote' ? plain(b.body) : '')).filter(Boolean);
  const first = blocks.find((b) => b.type === 'text')?.body ?? '';
  const start = plain(first.replace(/^#{1,3}\s.*$/gm, '').trim().split(/\n\s*\n/)[0]);
  return {
    ...post,
    summary: post.summary || (start.length > 200 ? `${start.slice(0, 197).replace(/\s+\S*$/, '')}...` : start),
    ownCover: Boolean(post.cover),
    cover: post.cover || blocks.find((b) => b.type === 'image' && b.image)?.image || blocks.find((b) => b.type === 'photos' && b.items.length)?.items[0].image || null,
    minutes: Math.max(1, Math.round(words.join(' ').split(' ').length / 200)),
  };
}

export const fullPost = (post) => ({ ...postCard(post), blocks: post.blocks });

/* ---------- Site text ---------- */

/** Google shows its code inside a whole tag. Both the tag and the bare code are fine. */
const googleCode = (value) => {
  const code = text(value, 300);
  return /content=["']([\w-]{10,100})["']/.exec(code)?.[1] ?? (/^[\w-]{10,100}$/.test(code) ? code : '');
};

const settings = (value) => ({
  subtitle: text(value?.subtitle, 120),
  prompts: list(value?.prompts, 12, (p) => text(p, 80)),
  about: text(value?.about, 2000),
  eventNote: { title: text(value?.eventNote?.title, 80), text: text(value?.eventNote?.text, 1200) },
  interactive: bool(value?.interactive, true),
  socials: list(value?.socials, 8, (s) => s && link(s.url) && { id: id(s.id), kind: oneOf(s.kind, ['instagram', 'linkedin', 'twitter', 'github', 'youtube', 'discord', 'whatsapp', 'website', 'email']), url: link(s.url) }),
  search: { title: text(value?.search?.title, 70), description: text(value?.search?.description, 170), google: googleCode(value?.search?.google) },
});

const faqs = (value) => list(value, 60, (f) => {
  // A row that was added and left blank is simply not kept.
  if (!f || (!text(f.question) && !text(f.answer))) return null;
  named(f, 'question', 'One of the answers has no question. Type the question, or remove the row.');
  named(f, 'answer', `"${text(f.question, 80)}" has no answer yet. Type one, or remove the question.`);
  return { id: id(f.id), question: text(f.question, 300), answer: text(f.answer, 4000) };
});

/** Where the events stand on the home page, and the order of their parts (src/lib/home.js). */
const home = (value) => ({
  eventsAfter: oneOf(value?.eventsAfter, ['gallery', 'about', 'blog', 'team', 'sponsors', 'faqs']),
  order: [...new Set(list(value?.order, 600, (key) => text(key, 130)))],
});

export const SECTIONS = { settings, home, people, structure, teams, gallery, events, posts, sponsors, faqs };

/* ---------- What visitors may see ---------- */

export function publicView(content) {
  const shown = visibleTo(content);
  // Bodies load with the post itself, so a long blog never slows down the other pages.
  return { ...shown, posts: shown.posts.map(postCard) };
}

const isFile = (node) => Boolean(node) && typeof node.id === 'string' && typeof node.ext === 'string';

/** In a preview, documents come from the admin's own address, since those of a draft are not public. */
export const withPrivateFiles = (content) => JSON.parse(JSON.stringify(content), (key, node) => (isFile(node) ? { ...node, own: true } : node));

/** Leaves out documents that did not come with the live site, such as one that was added a minute ago on the club's computer. */
export function withoutFiles(content, have) {
  const kept = JSON.parse(JSON.stringify(content), (key, node) => (isFile(node) && !have.has(node.id) ? null : node));
  return { ...kept, sponsors: { ...kept.sponsors, documents: kept.sponsors.documents.filter((d) => d.file) } };
}

/** Every image, video and document the site still uses, found by walking the whole content tree. */
export function collectUsed(content) {
  const media = new Set();
  const files = new Set();
  (function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (typeof node.publicId === 'string' && node.publicId) media.add(node.publicId);
    if (isFile(node)) files.add(node.id);
    Object.values(node).forEach(walk);
  })(content);
  return { media, files };
}
