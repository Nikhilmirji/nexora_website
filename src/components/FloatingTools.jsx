import { useEffect, useMemo, useRef } from 'react';
import { AI_TOOL_COUNT, toolIcons } from '@/lib/toolIcons';

/**
 * Tool logos floating in zero gravity around the hero. They drift, shy away from
 * the pointer, bump into each other, and can be dragged and thrown.
 */
// Resting places as a share of the hero, kept clear of the logo, the title and the buttons.
const SPOTS = [
  [0.1, 0.26], [0.89, 0.24], [0.2, 0.5], [0.81, 0.47], [0.07, 0.72], [0.93, 0.7],
  [0.26, 0.19], [0.74, 0.17], [0.19, 0.84], [0.8, 0.86], [0.28, 0.93], [0.72, 0.93],
];
// Up to this width the title and the buttons take up more of the screen, so the logos next to them move out.
const NARROW = 1140;
const NARROW_SPOTS = { 2: [0.09, 0.46], 3: [0.91, 0.45], 10: [0.25, 0.94], 11: [0.75, 0.94] };
const PHONE_SPOTS = [[0.14, 0.18], [0.86, 0.19], [0.11, 0.3], [0.89, 0.3], [0.14, 0.89], [0.86, 0.9]];
/** How far down the menu bar reaches, and how far a logo drifts from its place. */
const MENU = 84;
const DRIFT = 30;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export default function FloatingTools() {
  const areaRef = useRef(null);
  const tools = useMemo(() => {
    const ai = toolIcons.slice(0, AI_TOOL_COUNT);
    const rest = toolIcons.slice(AI_TOOL_COUNT);
    return [ai[0], ai[2], ai[3], ai[1], ai[4], rest[0], ai[5], rest[3], ai[6], rest[4], ai[8], rest[1]];
  }, []);

  useEffect(() => {
    const area = areaRef.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let box = area.getBoundingClientRect();
    let frame = 0;
    let last = performance.now();
    let visible = true;
    const pointer = { x: -9999, y: -9999, touch: false };

    const bodies = [...area.querySelectorAll('[data-tool]')].map((el, i) => ({
      el, i, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, held: null, r: 30, seed: i * 1.7, hx: 0, hy: 0, on: true,
    }));

    const place = (reset) => {
      box = area.getBoundingClientRect();
      const phone = box.width < 768;
      bodies.forEach((b) => {
        const spot = phone ? PHONE_SPOTS[b.i] : (box.width < NARROW && NARROW_SPOTS[b.i]) || SPOTS[b.i];
        b.on = Boolean(spot);
        b.el.style.display = spot ? '' : 'none';
        if (!spot) return;
        b.r = b.el.offsetWidth / 2;
        b.hx = spot[0] * box.width;
        b.hy = Math.max(spot[1] * box.height, MENU + b.r * 1.4 + DRIFT); // 1.4 for a tile that stands on its corner
        if (reset) {
          b.x = b.hx;
          b.y = b.hy;
        }
      });
    };

    const paint = () => bodies.forEach((b) => {
      if (b.on) b.el.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0) rotate(${b.angle}deg)`;
    });

    const step = (now) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const t = now / 1000;
      const top = area.getBoundingClientRect().top;
      const px = pointer.x - box.left;
      const py = pointer.y - top;

      for (const b of bodies) {
        if (!b.on) continue;
        if (b.held) {
          const nx = b.held.x - box.left - b.held.dx;
          const ny = b.held.y - top - b.held.dy;
          b.vx = b.vx * 0.6 + ((nx - b.x) / Math.max(dt, 0.008)) * 0.4;
          b.vy = b.vy * 0.6 + ((ny - b.y) / Math.max(dt, 0.008)) * 0.4;
          b.x = nx;
          b.y = ny;
          continue;
        }
        // A loose spring home plus slow drift feels weightless without wandering off.
        b.vx += ((b.hx + Math.sin(t * 0.5 + b.seed) * 26 - b.x) * 1.5) * dt;
        b.vy += ((b.hy + Math.cos(t * 0.42 + b.seed * 2) * DRIFT - b.y) * 1.5) * dt;
        const dx = b.x - px;
        const dy = b.y - py;
        const distance = Math.hypot(dx, dy) || 1;
        const reach = 150;
        if (!pointer.touch && distance < reach && distance > b.r) {
          const push = ((reach - distance) / reach) * 900;
          b.vx += (dx / distance) * push * dt;
          b.vy += (dy / distance) * push * dt;
        }
        const drag = Math.exp(-1.1 * dt);
        b.vx = clamp(b.vx * drag, -1600, 1600);
        b.vy = clamp(b.vy * drag, -1600, 1600);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < b.r || b.x > box.width - b.r) {
          b.x = clamp(b.x, b.r, box.width - b.r);
          b.vx *= -0.7;
        }
        if (b.y < b.r || b.y > box.height - b.r) {
          b.y = clamp(b.y, b.r, box.height - b.r);
          b.vy *= -0.7;
        }
        b.spin = (b.spin + b.vx * 0.0025) * 0.94;
        b.angle = b.angle * 0.985 + b.spin;
      }

      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          if (!a.on || !b.on) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distance = Math.hypot(dx, dy) || 1;
          const overlap = a.r + b.r - distance;
          if (overlap <= 0) continue;
          const nx = dx / distance;
          const ny = dy / distance;
          const closing = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          for (const [body, sign] of [[a, -1], [b, 1]]) {
            if (body.held) continue;
            body.x += nx * overlap * 0.5 * sign;
            body.y += ny * overlap * 0.5 * sign;
            if (closing < 0) {
              body.vx -= closing * nx * sign * 0.95;
              body.vy -= closing * ny * sign * 0.95;
            }
          }
        }
      }
      paint();
    };

    const onMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.touch = e.pointerType === 'touch';
      const held = bodies.find((b) => b.held?.id === e.pointerId);
      if (held) Object.assign(held.held, { x: e.clientX, y: e.clientY });
    };
    const onDown = (e) => {
      const el = e.target.closest('[data-tool]');
      const body = bodies.find((b) => b.el === el);
      if (!body || calm) return;
      if (e.pointerType === 'touch') {
        // On phones a tap flicks the logo away, so swiping still scrolls the page.
        body.vx += (Math.random() - 0.5) * 900;
        body.vy -= 500;
        return;
      }
      e.preventDefault();
      const top = area.getBoundingClientRect().top;
      body.held = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - box.left - body.x, dy: e.clientY - top - body.y };
      el.setPointerCapture(e.pointerId);
    };
    const onUp = () => bodies.forEach((b) => { b.held = null; });

    place(true);
    paint();
    const resize = new ResizeObserver(() => { place(calm); if (calm) paint(); });
    resize.observe(area);
    const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    sight.observe(area);
    if (!calm) frame = requestAnimationFrame(step);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    area.addEventListener('pointerdown', onDown);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      sight.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      area.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return (
    <div ref={areaRef} className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
      {tools.map((tool) => (
        <div
          key={tool.name}
          data-tool
          className="group pointer-events-auto absolute left-0 top-0 grid size-12 cursor-grab touch-pan-y place-items-center rounded-2xl border bg-surface shadow-lg shadow-black/60 active:cursor-grabbing md:size-16"
          style={{ borderColor: `${tool.color}99` }}
        >
          <svg viewBox={`0 0 ${tool.size} ${tool.size}`} className="size-6 transition-transform duration-300 group-hover:scale-110 md:size-7" fill={tool.color}>
            <path d={tool.path} />
          </svg>
          <span className="pointer-events-none absolute -bottom-7 whitespace-nowrap rounded-md bg-surface-2 px-2 py-0.5 text-xs text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            {tool.name}
          </span>
        </div>
      ))}
    </div>
  );
}
