import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useLenis } from 'lenis/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useContent } from '@/lib/content';
import { MAIN, arrangeTeam } from '@/lib/team';
import TeamMenu from './TeamMenu';
import TeamTree from './TeamTree';

/** After this long the full tree comes back by itself. */
const RESET_AFTER = 5 * 60 * 1000;

const slide = {
  enter: (way) => ({ opacity: 0, x: way * 90 }),
  center: { opacity: 1, x: 0 },
  exit: (way) => ({ opacity: 0, x: way * -90 }),
};

/**
 * Years run like a timeline: older ones to the left, newer ones to the right. The latest is shown
 * first, so the left arrow goes to the previous year and the right arrow to the next one.
 */
export default function CoreTeam({ year, onYear }) {
  const { teams, structure, preview } = useContent();
  const shown = useMemo(() => [...teams].reverse(), [teams]);
  const [picked, setPicked] = useState('');
  const [way, setWay] = useState(1);
  const touch = useRef(null);
  const years = useRef(null);
  const wanted = shown.findIndex((t) => t.label === (year || picked));
  const index = wanted >= 0 ? wanted : shown.length - 1;
  const team = shown[index];
  const tree = useMemo(() => team && arrangeTeam(team.members, structure), [team, structure]);
  const top = useRef(null);
  const area = useRef(null);
  const lenis = useLenis();
  const calm = useReducedMotion();
  const [choice, setChoice] = useState({ team: '', part: '' });
  // A choice belongs to one year. Another year, or a part that is gone, shows the full tree.
  const focus = choice.team === team?.id && (choice.part === MAIN || tree.domains.some((d) => d.id === choice.part)) ? choice.part : '';

  useEffect(() => {
    if (!choice.part) return;
    const timer = setTimeout(() => setChoice({ team: '', part: '' }), RESET_AFTER);
    return () => clearTimeout(timer);
  }, [choice]);

  // With many years the row is wider than a phone, so the chosen one is kept in view.
  useEffect(() => {
    const row = years.current;
    const pill = row?.querySelector('[aria-pressed="true"]');
    if (pill) row.scrollLeft = pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2;
  }, [index, shown.length]);

  if (!team) return <p className="py-10 text-center text-text-secondary">The core team will be announced soon.</p>;

  const goTo = (place) => lenis?.scrollTo(place, { offset: -135, duration: 1.2, immediate: calm, force: true });

  const go = (next) => {
    if (next < 0 || next >= shown.length || next === index) return;
    setWay(next > index ? 1 : -1);
    setPicked(shown[next].label);
    onYear?.(shown[next].label);
    // A swipe far down the tree would end below a shorter one, so the new year starts from its top.
    if (top.current.getBoundingClientRect().top < 0) goTo(top.current);
  };

  const show = (part) => {
    setChoice({ team: team.id, part });
    const place = !part ? top.current
      : part === MAIN ? area.current.querySelector('[data-row], [data-band]')
        : [...area.current.querySelectorAll('[data-branch]')].find((el) => el.dataset.branch === part);
    if (place) goTo(place);
  };

  const arrow = 'grid size-12 shrink-0 place-items-center rounded-full border border-primary/40 bg-surface text-primary transition-colors hover:bg-primary hover:text-[#02093d] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-transparent disabled:text-white/25';

  return (
    <div ref={top}>
      <div
        role="group"
        aria-label="Choose a year"
        className="mb-12 flex flex-col items-center gap-5"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(index + 1);
          if (e.key === 'ArrowLeft') go(index - 1);
        }}
      >
        <div className="flex items-center gap-4 sm:gap-7">
          <button type="button" className={arrow} disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous year" title={shown[index - 1] ? `Previous year: ${shown[index - 1].label}` : undefined}>
            <ChevronLeft size={22} />
          </button>
          <div className="relative h-14 w-44 overflow-hidden sm:w-60" aria-live="polite">
            <AnimatePresence initial={false} custom={way} mode="popLayout">
              <motion.p
                key={team.id}
                custom={way}
                variants={slide}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="absolute inset-0 grid place-items-center text-4xl font-bold tabular-nums text-white sm:text-5xl"
              >
                {team.label}
              </motion.p>
            </AnimatePresence>
          </div>
          <button type="button" className={arrow} disabled={index === shown.length - 1} onClick={() => go(index + 1)} aria-label="Next year" title={shown[index + 1] ? `Next year: ${shown[index + 1].label}` : undefined}>
            <ChevronRight size={22} />
          </button>
        </div>
        {shown.length > 1 && (
          <div ref={years} className="no-scrollbar relative flex max-w-full snap-x gap-2 overflow-x-auto px-1 py-1">
            {shown.map((t, i) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={i === index}
                onClick={() => go(i)}
                className={`relative min-h-10 snap-center rounded-full px-4 text-sm font-bold tabular-nums transition-colors ${i === index ? 'text-[#02093d]' : 'text-text-secondary hover:text-white'}`}
              >
                {i === index && <motion.span layoutId="year-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative">
        <div
          ref={area}
          className="touch-pan-y"
          onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
          onTouchEnd={(e) => {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current[0];
            const dy = e.changedTouches[0].clientY - touch.current[1];
            touch.current = null;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) go(index + (dx < 0 ? 1 : -1));
          }}
        >
          <AnimatePresence initial={false} custom={way} mode="wait">
            <motion.div
              key={team.id}
              custom={way}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              {team.members.length
                ? <TeamTree tree={tree} focus={focus} />
                : <p className="mx-auto max-w-lg rounded-2xl border border-dashed border-white/20 px-6 py-12 text-center text-text-secondary">The {team.label} core team will be announced soon.</p>}
            </motion.div>
          </AnimatePresence>
        </div>
        {tree.domains.length > 0 && <TeamMenu tree={tree} focus={focus} onPick={show} raised={preview} />}
      </div>
    </div>
  );
}
