import { Suspense, lazy, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLenis } from 'lenis/react';
import { CircuitBoard, Play } from 'lucide-react';
import { readSchedule } from '@/lib/schedule';
import Blueprint from './Blueprint';

const load = () => import('./LiveRun');
const LiveRun = lazy(load);
const VIEWS = [['blueprint', 'Blueprint', CircuitBoard], ['run', 'Live Run', Play]];

/** An event's timeline, flat ("Blueprint") or as a ride through it ("Live Run"). Days are marks on one line. */
export default function Timeline({ block, event }) {
  const slots = useMemo(() => readSchedule(block.items, event), [block.items, event]);
  // While it is 'leaving', the ride still covers the screen and the flat view is already under it.
  const [view, setView] = useState('blueprint');
  const [ride, setRide] = useState(0);
  const [failed, setFailed] = useState(false);
  const [finished, setFinished] = useState(false);
  const calm = useReducedMotion();
  const lenis = useLenis();
  const top = useRef(null);
  const flat = useRef(null);
  const moved = useRef(false);
  const after = useRef(null);
  const below = useRef(null);
  // The ride moves the whole picture, so it is not offered to people who asked for less motion.
  const canRun = !calm && slots.length > 1 && 'WebGL2RenderingContext' in window;
  const shown = canRun ? view : 'blueprint';

  const choose = (next) => {
    moved.current = shown === 'run' && next !== 'run';
    if (next === 'run') { setRide((n) => n + 1); setFinished(false); }
    setFailed(false);
    setView(next);
  };

  // Live Run is many screens tall. Coming back from it, start at the top of the flat view.
  useLayoutEffect(() => {
    if (!moved.current || shown === 'run' || !lenis) return;
    moved.current = false;
    if (top.current.querySelector('.run-room')?.contains(document.activeElement)) flat.current.focus({ preventScroll: true });
    lenis.resize();
    lenis.scrollTo(top.current, { offset: -160, force: true, immediate: true });
  }, [shown, lenis]);

  // Whatever is left of the scrolling that ended the ride must not move the flat view while it appears.
  useLayoutEffect(() => {
    if (shown !== 'leaving' || !lenis) return;
    const place = window.scrollY;
    lenis.stop();
    let frame = 0;
    const hold = () => {
      if (Math.abs(window.scrollY - place) > 1) lenis.scrollTo(place, { force: true, immediate: true });
      frame = requestAnimationFrame(hold);
    };
    hold();
    return () => { cancelAnimationFrame(frame); lenis.start(); };
  }, [shown, lenis]);

  // The visitor is already below the timeline: whatever its new height is, what is on the screen stays there.
  useLayoutEffect(() => {
    if (below.current === null || shown !== 'blueprint' || !lenis) return;
    const { at, inside } = below.current;
    below.current = null;
    if (inside) after.current.focus({ preventScroll: true });
    const hold = () => {
      lenis.resize();
      const off = after.current.getBoundingClientRect().top - at;
      if (Math.abs(off) > 0.5) lenis.scrollTo(window.scrollY + off, { force: true, immediate: true });
    };
    hold();
    const frame = requestAnimationFrame(hold);
    return () => cancelAnimationFrame(frame);
  }, [shown, lenis]);

  return (
    <div ref={top}>
      {canRun && (
        <div className="mb-12 flex flex-col items-center gap-3">
          <div role="group" aria-label="How to show the timeline" className="flex rounded-2xl border border-white/12 bg-surface p-1.5">
            {VIEWS.map(([id, name, Icon]) => { const on = (id === 'run') === (shown === 'run'); return (
              <button
                key={id}
                ref={id === 'run' ? undefined : flat}
                type="button"
                aria-pressed={on}
                onClick={() => choose(id)}
                onPointerEnter={id === 'run' ? load : undefined}
                onFocus={id === 'run' ? load : undefined}
                className={`relative flex min-h-11 items-center rounded-xl px-5 text-sm font-bold transition-colors sm:px-6 ${on ? 'text-[var(--ink,#02093d)]' : 'text-text-secondary hover:text-white'}`}
              >
                {on && <motion.span layoutId={`view-${block.id}`} className="absolute inset-0 rounded-xl bg-primary" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <span className="relative flex items-center gap-2"><Icon size={17} /> {name}</span>
              </button>
            ); })}
          </div>
          <p role="status" className="text-sm text-text-secondary">
            {failed ? 'Live Run needs 3D graphics, which this device does not offer right now.' : shown === 'run' ? 'Scroll to run through the event.' : finished ? 'That was the whole event. Press Live Run to go again.' : 'Live Run takes you through the whole event in 3D.'}
          </p>
        </div>
      )}
      {shown !== 'run' && <Blueprint slots={slots} />}
      {shown !== 'blueprint' && (
        <Suspense fallback={<div className="grid min-h-svh place-items-center font-mono text-primary">Starting up…</div>}>
          <LiveRun
            key={ride}
            slots={slots}
            leaving={shown === 'leaving'}
            onLeave={() => { moved.current = true; setView('leaving'); }}
            onGone={(whole) => { setFinished(whole); setView((v) => (v === 'leaving' ? 'blueprint' : v)); }}
            onPassed={(whole) => {
              below.current = { at: after.current.getBoundingClientRect().top, inside: top.current.querySelector('.run-room').contains(document.activeElement) };
              setFinished(whole);
              setView('blueprint');
            }}
            onFail={() => { choose('blueprint'); setFailed(true); }}
          />
        </Suspense>
      )}
      <span ref={after} tabIndex={-1} className="block h-0 outline-none" />
    </div>
  );
}
