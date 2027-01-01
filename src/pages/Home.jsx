import { Component, Suspense, lazy, startTransition, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import Hero from '@/components/Hero';
import About from '@/components/About';
import { positions } from '@/lib/scroll';
import { touchOnly, whenQuiet } from '@/lib/touch';

const HomeSections = lazy(() => import('./HomeSections'));

// Room to scroll into while the sections are on their way.
const Waiting = ({ ref }) => <div ref={ref} className="min-h-[400svh]" />;

/** If the sections cannot be downloaded, the top of the page stays and the visitor can try again. */
class Guard extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="shell py-24 text-center">
        <p className="text-text-secondary">The rest of the page could not load. Check your connection, then try again.</p>
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-6">Try again</button>
      </div>
    );
  }
}

/**
 * The first screen loads on its own. The sections below it follow when the visitor starts to scroll.
 * On a phone that moment belongs to the finger, so they come a little earlier, once the page is quiet.
 */
export default function Home() {
  const { hash, key } = useLocation();
  const type = useNavigationType();
  const place = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  // Going Back to a place further down needs the page at its full height straight away. So does a
  // link to a section, and the keyboard: Tab, End and Ctrl+F expect everything to be there.
  const [all, setAll] = useState(() => type === 'POP' && positions.get(key) > 0);
  if (hash && !all) setAll(true);

  useEffect(() => {
    if (all) return;
    const start = () => startTransition(() => setScrolled(true));
    const onScroll = () => { if (window.scrollY > 0) start(); };
    const onKey = () => setAll(true);
    // Search engines never scroll. They look at the page on one very tall screen instead.
    const watch = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) start(); }, { rootMargin: '25% 0px' });
    if (place.current) watch.observe(place.current);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    const callOff = touchOnly() ? whenQuiet(start, 700) : () => {};
    return () => {
      callOff();
      watch.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, [all]);

  return (
    <>
      <Hero />
      <About />
      <Guard>
        <Suspense fallback={<Waiting />}>{all || scrolled ? <HomeSections all={all} /> : <Waiting ref={place} />}</Suspense>
      </Guard>
    </>
  );
}
