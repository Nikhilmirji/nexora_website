import { useEffect, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';
import { ChevronsDown, ChevronsUp, CircuitBoard } from 'lucide-react';
import { Decode, followLight } from '@/components/LiveCard';
import { shortDate } from '@/lib/events';
import { clockText } from '@/lib/schedule';
import { TAIL, startRun } from './runScene';

/** Keys that scroll the page. */
const KEYS = new Set([' ', 'ArrowDown', 'PageDown', 'End']);
/** With less of the ride than this on the screen, the visitor is already in what comes after it. */
const PASSED = 0.35;
const ACTION = 'flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl px-1.5 text-[13px] font-bold text-text-secondary transition-colors hover:text-primary sm:px-3 sm:text-sm';

/** The event in fast forward: scrolling moves a signal through a city of chips, from stop to stop. */
export default function LiveRun({ slots, leaving, onLeave, onGone, onPassed, onFail }) {
  const room = useRef(null);
  const view = useRef(null);
  const cards = useRef([]);
  const run = useRef(null);
  const clock = useRef(null);
  const [now, setNow] = useState(-1);
  const lenis = useLenis();
  const actions = useRef(null);
  const byHand = useRef(false);
  const going = useRef(false);

  const { day, date } = slots[Math.min(slots.length - 1, Math.max(0, now))];
  const timed = slots.every((s) => s.start !== null);
  const done = now >= slots.length;

  /** The ride rises above the board and fades, while the flat view is already in place under it. */
  const leave = () => {
    if (going.current) return;
    going.current = true;
    let risen = false;
    const rise = () => {
      if (risen || !run.current) return;
      risen = true;
      onLeave();
      run.current.leave(() => onGone(done));
    };
    // The ride has to fill the screen for this. If the visitor scrolled a little too far, glide back first.
    const box = room.current.getBoundingClientRect();
    const high = view.current.offsetHeight;
    const off = box.top > 0 ? box.top : Math.min(0, box.bottom - high);
    if (Math.abs(off) < 2 || !lenis) { rise(); return; }
    const duration = 0.45 + (Math.abs(off) / high) * 0.8;
    lenis.scrollTo(window.scrollY + off, { duration, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2), force: true, lock: true, onComplete: rise });
    setTimeout(rise, duration * 1000 + 300);
  };

  /** The visitor has gone on to the next section. The flat view takes over above it, and what they read stays put. */
  const passed = async () => {
    if (going.current) return;
    going.current = true;
    if (room.current.getBoundingClientRect().bottom > 0) await view.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease-in-out', fill: 'forwards' }).finished;
    if (run.current) onPassed(done);
  };

  useEffect(() => { actions.current = { onFail, leave, passed, done }; });

  useEffect(() => {
    const color = (name) => getComputedStyle(view.current).getPropertyValue(name).trim();
    try {
      run.current = startRun({
        room: room.current, view: view.current, cards: cards.current.slice(0, slots.length), slots,
        colors: { cool: color('--color-primary'), warm: color('--color-yellow') },
        onStop: setNow, onEnd: () => { if (byHand.current) actions.current.leave(); }, onTime: (minutes) => { clock.current.textContent = clockText(minutes); }, onLost: () => actions.current.onFail(),
      });
    } catch {
      actions.current.onFail();
    }
    return () => { run.current?.stop(); run.current = null; };
  }, [slots]);

  const scrollTo = (y, options) => lenis?.scrollTo(y, { force: true, ...options });
  const top = () => room.current.getBoundingClientRect().top + window.scrollY;
  const goTo = (i) => scrollTo(top() + run.current.placeOf(i), { duration: 1.4 });

  // Out of the ride: up to the heading of the timeline, or down to what comes after it.
  const skipAbove = () => scrollTo(room.current.closest('section') ?? room.current, { offset: -100, duration: 1 });
  const skipBelow = () => scrollTo(top() + room.current.offsetHeight - 90, { duration: 1 });

  useEffect(() => {
    if (!lenis) return;
    lenis.resize();
    lenis.scrollTo(room.current, { offset: 1, force: true, duration: 0.9 });
  }, [lenis]);

  // The ride goes back to the flat view the moment it ends (onEnd above), if the visitor scrolled there.
  // Links and buttons, such as "Skip below", may pass the end on their way. Then this waits until the page is still.
  useEffect(() => {
    let moved = 0, since = null;
    const onScroll = () => { moved = performance.now(); };
    const hand = (e) => { if (e.type !== 'keydown' || KEYS.has(e.key)) byHand.current = true; };
    const click = () => { byHand.current = false; };
    const timer = setInterval(() => {
      if (!room.current) return;
      const time = performance.now();
      const beyond = room.current.getBoundingClientRect().bottom < view.current.offsetHeight * PASSED;
      if (!beyond && !actions.current.done) { since = null; return; }
      since ??= time;
      if (time - Math.max(moved, since) < 300) return;
      if (beyond) actions.current.passed();
      else actions.current.leave();
    }, 100);
    const events = [['scroll', onScroll], ['wheel', hand], ['touchmove', hand], ['keydown', hand], ['click', click]];
    events.forEach(([name, on]) => window.addEventListener(name, on, { passive: true, capture: true }));
    return () => { clearInterval(timer); events.forEach(([name, on]) => window.removeEventListener(name, on, { capture: true })); };
  }, []);

  return (
    <div ref={room} className="run-room" inert={leaving} data-leaving={leaving || undefined} style={{ height: leaving ? undefined : `${(slots.length + 1) * 55 + 100 * (1 + TAIL)}svh` }}>
      <div ref={view} className="run-view">
        <ol>
          {slots.map((slot, i) => {
            const Icon = slot.icon;
            return (
              <li key={slot.id} ref={(el) => { cards.current[i] = el; }} className="run-card">
                <div className="p-4 sm:p-5" onPointerMove={followLight}>
                  <p className="flex items-center gap-2.5 font-mono text-[13px] font-semibold text-primary sm:text-sm">
                    <Icon size={18} className="shrink-0" /> {slot.time}
                    {slot.newDay && <span className="ml-auto whitespace-nowrap rounded-md bg-yellow px-2 py-0.5 text-[13px] font-bold text-[var(--ink-2,#02093d)]">{slot.day}</span>}
                  </p>
                  <h4 className="mt-2 text-xl font-bold leading-tight text-white sm:text-2xl"><Decode text={slot.title} active={i === now} /></h4>
                  {slot.details && <p className="mt-1.5 text-sm leading-relaxed text-text-secondary sm:text-[15px]">{slot.details}</p>}
                  <span aria-hidden="true" className="live-ring" />
                </div>
              </li>
            );
          })}
        </ol>

        <div className="run-bar absolute inset-x-3 bottom-3 z-[400] mx-auto flex max-w-4xl items-center gap-x-4 gap-y-2 rounded-2xl border border-white/12 bg-surface px-3.5 py-2.5 max-md:flex-wrap sm:px-5 md:bottom-5">
          <p className="leading-tight sm:min-w-[104px]" aria-hidden="true">
            {day && <span className="block whitespace-nowrap font-mono text-[13px] font-bold text-yellow">{day}{date && <span className="font-semibold text-text-secondary max-md:hidden"> {shortDate(date)}</span>}</span>}
            {/* While the ride moves, the clock runs too. That is written straight into the page. */}
            <span ref={clock} className="block whitespace-nowrap font-mono text-lg font-bold tabular-nums text-white sm:text-xl">{timed ? clockText(slots[0].start) : `${Math.min(slots.length, Math.max(1, now + 1))} of ${slots.length}`}</span>
          </p>
          <ol className="flex min-w-0 flex-1 items-center max-md:order-3 max-md:basis-[calc(100%-60px)]" aria-label="Stops">
            {slots.map((slot, i) => (
              <li key={slot.id} className="group relative min-w-0 flex-1">
                <button type="button" onClick={() => goTo(i)} aria-label={`${slot.day} ${slot.time} ${slot.title}`} aria-current={i === now ? 'step' : undefined} className="grid h-9 w-full place-items-center md:h-11">
                  <span className={`block h-1.5 w-[calc(100%-3px)] rounded-full transition-all duration-300 group-hover:h-3 ${i === now ? '!h-3 bg-white' : i < now ? (slot.newDay ? 'bg-yellow' : 'bg-primary') : slot.newDay ? 'bg-yellow/45' : 'bg-white/20'}`} />
                </button>
                <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/12 bg-surface-2 px-3 py-1.5 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 md:block">{slot.title}</span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={leave} aria-label="Back to Blueprint" className={`${ACTION} max-md:order-4 max-md:-ml-2`}><CircuitBoard size={17} /> <span className="max-md:hidden">Blueprint</span></button>
          <div className="flex max-md:order-2 max-md:ml-auto md:-ml-3">
            <button type="button" onClick={skipAbove} className={ACTION}><ChevronsUp size={17} /> Skip above</button>
            <button type="button" onClick={skipBelow} className={ACTION}><ChevronsDown size={17} /> Skip below</button>
          </div>
        </div>
      </div>
    </div>
  );
}
