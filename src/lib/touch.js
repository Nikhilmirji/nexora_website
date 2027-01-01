import { useEffect, useRef, useState } from 'react';

/** Phones and tablets: a finger, and no cursor that could hover. */
export const touchOnly = () => window.matchMedia('(hover: none)').matches;

let movedAt = -1000;
let finger = false;
if (typeof window !== 'undefined') {
  const listen = (name, task) => window.addEventListener(name, task, { passive: true, capture: true });
  let rest = 0;
  const settle = () => {
    if (isScrolling()) { rest = setTimeout(settle, 60); return; }
    rest = 0;
    document.documentElement.removeAttribute('data-moving');
  };
  listen('scroll', () => {
    movedAt = performance.now();
    // For index.css: the small endless animations pause meanwhile.
    if (rest || !touchOnly()) return;
    document.documentElement.setAttribute('data-moving', '');
    rest = setTimeout(settle, 180);
  });
  listen('touchstart', () => { finger = true; });
  for (const name of ['touchend', 'touchcancel']) listen(name, (e) => { finger = e.touches.length > 0; });
}
/** While the page moves, decoration rests, so the phone has all its strength for the scrolling. */
export const isScrolling = () => performance.now() - movedAt < 160;

/** Does a larger piece of work once the page has loaded and no finger moves it. Returns how to call it off. */
export function whenQuiet(task, wait) {
  let timer = setTimeout(function look() {
    if (finger || isScrolling() || document.readyState !== 'complete') timer = setTimeout(look, 120);
    else task();
  }, wait);
  return () => clearTimeout(timer);
}

const WAIT = 320;
const SLIP = 10;
const LINGER = 450;

/**
 * Whether a card is held: the cursor is on it, the keyboard is on it, or a finger has rested on it for
 * a moment (a long press). Scrolling past a card never counts. Spread `events` on a box that does not
 * move itself. `follow` is told where the pointer is, and `settle` that the card was let go.
 */
export function useHeld(follow, settle) {
  const [held, setHeld] = useState(false);
  const press = useRef({ timer: 0, x: 0, y: 0, down: false, on: false });
  useEffect(() => {
    const now = press.current;
    return () => clearTimeout(now.timer);
  }, []);

  const start = (card, x, y) => {
    clearTimeout(press.current.timer);
    follow?.(card, x, y);
    setHeld(true);
  };
  const rest = () => {
    clearTimeout(press.current.timer);
    Object.assign(press.current, { down: false, on: false });
    setHeld(false);
    settle?.();
  };
  const isMouse = (e) => e.pointerType === 'mouse';

  const events = {
    onPointerEnter: (e) => isMouse(e) && start(e.currentTarget, e.clientX, e.clientY),
    onPointerLeave: (e) => isMouse(e) && rest(),
    onPointerDown: (e) => {
      // A long press on a link belongs to the phone's own menu.
      if (isMouse(e) || !e.isPrimary || e.target.closest('a, button')) return;
      const now = press.current;
      const card = e.currentTarget;
      clearTimeout(now.timer);
      Object.assign(now, { x: e.clientX, y: e.clientY, down: true });
      now.timer = setTimeout(() => { now.on = true; start(card, now.x, now.y); }, WAIT);
    },
    onPointerMove: (e) => {
      const now = press.current;
      if (isMouse(e) || now.on) follow?.(e.currentTarget, e.clientX, e.clientY);
      else if (now.down && Math.hypot(e.clientX - now.x, e.clientY - now.y) > SLIP) clearTimeout(now.timer);
    },
    onPointerUp: (e) => {
      if (isMouse(e)) return;
      press.current.down = false;
      clearTimeout(press.current.timer);
      press.current.timer = setTimeout(rest, LINGER);
    },
    // The browser sends this when the finger starts to scroll.
    onPointerCancel: rest,
    // Or the phone would offer to save the photo.
    onContextMenu: (e) => press.current.down && e.preventDefault(),
    onFocus: (e) => e.target.matches(':focus-visible') && setHeld(true),
    onBlur: (e) => !e.currentTarget.matches(':hover') && rest(),
  };
  return [held, events];
}
