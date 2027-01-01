import { sortEvents, timerOf } from './events.js';

/** The sections of the home page below "About us", from top to bottom. The events can stand after any of them. */
const SECTIONS = ['gallery', 'blog', 'team', 'sponsors', 'faqs', 'contact'];

export function homeSections(home) {
  const at = SECTIONS.indexOf(home?.eventsAfter ?? 'gallery') + 1;
  return [...SECTIONS.slice(0, at), 'events', ...SECTIONS.slice(at)];
}

/** Puts parts in the order the admin saved. One that was added since then stays next to the part it follows. */
function inOrder(parts, order = []) {
  const place = new Map(order.map((key, i) => [key, i]));
  const sorted = parts.filter((p) => place.has(p.key)).sort((a, b) => place.get(a.key) - place.get(b.key));
  parts.forEach((part, i) => {
    if (!place.has(part.key)) sorted.splice(i ? sorted.indexOf(parts[i - 1]) + 1 : 0, 0, part);
  });
  return sorted;
}

/**
 * The order to save after the admin moved things: `keys` from top to bottom. Parts that are switched off
 * for now keep their place, so they come back where they were. Parts that no longer exist are dropped.
 */
export function keepOrder(before = [], keys, events) {
  const real = new Set(events.flatMap((e) => ['timer', 'cover', ...e.blocks.map((b) => b.id)].map((part) => `${e.id}/${part}`)));
  const all = [...new Set([...before, ...keys])].filter((key) => real.has(key));
  return inOrder(all.map((key) => ({ key })), keys).map((p) => p.key);
}

/**
 * What the home page shows of the events: `top`, a timer on the first screen, and `parts`, everything
 * in the events section in the right order. A part is a timer, a cover card or a section of an event.
 * Visitors only get timers that still run. The admin panel asks for `all`.
 */
export function homeEvents(events, home, { all = false } = {}) {
  const { current, past } = sortEvents(events);
  const shown = [...current, ...past].filter((e) => e.onHome);
  const timers = shown.map((event) => ({ event, ...timerOf(event) })).filter((t) => t.on && t.home && (all || t.running));
  // There is room for one timer on the first screen: the one that ends first.
  const top = timers.filter((t) => t.home === 'top').sort((a, b) => (a.running ? a.end : Infinity) - (b.running ? b.end : Infinity))[0]?.event ?? null;
  const timed = new Set(timers.map((t) => t.event));
  const part = (kind, event, block) => ({ key: `${event.id}/${block?.id ?? kind}`, kind, event, block });
  const parts = [
    ...shown.flatMap((e) => [timed.has(e) && e !== top && part('timer', e), e.homeCover !== false && part('cover', e)]),
    ...shown.flatMap((e) => e.blocks.filter((b) => b.onHome && b.visible).map((b) => part('block', e, b))),
  ].filter(Boolean);
  return { top, parts: inOrder(parts, home?.order) };
}
