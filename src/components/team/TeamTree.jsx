import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { touchOnly } from '@/lib/touch';
import { GraduationCap } from 'lucide-react';
import { iconFor } from '@/lib/icons';
import { MAIN } from '@/lib/team';
import MemberCard from './MemberCard';

const CARD = 190;
const CARD_MIN = 160;
const GAP = 14;

/** Position inside the tree, ignoring the entrance animations (those only move things visually). */
function boxOf(node, root) {
  let x = 0;
  let y = 0;
  for (let el = node; el && el !== root; el = el.offsetParent) {
    x += el.offsetLeft;
    y += el.offsetTop;
  }
  const w = node.offsetWidth;
  const h = node.offsetHeight;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, bottom: y + h };
}

/** A path through the points, with rounded corners like a circuit trace. */
function trace(points, radius = 12) {
  const clean = points.filter((p, i) => !i || Math.abs(p[0] - points[i - 1][0]) + Math.abs(p[1] - points[i - 1][1]) > 0.5);
  let d = `M${clean[0][0]} ${clean[0][1]}`;
  for (let i = 1; i < clean.length - 1; i++) {
    const [px, py] = clean[i - 1];
    const [x, y] = clean[i];
    const [nx, ny] = clean[i + 1];
    const a = Math.hypot(x - px, y - py);
    const b = Math.hypot(nx - x, ny - y);
    const r = Math.min(radius, a / 2, b / 2);
    d += ` L${x - ((x - px) / a) * r} ${y - ((y - py) / a) * r} Q${x} ${y} ${x + ((nx - x) / b) * r} ${y + ((ny - y) / b) * r}`;
  }
  const end = clean.at(-1);
  return `${d} L${end[0]} ${end[1]}`;
}

/** Rows can wrap. Things that share a top edge form one line. */
function wrapped(items, top = (item) => item.y) {
  const found = [];
  for (const item of items) {
    if (found.length && Math.abs(top(found.at(-1)[0]) - top(item)) < 4) found.at(-1).push(item);
    else found.push([item]);
  }
  return found;
}

/**
 * How many domains stand side by side, and how wide every card is. When they do not all fit, an
 * even number does: the trunk of the tree then runs down the gap in the middle.
 */
function plan(width, count) {
  const fit = Math.floor((width + GAP) / (CARD_MIN + GAP));
  const perLine = count <= Math.max(2, fit) ? Math.max(2, count) : Math.max(2, fit - (fit % 2));
  return { perLine, card: Math.min(CARD, Math.floor((width - (perLine - 1) * GAP) / perLine)) };
}

/** Mentors stand in rows of about the same length: eight of them make four and four, never six and two. */
function mentorsPerLine(width, card, count) {
  const fit = Math.max(2, Math.floor((width - (width < 600 ? 0 : 42) + GAP) / (card + GAP)));
  return Math.ceil(count / Math.ceil(count / fit));
}

/** Everyone's text gets the height of the tallest one, so all cards end up the same size. */
function level(root) {
  root.style.setProperty('--body', '0px');
  const tallest = Math.max(0, ...[...root.querySelectorAll('[data-body]')].map((n) => n.offsetHeight));
  root.style.setProperty('--body', `${tallest}px`);
}

function measure(root) {
  const nodes = (selector, from = root) => [...from.querySelectorAll(selector)].map((n) => boxOf(n, root));
  const center = root.offsetWidth / 2;
  // Browsers round positions. Without this a line that should be straight leans by a pixel.
  const onAxis = (n) => (Math.abs(n.cx - center) < 2 ? { ...n, cx: center } : n);
  const rows = [...root.querySelectorAll('[data-row]')].flatMap((row) => wrapped(nodes('[data-node]', row).map(onAxis)).map((people, i) => ({ people, first: i === 0 })));
  const band = root.querySelector('[data-band]');
  if (band) rows.push({ people: [onAxis(boxOf(band, root))], first: true });
  const lines = [];

  let trunk = 0;
  for (let i = 1; i < rows.length; i++) {
    const above = rows[i - 1].people;
    const { people, first } = rows[i];
    const mid = (Math.max(...above.map((n) => n.bottom)) + Math.min(...people.map((n) => n.y))) / 2;
    if (first) above.forEach((n) => lines.push({ id: 'top', d: trace([[n.cx, n.bottom], [n.cx, mid], [center, mid]]) }));
    // The rest of a wrapped row hangs off the same trunk, which runs between the cards.
    else lines.push({ id: 'top', d: trace([[center, trunk], [center, mid]]) });
    people.forEach((n) => lines.push({ id: 'top', d: trace([[center, mid], [n.cx, mid], [n.cx, n.y]]) }));
    trunk = mid;
  }

  const last = rows.at(-1)?.people;
  const branches = [...root.querySelectorAll('[data-branch]')].map((el) => {
    const { cx } = boxOf(el, root);
    return { id: el.dataset.branch, head: { ...boxOf(el.querySelector('[data-head]'), root), cx }, people: nodes('[data-node]', el).map((n) => ({ ...n, cx })) };
  });
  if (!branches.length) return { lines, height: root.offsetHeight };

  // From here on the trunk only leads to the domains.
  let above = last;
  let entry = null;
  trunk = null;
  for (const line of wrapped(branches, (b) => b.head.y)) {
    const top = Math.min(...line.map((b) => b.head.y));
    const mid = above ? (Math.max(...above.map((n) => n.bottom)) + top) / 2 : null;
    if (last && trunk === null) {
      last.forEach((n) => lines.push({ id: 'top', trunk: true, d: trace([[n.cx, n.bottom], [n.cx, mid], [center, mid]]) }));
      entry = mid;
    } else if (last) lines.push({ id: 'top', trunk: true, d: trace([[center, trunk], [center, mid]]) });
    for (const { id, head, people } of line) {
      const tail = people.at(-1);
      if (last) lines.push({ id, d: trace([[center, mid], [head.cx, mid], [head.cx, head.y]]) });
      let from = head;
      for (const person of people) {
        lines.push({ id, d: trace([[from.cx, from.bottom], [person.cx, person.y]]) });
        from = person;
      }
      if (last && tail) lines.push({ id, pulse: true, d: trace([[center, entry], [center, mid], [head.cx, mid], [head.cx, tail.y]]) });
    }
    trunk = mid;
    above = line.flatMap((b) => (b.people.length ? b.people : [b.head]));
  }
  return { lines, height: root.offsetHeight };
}

/** `focus` is the part chosen in the menu, a domain or MAIN. Everything else steps back. */
export default function TeamTree({ tree, focus }) {
  const rootRef = useRef(null);
  const linesRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [drawing, setDrawing] = useState({ lines: [], height: 0 });
  const [active, setActive] = useState(null);
  const seen = useInView(rootRef, { once: true, margin: '-80px' });
  const calm = useReducedMotion();
  const count = tree.domains.length;
  const mentorTitle = tree.mentors.every((m) => /mentor/i.test(m.label)) ? 'Club Mentors' : 'Club Mentors and support';
  const { perLine, card } = plan(width || CARD * 2, count);
  const mentorLine = mentorsPerLine(width || CARD * 2, card, tree.mentors.length || 1);

  const redraw = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    setWidth(root.offsetWidth);
    level(root);
    setDrawing(measure(root));
  }, []);

  useLayoutEffect(() => {
    redraw();
    const watch = new ResizeObserver(redraw);
    watch.observe(rootRef.current);
    // Fonts change text height, which moves the cards the lines point at.
    document.fonts?.ready.then(redraw);
    return () => watch.disconnect();
  }, [redraw, tree, card, perLine]);

  // The signals move in a picture as tall as the whole tree. On a touch screen they wait while the page moves.
  useEffect(() => {
    if (!touchOnly()) return;
    const picture = linesRef.current;
    let near = false;
    let timer = 0;
    const go = () => { if (near) picture.unpauseAnimations(); };
    const onScroll = () => {
      if (!picture.animationsPaused()) picture.pauseAnimations();
      clearTimeout(timer);
      timer = setTimeout(go, 200);
    };
    const watch = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; if (near) onScroll(); else picture.pauseAnimations(); });
    watch.observe(rootRef.current);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      watch.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const chosen = (line) => (focus === MAIN ? line.id === 'top' && !line.trunk : line.id === focus);
  const part = (id) => `transition-opacity duration-500 ${focus && focus !== id ? 'opacity-15' : ''}`;

  let step = 0;
  return (
    <div ref={rootRef} className="relative" style={{ visibility: width ? 'visible' : 'hidden' }}>
      <svg ref={linesRef} className="pointer-events-none absolute inset-0 overflow-visible" width="100%" height={drawing.height} aria-hidden="true">
        {/* A dark edge under every line keeps it apart from the circuit in the background. */}
        {drawing.lines.filter((l) => !l.pulse).map((line, i) => (
          <motion.path
            key={`edge-${perLine}-${i}`}
            d={line.d}
            fill="none"
            stroke="var(--color-bg-dark)"
            strokeWidth="11"
            strokeLinecap="round"
            initial={{ opacity: 0 }}
            animate={{ opacity: !seen ? 0 : focus && !chosen(line) ? 0.2 : 0.9 }}
            transition={{ duration: 0.6, delay: focus ? 0 : Math.min(1, i * 0.03) }}
          />
        ))}
        {drawing.lines.filter((l) => !l.pulse).map((line, i) => {
          const lit = focus ? chosen(line) : active && (line.id === active || line.id === 'top');
          const quiet = focus ? 0.12 : active ? 0.3 : 1;
          return (
            <motion.path
              key={`${perLine}-${i}`}
              d={line.d}
              fill="none"
              stroke={line.id === 'top' ? 'var(--color-yellow)' : 'var(--color-primary)'}
              strokeWidth={lit ? 4.5 : 3}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: seen ? 1 : 0, strokeOpacity: lit ? 1 : quiet }}
              transition={{ pathLength: { duration: 0.8, delay: Math.min(1, i * 0.03), ease: 'easeInOut' }, strokeOpacity: { duration: focus ? 0.5 : 0.25 } }}
            />
          );
        })}
        {!calm && seen && drawing.lines.filter((l) => l.pulse).map((line, i) => (!focus || line.id === focus) && (
          <g key={`${line.id}-${line.d}`} fill="var(--color-primary)" opacity="0">
            {/* Hidden until it sets off, or it would wait in the corner of the tree. */}
            <set attributeName="opacity" to="1" begin={`${1.2 + i * 0.55}s`} fill="freeze" />
            <circle r="10" opacity="0.25"><animateMotion dur="4.2s" begin={`${1.2 + i * 0.55}s`} repeatCount="indefinite" path={line.d} /></circle>
            <circle r="4.2" fill="#fff"><animateMotion dur="4.2s" begin={`${1.2 + i * 0.55}s`} repeatCount="indefinite" path={line.d} /></circle>
          </g>
        ))}
      </svg>

      {tree.rows.map((row, r) => (
        <div key={r} data-row className={`relative mb-12 flex flex-wrap justify-center gap-x-3.5 gap-y-10 last:mb-0 sm:gap-x-10 ${part(MAIN)}`}>
          {row.map((member) => (
            <div key={member.id} style={{ width: card }}>
              <MemberCard member={member} gold delay={0.08 * step++} />
            </div>
          ))}
        </div>
      ))}

      {tree.mentors.length > 0 && (
        <section data-band aria-label={mentorTitle} className={`relative mx-auto mb-12 w-fit rounded-3xl border border-yellow/30 bg-surface/95 px-5 pb-5 pt-3.5 last:mb-0 max-sm:-mx-3 max-sm:w-auto max-sm:px-[11px] ${part(MAIN)}`}>
          <h3 className="mb-3.5 flex items-center justify-center gap-2 text-sm font-bold text-white">
            <GraduationCap size={18} className="text-yellow" /> {mentorTitle}
          </h3>
          <div className="mx-auto flex flex-wrap justify-center gap-3.5" style={{ maxWidth: mentorLine * card + (mentorLine - 1) * GAP + 1 }}>
            {tree.mentors.map((member, i) => (
              <div key={member.id} style={{ width: card }}>
                <MemberCard member={member} gold delay={0.05 * Math.min(i, 8)} />
              </div>
            ))}
          </div>
        </section>
      )}

      {count > 0 && (
        <div
          className={`relative mx-auto flex flex-wrap items-start justify-center gap-y-14 ${tree.rows.length || tree.mentors.length ? 'pt-6' : ''}`}
          style={{ maxWidth: perLine * card + (perLine - 1) * GAP + 1, columnGap: GAP }}
        >
          {tree.domains.map((domain, d) => {
            const Icon = iconFor(domain.icon);
            return (
              <section
                key={domain.id}
                data-branch={domain.id}
                aria-label={`${domain.name} team`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(domain.id)}
                onPointerLeave={() => setActive(null)}
                style={{ width: card }}
                className={`flex flex-col items-center ${part(domain.id)}`}
              >
                <h3
                  data-head
                  className={`inline-flex max-w-full items-center gap-2 rounded-xl border bg-surface px-3 sm:px-3.5 py-2.5 text-sm font-bold text-white transition-colors duration-300 ${
                    (focus || active) === domain.id ? 'border-primary' : 'border-primary/40'
                  }`}
                >
                  <Icon size={16} className="shrink-0 text-primary" /> {domain.name}
                </h3>
                <div className="mt-7 flex w-full flex-col items-center gap-7">
                  {domain.people.map((member, i) => (
                    <MemberCard key={member.id} member={member} delay={0.05 * (d % perLine) + 0.08 * Math.min(i, 5)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
