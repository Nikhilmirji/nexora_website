import { timerOf } from './events.js';

// The admin panel fills these in by itself, so a row with nothing else in it is still blank.
const PREFILLED = new Set(['id', 'day', 'date', 'time', 'icon', 'tone', 'winners', 'rank']);

const isFilled = {
  faqs: (row) => Boolean(row.question?.trim() && row.answer?.trim()),
  files: (row) => Boolean(row.file || row.url),
};
const anyText = (row) => Object.entries(row).some(([key, value]) => !PREFILLED.has(key) && (typeof value === 'string' ? value.trim() : value));

/** The rows of a section that say something. A row that was added and left blank is not shown to visitors. */
export const filledRows = ({ type, items = [] }) => items.filter(isFilled[type] ?? anyText);

/** Whether a section of an event has anything to show. If not it is left out, so visitors never see a bare heading. */
export function hasContent(block, event, gallery = []) {
  if (block.type === 'text') return Boolean(block.body || block.image);
  if (block.type === 'cta') return Boolean(block.body || block.url);
  if (block.type === 'countdown') return timerOf(event).running;
  if (block.type === 'photos' && gallery.some((album) => album.id === block.sectionId && album.photos.length)) return true;
  if (block.type === 'prizes' && (block.total || block.terms)) return true;
  return filledRows(block).length > 0;
}

const parts = (pathname) => {
  try {
    return decodeURIComponent(pathname).split('/').filter(Boolean);
  } catch {
    return [];
  }
};

/**
 * What visitors may see. The server uses this for the website and for Google, and the preview uses it
 * too, so the preview never shows something that visitors do not get. The one exception is the draft
 * that an admin has opened at its own address, given as `opened`.
 */
export function visibleTo(content, opened = '/') {
  const [first, second] = parts(opened);
  const live = (list, isOpen) => list.filter((x) => x.published || isOpen(x));
  const gallery = live(content.gallery, (a) => first === 'gallery' && second === a.slug);
  const sections = (event) => event.blocks
    .filter((b) => b.visible && hasContent(b, event, gallery))
    .map((b) => (b.items ? { ...b, items: filledRows(b) } : b));
  return {
    ...content,
    gallery,
    teams: live(content.teams, (t) => first === 'team' && second === t.label),
    posts: live(content.posts, (p) => first === 'blog' && second === p.slug),
    events: live(content.events, (e) => first === e.slug).map((e) => ({ ...e, blocks: sections(e) })),
    sponsors: { ...content.sponsors, documents: live(content.sponsors.documents, () => false) },
  };
}
