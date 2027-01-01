import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useLenis } from 'lenis/react';
import { ArrowRight } from 'lucide-react';
import { Decode } from './LiveCard';

/** Side by side from this width on. Below it the screen is above the questions. */
const WIDE = '(min-width: 1024px)';
/** Answers longer than this only take up room while they are shown. */
const LONG = 700;
const FLIGHT = 0.46;

/** A question as a signal: every letter becomes its ones and zeros. No two questions look the same. */
function Signal({ text }) {
  const path = useMemo(() => {
    const bits = [...text].slice(0, 14).flatMap((c) => [4, 3, 2, 1, 0].map((n) => (c.codePointAt(0) >> n) & 1));
    return bits.reduce((d, bit, i) => `${d}V${bit ? 3 : 17}H${((i + 1) / bits.length) * 400}`, 'M0 17');
  }, [text]);
  return (
    <svg viewBox="0 0 400 20" preserveAspectRatio="none" className="faq-signal my-4 h-5 w-full" aria-hidden="true">
      {['base', 'lit'].map((kind) => <path key={kind} className={kind} pathLength="1" vectorEffect="non-scaling-stroke" d={path} />)}
    </svg>
  );
}

/** The answer comes in word by word. */
const Words = ({ text }) => text.split(/(\s+)/).map((word, i) => (i % 2 ? word : <span key={i} className="faq-word" style={{ animationDelay: `${Math.min(i * 9, 700)}ms` }}>{word}</span>));

/**
 * Questions and answers as a patch panel. Every question is a socket. Choosing one plugs the cable
 * into it, and the answer arrives on the screen at the other end. The plug can also be dragged.
 */
export default function FaqPanel({ items }) {
  const [chosen, setChosen] = useState(0);
  const [shown, setShown] = useState(0);
  const [plugged, setPlugged] = useState(false);
  const [near, setNear] = useState(null);
  const panel = useRef(null);
  const screen = useRef(null);
  const port = useRef(null);
  const sockets = useRef([]);
  const tabs = useRef([]);
  const flights = useRef([]);
  const at = useRef(null);
  const calm = useReducedMotion();
  const lenis = useLenis();
  const seen = useInView(screen, { once: true, margin: '0px 0px -25% 0px' });
  const count = items.length;
  const current = Math.min(shown, count - 1);

  const plugX = useMotionValue(0);
  const plugY = useMotionValue(0);
  const portX = useMotionValue(0);
  const portY = useMotionValue(0);
  // The cable hangs behind the plug and swings on for a moment.
  const swing = useSpring(plugY, { stiffness: 110, damping: 7, mass: 0.6 });
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  const cable = useTransform([plugX, plugY, portX, portY, swing], ([x, y, px, py, s]) => (wide
    ? `M${x + 34} ${y}C${x + 92} ${y + (s - y) * 0.9 + 14} ${px - 66} ${py + 44 + Math.abs(py - y) * 0.16 + (s - y) * 0.3} ${px} ${py}`
    : `M${x - 34} ${y}C${x - 60} ${y + (s - y) * 0.3} ${px - 16} ${py + (y - py) * 0.45} ${px} ${py}`));

  /** Where the port and the sockets are, seen from the panel. */
  const measure = () => {
    const box = panel.current.getBoundingClientRect();
    const middle = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }; };
    const end = middle(port.current);
    portX.set(end.x);
    portY.set(end.y);
    return sockets.current.slice(0, count).map(middle);
  };

  const land = () => { setShown(at.current); setPlugged(true); };
  const plugInto = (i) => {
    flights.current.forEach((f) => f.stop());
    at.current = i;
    const to = measure()[i];
    if (calm) {
      plugX.jump(to.x);
      plugY.jump(to.y);
      swing.jump(to.y);
      return land();
    }
    // Out of the socket, along to the other one, and in.
    const out = to.x + (wide ? 34 : -20);
    flights.current = [
      animate(plugX, [plugX.get(), out, out, to.x], { duration: FLIGHT, times: [0, 0.25, 0.7, 1], ease: 'easeInOut', onComplete: land }),
      animate(plugY, to.y, { duration: FLIGHT * 0.62, delay: FLIGHT * 0.12, ease: [0.4, 0, 0.2, 1] }),
    ];
  };
  const choose = (i) => {
    setChosen(i);
    setNear(null);
    setPlugged(false);
    plugInto(i);
    // With many questions the screen may be out of sight.
    if (screen.current.getBoundingClientRect().top < 70) lenis?.scrollTo(screen.current, { offset: -100 });
  };

  // Before it is seen the plug hangs loose. The first question is then plugged in by itself.
  const settle = () => {
    const spots = measure();
    if (at.current !== null) {
      flights.current.forEach((f) => f.stop());
      const spot = spots[Math.min(at.current, count - 1)];
      plugX.jump(spot.x);
      plugY.jump(spot.y);
      swing.jump(spot.y);
      land();
    } else {
      plugX.jump(portX.get() + (wide ? -90 : 40));
      plugY.jump(portY.get() + 60);
      swing.jump(portY.get() + 60);
    }
  };
  const live = useRef(null);
  useLayoutEffect(() => { live.current = { settle, measure, plugInto }; });
  useLayoutEffect(() => {
    const query = window.matchMedia(WIDE);
    const turn = () => setWide(query.matches);
    query.addEventListener('change', turn);
    let size = '';
    const watch = new ResizeObserver(() => {
      const next = `${panel.current.offsetWidth} ${panel.current.offsetHeight}`;
      if (next !== size) live.current.settle();
      else live.current.measure(); // Only the screen has grown, and its port moved.
      size = next;
    });
    watch.observe(panel.current);
    watch.observe(screen.current);
    // Beside a long list the screen stays in view, so its port moves along the panel.
    const move = () => query.matches && live.current.measure();
    window.addEventListener('scroll', move, { passive: true });
    return () => { query.removeEventListener('change', turn); watch.disconnect(); window.removeEventListener('scroll', move); };
  }, []);
  useEffect(() => { if (seen && at.current === null) live.current.plugInto(0); }, [seen]);

  const spot = (e) => { const box = panel.current.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top }; };
  const closest = (y) => { const spots = measure(); return spots.reduce((best, s, i) => (Math.abs(s.y - y) < Math.abs(spots[best].y - y) ? i : best), 0); };
  const grab = (e) => { e.currentTarget.setPointerCapture(e.pointerId); flights.current.forEach((f) => f.stop()); setPlugged(false); setNear(at.current ?? 0); };
  const drag = (e) => {
    if (near === null) return;
    const { x, y } = spot(e);
    plugX.set(x + (wide ? -18 : 18));
    plugY.set(y);
    setNear(closest(y));
  };
  const drop = (e) => { if (near !== null) choose(closest(spot(e).y)); };

  const onKeyDown = (e) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (chosen + step + count) % count;
    tabs.current[next].focus();
    choose(next);
  };

  const lit = near ?? Math.min(chosen, count - 1);
  return (
    <div ref={panel} className="faq relative grid gap-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-[132px]" data-plugged={plugged ? '' : undefined}>
      <div role="tablist" aria-orientation="vertical" aria-label="Questions" onKeyDown={onKeyDown} className="flex flex-col justify-center gap-3 max-lg:order-last max-lg:pl-12">
        {items.map((faq, i) => (
          <button
            key={faq.id}
            ref={(el) => { tabs.current[i] = el; }}
            type="button"
            role="tab"
            id={`${faq.id}-q`}
            aria-controls={`${faq.id}-a`}
            aria-selected={i === chosen}
            tabIndex={i === chosen ? 0 : -1}
            onClick={() => choose(i)}
            data-lit={i === lit ? '' : undefined}
            className="faq-ask relative flex min-h-[60px] items-center rounded-xl px-5 py-3.5 text-left font-semibold leading-snug max-lg:pl-8 lg:pr-12"
          >
            {faq.question}
            <span ref={(el) => { sockets.current[i] = el; }} aria-hidden="true" className="faq-socket" />
          </button>
        ))}
      </div>

      <div ref={screen} className="faq-screen relative self-stretch rounded-2xl p-6 sm:p-8 lg:sticky lg:top-28 lg:self-start">
        <span ref={port} aria-hidden="true" className="faq-port" />
        <div className="faq-glass grid">
          {items.map((faq, i) => {
            const on = i === current;
            return (
              <div key={faq.id} role="tabpanel" id={`${faq.id}-a`} aria-labelledby={`${faq.id}-q`} hidden={!on && faq.answer.length > LONG} inert={!on} className={`col-start-1 row-start-1 ${on ? '' : 'invisible'}`}>
                <h3 className="text-xl font-bold leading-tight text-white sm:text-2xl"><Decode text={faq.question} active={on && plugged} /></h3>
                <Signal text={faq.question} />
                <div className="whitespace-pre-line leading-relaxed text-text-secondary sm:text-lg sm:leading-relaxed">{on && plugged ? <Words text={faq.answer} /> : faq.answer}</div>
              </div>
            );
          })}
        </div>
        {count > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
            <span className="font-mono text-sm text-text-secondary">{lit + 1} of {count}</span>
            <button type="button" onClick={() => choose((chosen + 1) % count)} className="group -mr-3 flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-primary transition-colors hover:bg-primary/10">
              Next question <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        )}
      </div>

      <svg className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible" fill="none" strokeLinecap="round" aria-hidden="true">
        {['edge', 'skin', 'core', 'pulse'].map((kind) => <motion.path key={kind} className={`faq-cable-${kind}`} pathLength={kind === 'pulse' ? 1 : undefined} d={cable} />)}
        <motion.g style={{ x: plugX, y: plugY }} className="faq-plug" data-held={near !== null ? '' : undefined} onPointerDown={grab} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
          <g transform={wide ? undefined : 'scale(-1 1)'}>
            <rect x="-14" y="-24" width="66" height="48" fill="transparent" />
            <rect x="-7" y="-6" width="16" height="12" rx="2" fill="#dfe8f5" />
            <path d="M-3 -2.4H5M-3 2.4H5" stroke="#5b6b85" strokeWidth="1.6" />
            <rect x="8" y="-11" width="22" height="22" rx="5" fill="var(--color-yellow)" />
            <path d="M15 -5V5M19.5 -5V5M24 -5V5" stroke="rgba(2,9,61,0.55)" strokeWidth="1.8" />
            <rect x="29" y="-6" width="7" height="12" rx="3" fill="#24304a" />
          </g>
        </motion.g>
      </svg>
    </div>
  );
}
