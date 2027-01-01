import { dateLabel, ownSiteOf } from './events.js';

/**
 * What a page is called in search results and shared links. The server uses this for the page it
 * sends, and the browser for the pages a visitor moves on to, so both always agree.
 */
export const HOME = {
  title: 'Nexora - Vibe Coding Club of NMIT, Bangalore | Hackathons',
  description: 'Nexora is the Vibe Coding Club of NMIT (Nitte Meenakshi Institute of Technology), Bengaluru. Join our hackathons and workshops, meet the team, build with us.',
};

/** Shortens a text at the end of a word, to what search engines show. */
export function clip(value, max = 158) {
  const line = String(value ?? '').replace(/\s+/g, ' ').trim();
  return line.length <= max ? line : `${line.slice(0, max - 3).replace(/[\s,.;:-]+\S*$/, '')}...`;
}

/** The first ending that still fits in the line of a search result. */
const named = (name, ...endings) => {
  const fits = endings.find((ending) => name.length + ending.length <= 62);
  return fits ? name + fits : name;
};

const plainPath = (pathname) => {
  try {
    return `/${decodeURIComponent(pathname).replace(/^[/\\]+|[/\\]+$/g, '')}`;
  } catch {
    return '/';
  }
};
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/** `path` is the one right address of the page. `canonical` differs only when two pages show the same. */
export function pageSeo(content, pathname) {
  const path = plainPath(pathname);
  const [first = '', second, ...rest] = path.slice(1).split('/');
  const page = (found) => ({ status: 200, index: true, path, canonical: found.path, trail: [], ...found, description: clip(found.description) });
  const missing = { status: 404, index: false, path, canonical: null, kind: 'missing', trail: [], title: 'Page not found | Nexora', description: HOME.description };

  if (/^nexora[ +_-]?admin$/i.test(first)) return { ...missing, status: 200, kind: 'admin', title: 'Nexora admin' };
  if (!first) {
    const { title, description } = content.settings.search ?? {};
    return page({ kind: 'home', path: '/', title: title || HOME.title, description: description || HOME.description });
  }
  if (rest.length) return missing;

  const club = 'Nexora, the Vibe Coding Club of NMIT Bengaluru';
  const lists = {
    events: { name: 'Events', title: 'Hackathons and Tech Events at NMIT Bangalore | Nexora', description: `Hackathons, workshops and tech events by ${club}: dates, schedules, prizes, results, photos and sign-up links.` },
    gallery: { name: 'Gallery', index: content.gallery.length > 0, title: 'Photos from NMIT Hackathons and Workshops | Nexora', description: `Photo albums from hackathons, workshops and orientation days by ${club}. See what we build together.` },
    team: { name: 'Team', title: 'Meet the Team Behind Nexora, Vibe Coding Club of NMIT', description: 'Meet the students and faculty behind Nexora at Nitte Meenakshi Institute of Technology, Bengaluru: club leads, domain teams, mentors and faculty advisors.' },
    sponsors: { name: 'Sponsors', title: 'Sponsor a Student Hackathon in Bangalore | Nexora, NMIT', description: `Reach student developers in Bengaluru: sponsor Nexora, the Vibe Coding Club of NMIT, and its hackathons. ${content.sponsors.documents.length ? 'View or download the brochure and get in touch.' : 'See the options and get in touch with the team.'}` },
    blog: { name: 'Blog', title: 'Vibe Coding Blog by Students of NMIT Bangalore | Nexora', description: `News, guides and stories on vibe coding, hackathons and student projects by ${club}.`, index: content.posts.length > 0 },
  };
  const kind = Object.keys(lists).find((name) => same(name, first));
  const list = kind && { kind, path: `/${kind}`, ...lists[kind] };
  if (list && !second) return page({ ...list, trail: [[list.name, list.path]] });

  if (kind === 'gallery') {
    const album = content.gallery.find((s) => same(s.slug, second));
    if (!album) return missing;
    return page({
      kind: 'album', item: album, path: `/gallery/${album.slug}`,
      title: named(album.title, ' | Photos from Nexora, NMIT Bangalore', ' | Nexora Gallery'),
      description: [album.description, `${album.photos.length} photos by ${club}.`].filter(Boolean).join(' '),
      trail: [[list.name, list.path], [album.title, `/gallery/${album.slug}`]],
    });
  }
  if (kind === 'blog') {
    const post = content.posts.find((p) => same(p.slug, second));
    if (!post) return missing;
    return page({
      kind: 'post', item: post, path: `/blog/${post.slug}`, type: 'article',
      title: named(post.title, ' | Nexora Blog, NMIT Bangalore', ' | Nexora Blog', ' | Nexora'),
      description: post.summary || lists.blog.description,
      trail: [[list.name, list.path], [post.title, `/blog/${post.slug}`]],
    });
  }
  if (kind === 'team') {
    const team = content.teams.find((t) => same(t.label, second));
    if (!team) return page({ ...list, trail: [[list.name, list.path]] });
    const at = `/team/${team.label}`;
    return page({
      kind: 'team', item: team, path: at, canonical: team === content.teams[0] ? '/team' : at,
      title: named(`Core Team ${team.label}`, ' | Nexora, Vibe Coding Club of NMIT', ' | Nexora'),
      description: `The ${team.label} core team of ${club}: club leads, domain leads and members, with their roles and links.`,
      trail: [[list.name, list.path], [team.label, at]],
    });
  }
  const event = !second && content.events.find((e) => same(e.slug, first));
  if (!event) return missing;
  return page({
    kind: 'event', item: event, path: `/${event.slug}`,
    // With a website of its own, that is the one to find in search results.
    index: !ownSiteOf(event),
    title: named(event.name, ' | Hackathon by Nexora, NMIT Bangalore', ' | Nexora, NMIT Bangalore', ' | Nexora').replace('Hackathon by', event.badges.some((b) => /hackathon/i.test(b)) ? 'Hackathon by' : 'Event by'),
    description: `${[dateLabel(event), event.venue].filter(Boolean).join(', ')}. ${event.summary || event.tagline || `An event by ${club}.`}`,
    trail: [['Events', '/events'], [event.name, `/${event.slug}`]],
  });
}
