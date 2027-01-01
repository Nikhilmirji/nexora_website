import { Component, Suspense, lazy, useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { ReactLenis, useLenis } from 'lenis/react';
import { useContent } from '@/lib/content';
import { statusOf } from '@/lib/events';
import { positions } from '@/lib/scroll';
import { touchOnly } from '@/lib/touch';
import usePageSeo from '@/lib/usePageSeo';
import Navbar from './Navbar';
import PreviewBar from './PreviewBar';

// The background follows after the page itself. If it cannot be downloaded, the page works without it.
const decor = (load) => lazy(() => load().catch(() => ({ default: () => null })));
const LivingCircuit = decor(() => import('./LivingCircuit'));

/** Decoration must never take a page down. If it breaks, the plain dark background stays. */
class Background extends Component {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    return !this.state.broken && <Suspense fallback={null}>{this.props.children}</Suspense>;
  }
}

/**
 * Phones scroll by themselves, but Lenis asks to be told of every touch before the page may move, and
 * the phone waits for its answer. Here it is only told when a finger comes down, so a glide to another
 * part of the page stops, and nobody waits.
 */
function FreeTouch() {
  const lenis = useLenis();
  useEffect(() => {
    const own = lenis?.virtualScroll;
    if (!own?.onTouchStart || !touchOnly()) return;
    for (const [name, listener] of [['touchstart', own.onTouchStart], ['touchmove', own.onTouchMove], ['touchend', own.onTouchEnd]]) {
      own.element.removeEventListener(name, listener, { passive: false });
    }
    const down = (e) => { if (!lenis.isStopped && !lenis.isLocked) own.onTouchStart(e); };
    own.element.addEventListener('touchstart', down, { passive: true });
    return () => own.element.removeEventListener('touchstart', down);
  }, [lenis]);
  return null;
}

/** New pages open at the top, "#section" links glide there, and Back returns to where you were. */
function ScrollManager() {
  const { pathname, hash, key, state } = useLocation();
  const type = useNavigationType();
  const lenis = useLenis();
  const first = useRef(true);

  useEffect(() => { window.history.scrollRestoration = 'manual'; }, []);

  // A layout effect, because this has to be read before the next page is in place: if that one is
  // shorter, the browser has already moved the visitor up.
  useLayoutEffect(() => () => { positions.set(key, window.scrollY); }, [key]);

  useEffect(() => {
    if (!lenis || state?.keepScroll) return;
    const initial = first.current;
    first.current = false;
    const go = (to, options) => {
      // Lenis still has the height of the page before, and would stop where that one ended.
      lenis.resize();
      lenis.scrollTo(to, { force: true, ...options });
    };
    if (hash) {
      let tries = 0;
      const seek = () => {
        const target = document.getElementById(hash.slice(1));
        if (target) go(target, { offset: -70, immediate: initial });
        else if (tries++ < 200) timer = setTimeout(seek, 60);
      };
      let timer = setTimeout(seek, initial ? 250 : 0);
      return () => clearTimeout(timer);
    }
    const saved = type === 'POP' ? positions.get(key) : 0;
    const timer = setTimeout(() => go(saved || 0, { immediate: true }), saved ? 80 : 0);
    return () => clearTimeout(timer);
  }, [lenis, pathname, hash, key, type, state]);

  return null;
}

export default function SiteLayout({ children }) {
  const { settings, events, preview } = useContent();
  const { pathname } = useLocation();
  usePageSeo(pathname);
  const event = events.find((e) => `/${e.slug}` === decodeURIComponent(pathname).replace(/\/$/, ''));
  const effect = event ? event.theme.effect : 'circuit';
  const accent = event?.theme.accent ?? '#00f0ff';
  const second = event?.theme.second ?? '#facc15';
  const live = events.some((e) => statusOf(e) === 'live');

  return (
    <ReactLenis root options={{ lerp: 0.12, smoothWheel: true, prevent: (node) => node.closest?.('[data-lenis-prevent]') }}>
      <ScrollManager />
      <FreeTouch />
      <div className={`relative min-h-svh w-full bg-bg-dark ${preview ? 'pb-14' : ''}`}>
        <div className="pointer-events-none fixed inset-0 z-0">
          {effect !== 'none' && settings.interactive && (
            <Background>
              <LivingCircuit cool={accent} warm={second} home={pathname === '/'} />
            </Background>
          )}
        </div>
        <div className="relative z-10 w-full">
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-black">
            Skip to content
          </a>
          <Navbar liveNow={live} />
          <main id="main" className="w-full">{children}</main>
        </div>
      </div>
      {preview && <PreviewBar />}
    </ReactLenis>
  );
}
