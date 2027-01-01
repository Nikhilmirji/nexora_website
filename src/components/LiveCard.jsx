import { useEffect, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useHeld } from '@/lib/touch';

const SPRING = { stiffness: 210, damping: 18, mass: 0.7 };
/** Without a bounce. Below zero the photo and the text would sink behind the card. */
const SETTLE = { stiffness: 210, damping: 27, mass: 0.7 };

/**
 * A card that answers to the visitor. It leans towards the pointer, its parts rise off the surface
 * (give them the class "rise"), and two lights travel round the border.
 * On a touch screen a long press starts all of it. Scrolling past a card never does.
 *
 * Children may be a function. It is told whether the card is awake.
 */
export default function LiveCard({ children, lean = 10, className = '' }) {
  const card = useRef(null);
  const calm = useReducedMotion();
  const x = useMotionValue(0.5);
  const y = useMotionValue(0.5);
  const [awake, events] = useHeld((box, left, top) => {
    const { left: l, top: t, width, height } = box.getBoundingClientRect();
    x.set(Math.min(1, Math.max(0, (left - l) / width)));
    y.set(Math.min(1, Math.max(0, (top - t) / height)));
  }, () => { x.set(0.5); y.set(0.5); });
  const rotateX = useSpring(useTransform(y, [0, 1], [lean, -lean]), SPRING);
  const rotateY = useSpring(useTransform(x, [0, 1], [-lean * 1.25, lean * 1.25]), SPRING);
  const on = useSpring(0, SETTLE);
  const mx = useMotionTemplate`${useTransform(x, (v) => v * 100)}%`;
  const my = useMotionTemplate`${useTransform(y, (v) => v * 100)}%`;

  useEffect(() => { on.set(awake ? 1 : 0); }, [awake, on]);
  useMotionValueEvent(on, 'change', (v) => card.current?.toggleAttribute('data-live', !calm && Math.abs(v) > 0.002));

  return (
    <div className="h-full w-full [perspective:900px]" {...events}>
      <motion.div ref={card} className={`live-card relative h-full ${className}`} style={{ ...(calm ? {} : { rotateX, rotateY }), '--mx': mx, '--my': my, '--on': on }}>
        {typeof children === 'function' ? children(awake) : children}
        <span aria-hidden="true" className="live-shine" />
        <span aria-hidden="true" className="live-ring runs" />
      </motion.div>
    </div>
  );
}

/** Moves the border light (live-ring) of a card to the cursor. The card itself stays still. */
export const lightAt = (card, x, y) => {
  const box = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${((x - box.left) / box.width) * 100}%`);
  card.style.setProperty('--my', `${((y - box.top) / box.height) * 100}%`);
};
export const followLight = (e) => lightAt(e.currentTarget, e.clientX, e.clientY);

const SIGNS = '<>{}[]/;=+*#01';

/** Text that turns from code characters into itself each time its card wakes up. The layout never moves. */
export function Decode({ text, active }) {
  const calm = useReducedMotion();
  const [mix, setMix] = useState(null);

  useEffect(() => {
    if (!active || calm) return;
    const start = performance.now();
    const total = 240 + text.length * 17;
    const timer = setInterval(() => {
      const clear = ((performance.now() - start) / total) * text.length;
      if (clear >= text.length) {
        clearInterval(timer);
        setMix(null);
      } else {
        setMix([...text].map((c, i) => (c === ' ' || i < clear ? c : SIGNS[Math.floor(Math.random() * SIGNS.length)])).join(''));
      }
    }, 34);
    return () => clearInterval(timer);
  }, [active, text, calm]);

  const rolling = active && mix?.length === text.length ? mix.split(' ') : null;
  return text.split(' ').map((word, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span className="relative inline-block max-w-full">
        <span className={rolling ? 'opacity-0' : ''}>{word}</span>
        {rolling && <span aria-hidden="true" className="absolute inset-0 overflow-hidden whitespace-nowrap text-primary">{rolling[i]}</span>}
      </span>
    </span>
  ));
}
