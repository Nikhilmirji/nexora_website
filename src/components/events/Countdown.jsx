import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { statusOf, timerOf } from '@/lib/events';

/** Boxes, digits and words of the clock: on the first screen, on a card or page, and as a card of its own. */
const SIZES = {
  small: ['min-w-[54px] rounded-lg px-1.5 py-2 sm:min-w-[62px]', 'h-6 text-xl sm:text-2xl', 'mt-1 text-xs'],
  normal: ['flex-1 rounded-xl px-1 py-3 sm:min-w-[92px] sm:flex-none sm:px-4 sm:py-4', 'h-9 text-2xl min-[400px]:text-3xl sm:h-12 sm:text-5xl', 'mt-1.5 text-xs'],
  big: ['flex-1 rounded-2xl px-1 py-4 sm:min-w-[118px] sm:flex-none sm:px-5 sm:py-6 lg:min-w-[150px]', 'h-9 text-3xl min-[400px]:text-4xl sm:h-16 sm:text-6xl lg:h-20 lg:text-7xl', 'mt-2 text-xs sm:text-sm'],
};

function Digits({ value, label, look: [box, digits, words] }) {
  const text = String(value).padStart(2, '0');
  return (
    <div className={`flex min-w-0 flex-col items-center border border-white/10 bg-surface/90 ${box}`}>
      <span className={`relative flex items-center overflow-hidden font-bold leading-none tabular-nums text-white ${digits}`}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={text} initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className={`text-text-secondary ${words}`}>{label}</span>
    </div>
  );
}

/** The timer of an event (timerOf in lib/events.js), with the admin's own words above it if there are any. */
export default function Countdown({ event, size = 'normal', titled = true, className = '' }) {
  const [now, setNow] = useState(() => Date.now());
  const { on, end, own, title, running } = timerOf(event, now);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  if (!on || !end) return null;
  if (!running) {
    const live = statusOf(event, now) === 'live';
    return <p className={`text-xl font-bold ${live ? 'text-danger' : 'text-text-secondary'} ${className}`}>{live ? 'Happening right now' : own ? 'Time is up' : 'This event has ended'}</p>;
  }
  const left = Math.max(0, Math.floor((end - now) / 1000));
  const parts = [[Math.floor(left / 86400), 'days'], [Math.floor(left / 3600) % 24, 'hours'], [Math.floor(left / 60) % 60, 'minutes'], [left % 60, 'seconds']];
  return (
    <div className={className}>
      {titled && title && <p className="mb-3 font-semibold text-primary">{title}</p>}
      <div role="timer" aria-label={`${title || 'Starts in'}: ${parts[0][0]} days and ${parts[1][0]} hours`} className={`flex w-full [justify-content:inherit] ${size === 'small' ? 'gap-1.5' : 'gap-2 sm:gap-3'}`}>
        {parts.map(([value, label]) => <Digits key={label} value={value} label={label} look={SIZES[size]} />)}
      </div>
    </div>
  );
}
