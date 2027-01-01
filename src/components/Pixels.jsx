import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

const GAP = 6;
const MIN = 0.5;
const COLORS = ['rgba(0, 240, 255, 0.53)', 'rgba(0, 160, 170, 0.53)', 'rgba(255, 255, 255, 0.33)'];
const between = (a, b) => a + Math.random() * (b - a);

/** Kept by colour, so the brush changes only a few times for each picture. */
function makeDots(width, height) {
  const groups = COLORS.map((color) => ({ color, dots: [] }));
  for (let x = 0; x < width; x += GAP) {
    for (let y = 0; y < height; y += GAP) {
      groups[Math.floor(Math.random() * groups.length)].dots.push({
        x, y, size: 0, waited: 0, full: false, shrinking: false,
        delay: Math.hypot(x - width / 2, y - height / 2),
        haste: Math.random() * 4 + (width + height) * 0.01,
        grow: Math.random() * 0.4,
        max: between(MIN, 2),
        speed: between(0.1, 0.9) * 0.04,
      });
    }
  }
  return groups;
}

/** One step of one dot. `t` is the time since the last step, in sixtieths of a second. */
function step(dot, awake, t) {
  if (!awake) {
    dot.waited = 0;
    dot.full = false;
    dot.size = Math.max(0, dot.size - 0.1 * t);
  } else if (dot.waited <= dot.delay) {
    dot.waited += dot.haste * t;
  } else if (!dot.full) {
    dot.size += dot.grow * t;
    dot.full = dot.size >= dot.max;
  } else {
    if (dot.size >= dot.max) dot.shrinking = true;
    else if (dot.size <= MIN) dot.shrinking = false;
    dot.size += (dot.shrinking ? -dot.speed : dot.speed) * t;
  }
}

/**
 * The background of a card while it is awake: small lights that spread from its middle and shimmer.
 * Goes first inside a card with "relative". What comes after it needs "relative" too, to be on top.
 */
export default function Pixels({ awake }) {
  const canvas = useRef(null);
  const field = useRef(null);
  const calm = useReducedMotion();

  useEffect(() => {
    if (!awake && !field.current) return;
    const node = canvas.current;
    const brush = node.getContext('2d');
    const { clientWidth: width, clientHeight: height } = node;
    if (awake && (field.current?.width !== width || field.current.height !== height)) {
      const sharp = Math.min(2, window.devicePixelRatio || 1);
      node.width = width * sharp;
      node.height = height * sharp;
      brush.scale(sharp, sharp);
      field.current = { width, height, groups: makeDots(width, height) };
    }
    const { groups } = field.current;
    let frame = 0;
    let before = performance.now();

    const draw = (now) => {
      // Without motion the lights are simply there, or not.
      const t = calm ? 1000 : Math.min(4, (now - before) / (1000 / 60));
      before = now;
      let left = false;
      brush.clearRect(0, 0, width, height);
      for (const { color, dots } of groups) {
        brush.fillStyle = color;
        for (const dot of dots) {
          step(dot, awake, t);
          if (calm && awake) dot.size = dot.max;
          if (dot.size <= 0) continue;
          left = true;
          brush.fillRect(dot.x + 1 - dot.size / 2, dot.y + 1 - dot.size / 2, dot.size, dot.size);
        }
      }
      if (!calm && (awake || left)) frame = requestAnimationFrame(draw);
      else if (!awake) field.current = null;
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [awake, calm]);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full rounded-[inherit]" />;
}
