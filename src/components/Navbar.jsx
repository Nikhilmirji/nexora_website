import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent } from '@/lib/content';

const ITEMS = [
  { id: 'home', label: 'Home', to: '/' },
  { id: 'about', label: 'About', to: '/#about' },
  { id: 'events', label: 'Events', to: '/events' },
  { id: 'blog', label: 'Blog', to: '/blog' },
  { id: 'team', label: 'Team', to: '/team' },
  { id: 'gallery', label: 'Gallery', to: '/gallery' },
  { id: 'sponsors', label: 'Sponsors', to: '/sponsors' },
  { id: 'faqs', label: 'FAQs', to: '/#faqs' },
  { id: 'contact', label: 'Contact', to: '/#contact' },
];

function useActive(navItems) {
  const { pathname } = useLocation();
  const [section, setSection] = useState('home');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let queued = false;
    const read = () => {
      queued = false;
      setScrolled(window.scrollY > 50);
      if (pathname !== '/') return;
      const line = window.innerHeight * 0.35;
      let current = 'home';
      for (const { id } of navItems) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) {
          const best = document.getElementById(current);
          if (!best || el.getBoundingClientRect().top >= best.getBoundingClientRect().top) current = id;
        }
      }
      setSection(current);
    };
    const onScroll = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(read);
      }
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname, navItems]);

  const page = navItems.find((item) => item.to !== '/' && !item.to.includes('#') && pathname.startsWith(item.to));
  return { scrolled, active: pathname === '/' ? section : page?.id };
}

const Wordmark = () => (
  <span className="text-sm font-bold tracking-[0.15em] text-primary">
    NE<span className="text-yellow">X</span>ORA
  </span>
);

const LiveDot = () => (
  <span className="relative ml-1.5 inline-flex size-2" title="An event is live now">
    <span className="absolute inset-0 animate-ping rounded-full bg-danger" />
    <span className="relative size-2 rounded-full bg-danger" />
  </span>
);

export default function Navbar({ liveNow }) {
  const { posts, gallery, faqs } = useContent();
  // A tab stays away while there is nothing behind it: no published post or album, no question.
  const navItems = useMemo(() => {
    const filled = { blog: posts.length > 0, gallery: gallery.length > 0, faqs: faqs.length > 0 };
    return ITEMS.filter((item) => filled[item.id] ?? true);
  }, [posts, gallery, faqs]);
  const { active, scrolled } = useActive(navItems);
  const { pathname } = useLocation();
  const [openOn, setOpenOn] = useState(null);
  // The menu belongs to the page it was opened on, so changing page closes it.
  const open = openOn === pathname;
  const close = () => setOpenOn(null);

  return (
    <>
      <motion.nav
        aria-label="Main"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="fixed inset-x-0 top-5 z-50 mx-auto hidden w-fit lg:block"
      >
        <div className={`flex items-center gap-1 rounded-full border px-3 py-2 backdrop-blur-2xl transition-all duration-500 ${
          scrolled
            ? 'border-white/[0.08] bg-[rgba(8,8,28,0.85)] shadow-[0_8px_32px_rgba(0,0,0,0.4)]'
            : 'border-white/[0.06] bg-[rgba(8,8,28,0.5)]'
        }`}
        >
          <Link to="/" className="flex items-center gap-1 rounded-full pr-4 transition-colors hover:bg-white/[0.06]" aria-label="Nexora home">
            <img src="/assets/logo.png" alt="" width="40" height="40" className="size-10 rounded-full" />
            <Wordmark />
          </Link>
          <span className="mx-2 h-7 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent" />
          {navItems.map((item) => (
            <Link
              key={item.id}
              to={item.to}
              aria-current={active === item.id ? 'page' : undefined}
              className={`nav-item relative rounded-full px-3 py-2.5 text-[13px] font-semibold tracking-wide transition-colors duration-300 xl:px-5 ${
                active === item.id ? 'text-primary' : 'text-[#94a0b4] hover:text-white'
              }`}
            >
              {active === item.id && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-primary/[0.12] shadow-[0_0_16px_rgba(0,240,255,0.15)]"
                  transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                />
              )}
              <span className="relative flex items-center">{item.label}{item.id === 'events' && liveNow && <LiveDot />}</span>
            </Link>
          ))}
        </div>
      </motion.nav>

      <motion.nav
        aria-label="Main"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="fixed inset-x-4 top-4 z-50 lg:hidden"
      >
        <div className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 menu-bar backdrop-blur-2xl transition-colors duration-500 ${
          scrolled || open ? 'border-white/[0.08] bg-[rgba(8,8,28,0.9)]' : 'border-white/[0.06] bg-[rgba(8,8,28,0.5)]'
        }`}
        >
          <Link to="/" onClick={close} className="flex items-center gap-2" aria-label="Nexora home">
            <img src="/assets/logo.png" alt="" width="36" height="36" className="size-9" />
            <Wordmark />
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="relative grid size-11 place-items-center rounded-xl transition-colors hover:bg-white/[0.06]"
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            <span className={`absolute h-0.5 w-5 rounded-full bg-white transition-all duration-300 ${open ? 'rotate-45' : '-translate-y-1.5'}`} />
            <span className={`absolute h-0.5 w-5 rounded-full bg-white transition-all duration-300 ${open ? 'scale-0 opacity-0' : ''}`} />
            <span className={`absolute h-0.5 w-5 rounded-full bg-white transition-all duration-300 ${open ? '-rotate-45' : 'translate-y-1.5'}`} />
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="mt-2 grid grid-cols-2 gap-1 rounded-2xl border border-white/[0.08] bg-[rgba(8,8,28,0.97)] p-3"
            >
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  onClick={close}
                  aria-current={active === item.id ? 'page' : undefined}
                  className={`flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold transition-colors ${
                    active === item.id ? 'bg-primary/10 text-primary' : 'text-[#a3aec0] hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {item.label}{item.id === 'events' && liveNow && <LiveDot />}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </>
  );
}
