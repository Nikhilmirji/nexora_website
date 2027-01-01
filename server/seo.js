import { config } from './config.js';
import { dateLabel, sortEvents, statusOf, toDate } from '../src/lib/events.js';
import { pageSeo } from '../src/lib/seo.js';
import { CLUB_PICTURE, eventPicture } from '../src/lib/share.js';
import { memberTitle } from '../src/lib/team.js';
import { versionOf } from './share.js';

/** Everything search engines, shared links and AI assistants read: head tags, page text, sitemap. */

const COLLEGE = {
  '@type': 'CollegeOrUniversity',
  '@id': 'https://nmit.ac.in/#college',
  name: 'Nitte Meenakshi Institute of Technology',
  alternateName: 'NMIT',
  url: 'https://nmit.ac.in',
  address: { '@type': 'PostalAddress', streetAddress: 'Govindapura, Yelahanka', addressLocality: 'Bengaluru', addressRegion: 'Karnataka', postalCode: '560064', addressCountry: 'IN' },
};

const escape = (value) => String(value ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const absolute = (path) => (/^https?:/i.test(path) ? path : config.siteUrl + encodeURI(path));
const photo = (image, width = 1200) => absolute(image.url.replace('/upload/', `/upload/c_limit,w_${width},f_jpg,q_auto/`));
/** Shared links show the banner of an event, and the club everywhere else. */
const pictureOf = (event) => {
  const picture = event ? eventPicture(event) : CLUB_PICTURE;
  return { ...picture, url: absolute(picture.url) + (event && !event.banner ? `?v=${versionOf(event)}` : '') };
};
const day = (value) => toDate(value)?.toISOString();
/** Leaves out what is not filled in. Half-empty facts are worse for search than none. */
const facts = (object) => Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));

/* ---------- Facts about the page, in the form Google asks for (schema.org) ---------- */

const CLUB = () => `${config.siteUrl}/#club`;

function club({ settings, sponsors }) {
  return facts({
    '@type': 'Organization',
    '@id': CLUB(),
    name: 'Nexora',
    alternateName: ['Nexora NMIT', 'Nexora Vibe Coding Club'],
    description: settings.about.replace(/\s+/g, ' ').trim(),
    url: `${config.siteUrl}/`,
    logo: { '@type': 'ImageObject', url: absolute('/assets/logo.png'), width: 500, height: 500 },
    image: absolute(CLUB_PICTURE.url),
    email: sponsors.email,
    sameAs: settings.socials.filter((s) => /^https?:/.test(s.url)).map((s) => s.url),
    parentOrganization: COLLEGE,
  });
}

function eventFacts(event) {
  const start = day(event.startAt);
  // Google does not accept an event without a date.
  if (!start) return null;
  const open = statusOf(event) !== 'past' && event.registerOpen !== false && event.registerUrl;
  const atCollege = !event.venue || /nmit|nitte|yelahanka/i.test(event.venue);
  return facts({
    '@type': 'Event',
    '@id': `${absolute(`/${event.slug}`)}#event`,
    name: event.name,
    description: event.summary || event.tagline,
    startDate: start,
    endDate: day(event.endAt),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: event.venue || COLLEGE.name, address: atCollege ? COLLEGE.address : event.venue },
    image: [event.banner ? photo(event.banner) : pictureOf(event).url],
    url: absolute(`/${event.slug}`),
    organizer: { '@id': CLUB() },
    offers: open ? { '@type': 'Offer', url: event.registerUrl, availability: 'https://schema.org/InStock' } : undefined,
  });
}

const questions = (id, items) => items.length > 0 && {
  '@type': 'FAQPage',
  '@id': id,
  mainEntity: items.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
};

function graph(content, seo) {
  const url = absolute(seo.canonical);
  const things = [club(content), { '@type': 'WebSite', '@id': `${config.siteUrl}/#website`, url: `${config.siteUrl}/`, name: 'Nexora', alternateName: 'Nexora NMIT', inLanguage: 'en-IN', publisher: { '@id': CLUB() } }];
  const type = { events: 'CollectionPage', gallery: 'CollectionPage', blog: 'CollectionPage', album: 'ImageGallery', team: 'AboutPage' }[seo.kind] ?? 'WebPage';
  things.push(facts({
    '@type': type, '@id': `${url}#page`, url, name: seo.title, description: seo.description, inLanguage: 'en-IN',
    isPartOf: { '@id': `${config.siteUrl}/#website` }, about: { '@id': CLUB() },
    image: seo.kind === 'album' ? seo.item.photos.slice(0, 20).map((p) => photo(p.image)) : undefined,
  }));
  if (seo.trail.length) {
    things.push({
      '@type': 'BreadcrumbList',
      itemListElement: [['Home', '/'], ...seo.trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(path) })),
    });
  }
  if (seo.kind === 'home') things.push(questions(`${url}#faqs`, content.faqs));
  if (seo.kind === 'events') things.push(...content.events.map(eventFacts));
  if (seo.kind === 'event') {
    things.push(eventFacts(seo.item), questions(`${url}#faqs`, seo.item.blocks.filter((b) => b.type === 'faqs').flatMap((b) => b.items).filter((f) => f.question && f.answer)));
  }
  if (seo.kind === 'post') {
    const post = seo.item;
    things.push(facts({
      '@type': 'BlogPosting', '@id': `${url}#post`, headline: post.title.slice(0, 110), description: post.summary, datePublished: day(post.date),
      image: post.cover ? [photo(post.cover)] : [absolute(CLUB_PICTURE.url)], keywords: post.tags.join(', '),
      author: post.author ? { '@type': 'Person', name: post.author } : { '@id': CLUB() },
      publisher: { '@id': CLUB() }, mainEntityOfPage: { '@id': `${url}#page` },
    }));
  }
  return { '@context': 'https://schema.org', '@graph': things.filter(Boolean) };
}

/* ---------- Head tags ---------- */

function head(content, seo) {
  const share = pictureOf(seo.kind === 'event' ? seo.item : null);
  const code = content.settings.search?.google;
  const handle = content.settings.socials.find((s) => s.kind === 'twitter')?.url.match(/(?:x|twitter)\.com\/(\w+)/i)?.[1];
  const property = (name, value) => value && `<meta property="${name}" content="${escape(value)}">`;
  const meta = (name, value) => value && `<meta name="${name}" content="${escape(value)}">`;
  return [
    `<title>${escape(seo.title)}</title>`,
    meta('description', seo.description),
    meta('robots', seo.index ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex'),
    code && meta('google-site-verification', code),
    ...(seo.canonical ? [
      `<link rel="canonical" href="${escape(absolute(seo.canonical))}">`,
      property('og:site_name', 'Nexora NMIT'),
      property('og:locale', 'en_IN'),
      property('og:type', seo.type ?? 'website'),
      property('og:url', absolute(seo.canonical)),
      property('og:title', seo.title),
      property('og:description', seo.description),
      property('og:image', share.url),
      property('og:image:type', share.type),
      property('og:image:width', share.width),
      property('og:image:height', share.height),
      property('og:image:alt', seo.kind === 'event' ? seo.item.name : 'Nexora NMIT'),
      meta('twitter:card', 'summary_large_image'),
      handle && meta('twitter:site', `@${handle}`),
      `<script type="application/ld+json">${json(graph(content, seo))}</script>`,
    ] : []),
  ].filter(Boolean).join('\n    ');
}

/* ---------- The page as plain text, for readers that do not run scripts ---------- */

const p = (value) => (value ? `<p>${escape(value).replace(/\n+/g, '<br>')}</p>` : '');
const h = (level, value) => (value ? `<h${level}>${escape(value)}</h${level}>` : '');
const a = (path, label) => `<a href="${escape(encodeURI(path))}">${escape(label)}</a>`;
const ul = (items) => (items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '');
const line = (...parts) => parts.filter(Boolean).join(', ');

const eventLine = (e) => `${a(`/${e.slug}`, e.name)} ${escape(line(dateLabel(e), e.venue))}${p(e.summary || e.tagline)}`;
const people = (list) => ul(list.map((x) => escape(line(x.name, x.role))));

function teamText({ structure }, team) {
  const find = (items, id) => items.find((x) => x.id === id);
  return people(team.members.map((m) => ({ name: m.name, role: memberTitle(m, find(structure.positions, m.positionId), find(structure.domains, m.domainId)) })));
}

// Only what is written for visitors. Phone numbers, links and files stay in the page itself.
const WORDS = ['day', 'time', 'place', 'rank', 'value', 'label', 'title', 'name', 'role', 'question', 'prize', 'amount', 'team', 'members', 'note', 'track', 'details', 'description', 'answer', 'caption'];
const blockText = (b) => h(2, b.title) + p(b.intro) + p(b.body) + p(b.note)
  + ul((b.items ?? []).map((i) => escape(line(...WORDS.map((key) => (typeof i[key] === 'string' ? i[key] : ''))))).filter(Boolean));

const TEXTS = {
  home: (c) => h(1, `Nexora, ${c.settings.subtitle}`) + p(c.settings.about)
    + (c.events.some((e) => e.onHome) ? h(2, 'Events') + ul(c.events.filter((e) => e.onHome).map(eventLine)) : '')
    + (c.posts.some((x) => x.onHome) ? h(2, 'From the blog') + ul(c.posts.filter((x) => x.onHome).slice(0, 12).map((x) => a(`/blog/${x.slug}`, x.title) + p(x.summary))) : '')
    + h(2, 'Team') + people([...c.people.founding, ...c.people.advisors]) + (c.teams[0] ? h(3, `Core team ${c.teams[0].label}`) + teamText(c, c.teams[0]) : '')
    + h(2, 'Sponsors') + p(c.sponsors.intro) + `<p>${a('/sponsors', 'Sponsor Nexora')}</p>`
    + (c.faqs.length ? h(2, 'Frequently asked questions') + c.faqs.map((f) => h(3, f.question) + p(f.answer)).join('') : '')
    + h(2, 'Contact') + p(`${COLLEGE.name}, ${COLLEGE.address.streetAddress}, Bengaluru, Karnataka 560064`) + p(c.sponsors.email),
  events: (c) => { const { current, past } = sortEvents(c.events); return h(1, 'Hackathons and events by Nexora, NMIT') + p('Every event has its own site with the schedule, prizes, results and photos.') + (current.length ? h(2, 'Next events') + ul(current.map(eventLine)) : '') + (past.length ? h(2, 'Past events') + ul(past.map(eventLine)) : ''); },
  event: (c, e) => h(1, e.name) + p(e.tagline) + p(line(dateLabel(e), e.venue)) + p(e.summary) + e.blocks.map(blockText).join('') + h(2, 'About Nexora') + p(c.settings.eventNote?.text || c.settings.about),
  gallery: (c) => h(1, 'Photos from Nexora hackathons and workshops') + p('Orientation days, workshops, hackathons and everything in between.') + ul(c.gallery.map((s) => a(`/gallery/${s.slug}`, s.title) + p(s.description))),
  album: (c, s) => h(1, s.title) + p(s.description) + p(`${s.photos.length} photos by Nexora, the Vibe Coding Club of NMIT, Bengaluru.`) + ul(s.photos.map((x) => escape(x.caption)).filter(Boolean)),
  team: (c, team = c.teams[0]) => h(1, 'The people behind Nexora') + h(2, 'Founding member') + people(c.people.founding) + h(2, 'Faculty advisors') + people(c.people.advisors)
    + (team ? h(2, `Core team ${team.label}`) + teamText(c, team) : '') + ul(c.teams.slice(1).map((t) => a(`/team/${t.label}`, `Core team ${t.label}`))),
  sponsors: (c) => h(1, 'Sponsor Nexora') + p(c.sponsors.intro) + ul(c.sponsors.list.map((s) => escape(s.name)))
    + c.sponsors.tiers.map((t) => h(2, t.name) + p(line(t.price, t.slots)) + p(t.description) + ul(t.perks.map(escape))).join('')
    + c.sponsors.documents.map((d) => h(2, d.title) + p(d.description)).join('') + p(c.sponsors.email),
  blog: (c) => h(1, 'Nexora blog') + ul(c.posts.map((x) => a(`/blog/${x.slug}`, x.title) + p(x.summary))),
  post: (c, x) => h(1, x.title) + p(line(x.author, x.date?.slice(0, 10))) + (x.blocks ? x.blocks.map(blockText).join('') : p(x.summary)),
  missing: () => h(1, 'There is no page here') + p('The link may be old, or the page is not published yet.'),
};

/**
 * Sits in the page until the site itself starts, a moment later. It begins below the first screen,
 * so nobody sees it flash by. With scripts turned off it is the page.
 */
function text(content, seo) {
  if (!TEXTS[seo.kind]) return '';
  const pages = [['/', 'Nexora home'], ['/events', 'Events'], ['/team', 'Team'], content.gallery.length > 0 && ['/gallery', 'Gallery'], ['/sponsors', 'Sponsors'], content.posts.length > 0 && ['/blog', 'Blog']].filter(Boolean);
  return `<div class="plain-page"><nav>${pages.map(([path, label]) => a(path, label)).join(' ')}</nav>${TEXTS[seo.kind](content, seo.item)}</div>`
    + '<noscript><style>.plain-page{height:auto;padding-top:3rem}</style></noscript>';
}

/** Fills the empty page from the build with everything about this address. */
export function fillPage(html, content, seo, { withText = true } = {}) {
  const filled = html
    .replace(/\s*<title>[\s\S]*?<\/title>/, '')
    .replace(/\s*<meta name="description"[^>]*>/, '')
    .replace(/(<meta charset[^>]*>)/i, (tag) => `${tag}\n    ${head(content, seo)}`);
  return withText ? filled.replace('<div id="root"></div>', () => `<div id="root">${text(content, seo)}</div>`) : filled;
}

/* ---------- For search engines only ---------- */

// The admin panel is left out on purpose: naming it here would tell everyone where it is.
export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${config.siteUrl}/sitemap.xml\n`;

export function sitemap(content) {
  const pages = [
    ['/', { changed: content.updatedAt }],
    ['/events'],
    ...content.events.map((e) => [`/${e.slug}`, { images: [e.banner, e.logo] }]),
    ['/team'],
    ...content.teams.slice(1).map((t) => [`/team/${t.label}`]),
    ...(content.gallery.length ? [['/gallery']] : []),
    ...content.gallery.filter((s) => s.photos.length).map((s) => [`/gallery/${s.slug}`, { images: s.photos.slice(0, 200).map((x) => x.image) }]),
    ['/sponsors'],
    ...(content.posts.length ? [['/blog']] : []),
    ...content.posts.map((x) => [`/blog/${x.slug}`, { changed: x.date && day(x.date), images: [x.cover] }]),
  ];
  const urls = pages.filter(([path]) => pageSeo(content, path).index).map(([path, { changed, images = [] } = {}]) => [
    '  <url>',
    `    <loc>${escape(absolute(path))}</loc>`,
    changed && `    <lastmod>${changed}</lastmod>`,
    ...images.filter(Boolean).map((image) => `    <image:image><image:loc>${escape(photo(image))}</image:loc></image:image>`),
    '  </url>',
  ].filter(Boolean).join('\n'));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
}
