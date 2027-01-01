import { useRef } from 'react';
import { motion, useInView, useScroll, useSpring, useTransform } from 'framer-motion';
import { lightAt } from '@/components/LiveCard';
import { shortDate } from '@/lib/events';
import { useHeld } from '@/lib/touch';
import { lengthText } from '@/lib/schedule';

/** How far down the screen the signal on the line is. A stop is powered once it has come this far up. */
const HEAD = 62;

/** A small clock face. The arc shows which part of the twelve hours a time block takes. */
function Dial({ start, end }) {
  const long = Math.min(end - start, 719) / 720;
  const night = start % 1440 < 360 || start % 1440 >= 1080;
  return (
    <svg viewBox="0 0 40 40" className="slot-dial size-11" aria-hidden="true">
      <circle cx="20" cy="20" r="16" strokeWidth="3" stroke="rgba(255,255,255,0.1)" />
      {[0, 90, 180, 270].map((turn) => <path key={turn} d="M20 8.5v1.6" strokeWidth="1.4" stroke="rgba(255,255,255,0.45)" transform={`rotate(${turn} 20 20)`} />)}
      <g transform={`rotate(${start / 2 - 90} 20 20)`}>
        {long > 0 && <path className="span" pathLength="1" strokeWidth="3" stroke={night ? 'var(--color-primary)' : 'var(--color-yellow)'} d={`M36 20A16 16 0 ${long > 0.5 ? 1 : 0} 1 ${20 + 16 * Math.cos(long * 2 * Math.PI)} ${20 + 16 * Math.sin(long * 2 * Math.PI)}`} />}
        <path d="M20 20h9" strokeWidth="1.8" stroke="#fff" />
      </g>
      <circle cx="20" cy="20" r="1.7" fill="#fff" />
    </svg>
  );
}

function Slot({ slot, left }) {
  const node = useRef(null);
  const on = useInView(node, { margin: `1000000px 0px -${100 - HEAD}% 0px` });
  const Icon = slot.icon;
  const [held, events] = useHeld(lightAt);
  return (
    <li className="slot" data-on={on ? '' : undefined} data-side={left ? 'left' : 'right'}>
      <span ref={node} className="slot-node" aria-hidden="true"><Icon size={20} /></span>
      <svg viewBox="0 0 44 20" preserveAspectRatio="none" className="slot-wire" aria-hidden="true">
        {['base', 'lit', 'pulse'].map((kind) => <path key={kind} className={kind} pathLength="1" vectorEffect="non-scaling-stroke" d="M0 10H12L20 4H30L36 10H44" />)}
      </svg>
      <motion.div
        initial={{ opacity: 0, x: left ? -30 : 30 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className={left ? 'md:col-start-1 md:row-start-1' : 'md:col-start-3 md:row-start-1'}
        {...events}
      >
        <div className="slot-card flex items-center gap-4 p-4 sm:p-5" data-up={held ? '' : undefined}>
          {slot.start !== null && <Dial start={slot.start} end={slot.end} />}
          <div className="min-w-0 flex-1">
            {slot.time && (
              <p className="flex flex-wrap items-baseline gap-x-2.5 font-mono text-[13px] font-semibold text-primary">
                {slot.time}
                {slot.end > slot.start && <span className="font-normal text-text-dim">{lengthText(slot.end - slot.start)}</span>}
              </p>
            )}
            <h4 className="mt-1 text-lg font-bold leading-snug text-white">{slot.title}</h4>
            {slot.details && <p className="mt-1 text-sm leading-relaxed text-text-secondary">{slot.details}</p>}
          </div>
          <span aria-hidden="true" className="live-ring" />
        </div>
      </motion.div>
    </li>
  );
}

/** The flat timeline: one line of a circuit with a signal that follows the scrolling and powers up each stop. */
export default function Blueprint({ slots }) {
  const line = useRef(null);
  const { scrollYProgress } = useScroll({ target: line, offset: [`start ${HEAD}%`, `end ${HEAD}%`] });
  const grow = useSpring(scrollYProgress, { stiffness: 170, damping: 30 });
  const head = useTransform(grow, (v) => `${v * 100}%`);
  const at = 'left-[21px] md:left-1/2 md:-ml-px';

  return (
    <div className="relative mx-auto max-w-4xl">
      <div ref={line} aria-hidden="true" className="absolute inset-y-0 w-full">
        <span className={`absolute inset-y-0 w-0.5 bg-white/10 ${at}`} />
        <motion.span style={{ scaleY: grow }} className={`absolute inset-y-0 w-0.5 origin-top bg-gradient-to-b from-primary to-yellow ${at}`} />
        <motion.span style={{ top: head }} className={`absolute -ml-[5px] -mt-1.5 size-3 rounded-full bg-white shadow-[0_0_10px_2px_var(--color-primary),0_0_28px_6px_var(--color-primary)] md:!-ml-1.5 ${at}`} />
      </div>
      <ol className="slots relative space-y-5 py-10 md:-space-y-7">
        {slots.map((slot, i) => [
          slot.newDay && (
            <li key={`${slot.id}-day`} className={`relative z-10 flex md:justify-center ${i ? 'pb-4 pt-6 md:pb-14 md:pt-16' : 'pb-4 md:pb-14'}`}>
              <motion.h4
                initial={{ opacity: 0, scale: 0.6 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                className="rounded-xl border-2 border-yellow bg-bg-dark px-6 py-2 font-mono text-lg font-bold text-yellow shadow-[0_0_26px_-6px_var(--color-yellow)]"
              >
                {slot.day}{slot.date && <span className="ml-3 border-l border-yellow/40 pl-3 text-sm font-semibold text-white">{shortDate(slot.date)}</span>}
              </motion.h4>
            </li>
          ),
          <Slot key={slot.id} slot={slot} left={i % 2 === 0} />,
        ])}
      </ol>
    </div>
  );
}
