import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useContent } from '@/lib/content';
import { dateLabel, linkTo, sortEvents, statusOf } from '@/lib/events';
import { homeEvents } from '@/lib/home';
import { TimerStrip } from './events/EventTimer';
import FloatingTools from './FloatingTools';
import { SmartLink } from './RichText';

/** Types each prompt, waits, deletes it, and moves to the next. */
function usePrompts(prompts) {
  const calm = useReducedMotion();
  const [state, setState] = useState({ line: 0, count: 0, deleting: false });
  const full = prompts[state.line % prompts.length] || '';

  useEffect(() => {
    if (calm || !full) return;
    const { count, deleting } = state;
    const finished = !deleting && count === full.length;
    const wait = finished ? 2200 : deleting ? 18 : 42 + Math.random() * 45;
    const timer = setTimeout(() => {
      setState((s) => {
        if (finished) return { ...s, deleting: true };
        if (deleting && count === 0) return { line: s.line + 1, count: 0, deleting: false };
        return { ...s, count: count + (deleting ? -1 : 1) };
      });
    }, wait);
    return () => clearTimeout(timer);
  }, [state, full, calm]);

  return calm ? full : full.slice(0, state.count);
}

const LETTERS = [...'NEXORA'];

export default function Hero() {
  const { settings, events, home } = useContent();
  const typed = usePrompts(settings.prompts);
  // Like the rest of the home page, this names only events that the admin chose for it.
  const next = sortEvents(events).current.find((e) => e.onHome);

  // A timer needs room, so the rest of the first screen moves closer together.
  const timed = homeEvents(events, home).top;

  return (
    <section id="home" className={`relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-4 ${timed ? 'pb-8 pt-24' : 'pb-16 pt-28'}`}>
      {settings.interactive && <FloatingTools />}

      <motion.img
        src="/assets/logo.png"
        alt="Nexora logo"
        width="500"
        height="500"
        fetchPriority="high"
        draggable={false}
        className={`pointer-events-none relative z-10 h-auto ${timed ? 'w-[clamp(110px,min(24vw,20svh),230px)]' : 'w-[clamp(130px,min(24vw,30svh),270px)]'} drop-shadow-[0_0_15px_rgba(0,240,255,0.3)]`}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />

      <h1
        className="relative z-10 -mt-3 flex font-black leading-none tracking-widest text-white"
        style={{ fontSize: timed ? 'clamp(3.25rem, min(12vw, 19svh), 8.5rem)' : 'clamp(3.25rem, 12vw, 8.5rem)' }}
      >
        <span className="sr-only">Nexora, {settings.subtitle}</span>
        {LETTERS.map((letter, i) => (
          <motion.span
            key={i}
            aria-hidden="true"
            className={`inline-block cursor-default ${letter === 'X' ? 'text-yellow' : ''}`}
            style={{ textShadow: letter === 'X' ? '0 0 20px rgba(255,204,0,0.6)' : '0 0 20px rgba(0,240,255,0.6), 0 0 40px rgba(0,240,255,0.2)' }}
            initial={{ y: 60, opacity: 0, rotateX: -80 }}
            animate={{ y: 0, opacity: 1, rotateX: 0 }}
            transition={{ duration: 0.7, delay: 0.25 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -14, transition: { type: 'spring', stiffness: 500, damping: 12 } }}
          >
            {letter}
          </motion.span>
        ))}
      </h1>

      <motion.div
        className="relative z-10 flex flex-col items-center"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.7 }}
      >
        <p className="mt-3 text-center text-text-secondary" style={{ fontSize: 'clamp(1rem, 3vw, 1.5rem)' }}>{settings.subtitle}</p>

        {settings.prompts.length > 0 && (
          <p className={`${timed ? 'mt-5' : 'mt-7'} flex min-h-12 max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border border-white/10 bg-surface/90 px-5 py-3 font-mono text-[13px] text-white sm:text-sm`} aria-label={`We vibe code: ${settings.prompts[0]}`}>
            <span className="text-yellow" aria-hidden="true">&gt;</span>
            <span aria-hidden="true">{typed}<span className="caret text-primary">▍</span></span>
          </p>
        )}

        <div className={`${timed ? 'mt-5' : 'mt-8'} flex flex-wrap justify-center gap-3`}>
          <SmartLink url={next ? linkTo(next) : '/events'} className="btn btn-primary">
            {next ? `${statusOf(next) === 'live' ? 'Live now' : 'Next up'}: ${next.name}` : 'Explore events'} <ArrowRight size={17} />
          </SmartLink>
          <Link to="/team" className="btn btn-ghost">Meet the team</Link>
        </div>
        {timed && <div className="mt-5"><TimerStrip event={timed} /></div>}
        {next && next !== timed && <p className="mt-4 text-sm text-text-secondary">{dateLabel(next)}{next.venue && `, ${next.venue}`}</p>}
      </motion.div>
    </section>
  );
}
