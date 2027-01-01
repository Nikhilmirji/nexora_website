import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Calendar, MapPin } from 'lucide-react';
import { useContent } from '@/lib/content';
import { dateLabel, eventColors, ownSiteOf, statusOf, timerOf } from '@/lib/events';
import { hasContent } from '@/lib/visible';
import Pic from '@/components/Pic';
import Footer from '@/components/Footer';
import AboutClub from '@/components/events/AboutClub';
import Countdown from '@/components/events/Countdown';
import { StatusChip } from '@/components/events/EventCard';
import EventButtons from '@/components/events/EventButtons';
import EventBlocks from '@/components/events/EventBlocks';
import NotFound from '@/components/NotFound';

function EventHero({ event }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const drift = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const { layout } = event.theme;
  // A timer with its own end is gone once it is over. The other one says that the event is on.
  const timer = timerOf(event);
  const timed = timer.running || (timer.on && !timer.own && statusOf(event) === 'live');
  const centered = layout !== 'split';
  const art = event.banner || event.logo;

  const copy = (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className={centered ? 'flex flex-col items-center text-center' : ''}>
      {layout === 'center' && event.logo && <Pic image={event.logo} alt={`${event.name} logo`} eager sizes="220px" className="mb-7 h-auto max-h-44 w-auto max-w-[220px] !bg-transparent object-contain" />}
      <Link to={event.showClub === false ? '/' : '#about-nexora'} className="mb-6 inline-flex min-h-11 items-center gap-2.5 text-sm font-semibold text-text-secondary transition-colors hover:text-primary">
        <img src="/assets/logo.png" alt="" width="30" height="30" className="size-[30px]" /> An event by Nexora, NMIT
      </Link>
      <div className="flex flex-wrap gap-2">
        <StatusChip event={event} />
        {event.badges.map((b) => <span key={b} className="chip border-white/20 bg-white/[0.06] text-white">{b}</span>)}
      </div>
      <h1 className="mt-6 text-balance font-black leading-[1.02] text-white" style={{ fontSize: centered ? 'clamp(2.6rem, 9vw, 7rem)' : 'clamp(2.4rem, 6vw, 5rem)', textShadow: `0 0 34px ${event.theme.accent}66` }}>
        {event.name}
      </h1>
      {event.tagline && <p className="mt-4 text-xl text-primary sm:text-2xl">{event.tagline}</p>}
      {event.summary && <p className="mt-5 max-w-2xl text-pretty leading-relaxed text-text-secondary sm:text-lg">{event.summary}</p>}
      <ul className={`mt-7 flex flex-wrap gap-x-7 gap-y-3 text-white ${centered ? 'justify-center' : ''}`}>
        <li className="flex items-center gap-2.5"><Calendar size={19} className="text-primary" /> {dateLabel(event)}</li>
        {event.venue && <li className="flex items-center gap-2.5"><MapPin size={19} className="text-yellow" /> {event.venue}</li>}
      </ul>
      {timed && <Countdown event={event} className={`mt-9 w-full ${centered ? 'justify-center' : ''}`} />}
      <EventButtons event={event} className={`mt-9 [&_.btn]:px-8 [&_.btn]:text-base ${centered ? 'justify-center text-center' : ''}`} />
    </motion.div>
  );

  if (layout === 'banner' && event.banner) {
    return (
      <header ref={ref} className="relative">
        <div className="overflow-hidden [mask-image:linear-gradient(#000_70%,transparent)]">
          <motion.div style={{ y: drift }}><Pic image={event.banner} alt={`${event.name} banner`} eager sizes="100vw" className="h-auto max-h-none w-full" /></motion.div>
        </div>
        <div className="shell relative -mt-6 pb-10 md:-mt-16">{copy}</div>
      </header>
    );
  }
  return (
    <header ref={ref} className={`shell flex min-h-svh items-center pb-16 pt-44 sm:pt-32 ${centered ? 'justify-center' : ''}`}>
      {centered ? (
        <div>
          {copy}
          {event.banner && <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.8 }} className="mx-auto mt-14 max-w-5xl"><Pic image={event.banner} alt={`${event.name} banner`} sizes="(min-width: 1024px) 1024px, 92vw" className="h-auto w-full rounded-3xl border border-white/10" /></motion.div>}
        </div>
      ) : (
        <div className="grid w-full items-center gap-12 lg:grid-cols-2">
          {copy}
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.15 }}>
            {art
              ? <Pic image={art} alt={`${event.name} artwork`} eager sizes="(min-width: 1024px) 600px, 92vw" className="mx-auto h-auto max-h-[70svh] w-auto max-w-full rounded-3xl !bg-transparent" />
              : <img src="/assets/logo.png" alt="" width="420" height="420" className="mx-auto w-full max-w-[380px]" />}
          </motion.div>
        </div>
      )}
    </header>
  );
}

/** For an event with a website of its own. Old links to its page here lead on to it. */
function OwnSite({ event, preview }) {
  const site = ownSiteOf(event);
  useEffect(() => {
    if (preview) return;
    const timer = setTimeout(() => window.location.replace(site), 700);
    return () => clearTimeout(timer);
  }, [site, preview]);
  return (
    <section className="shell grid min-h-svh place-items-center py-32 text-center" style={eventColors(event)}>
      <div>
        <img src="/assets/logo.png" alt="" width="120" height="120" className="mx-auto" />
        <h1 className="mt-6 text-balance text-4xl font-bold leading-tight text-white sm:text-6xl">{event.name}</h1>
        <p className="mt-4 text-lg text-text-secondary">{preview ? 'Visitors go straight on to the website of this event.' : 'Taking you to the website of this event.'}</p>
        <a href={site} className="btn btn-primary mt-8">Open {new URL(site).host} <ArrowUpRight size={18} /></a>
      </div>
    </section>
  );
}

export default function EventSite() {
  const { events, gallery, preview } = useContent();
  const { pathname } = useLocation();
  const slug = decodeURIComponent(pathname).replace(/^\/|\/$/g, '');
  const event = events.find((e) => e.slug === slug);
  if (!event) return <NotFound />;
  if (ownSiteOf(event)) return <OwnSite event={event} preview={preview} />;

  const club = event.showClub !== false;

  const sections = event.blocks.filter((b) => b.title && hasContent(b, event, gallery));
  return (
    <div key={event.id} className="relative" style={eventColors(event)}>
      <Link to="/events" className="absolute left-0 top-24 z-20 ml-[clamp(1.25rem,4vw,3rem)] inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-text-secondary transition-colors hover:text-primary"><ArrowLeft size={17} /> All events</Link>
      <EventHero event={event} />
      {sections.length > 1 && (
        <nav aria-label={`${event.name} sections`} className="event-menu sticky top-[84px] z-40 mx-auto w-fit max-w-[calc(100vw-2rem)]">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-[rgba(8,8,28,0.92)] p-1.5 max-xl:pr-10 max-xl:[mask-image:linear-gradient(90deg,#000_88%,transparent)]">
            <li>
              <Link to="/" aria-label="Nexora home page" className="flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold text-primary hover:bg-white/[0.07]"><ArrowLeft size={15} /> Nexora</Link>
            </li>
            {sections.map((b) => (
              <li key={b.id}><Link to={`#${b.id}`} className="flex min-h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold text-text-secondary hover:bg-white/[0.07] hover:text-white">{b.title}</Link></li>
            ))}
            {club && <li><Link to="#about-nexora" className="flex min-h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold text-text-secondary hover:bg-white/[0.07] hover:text-white">About us</Link></li>}
          </ul>
        </nav>
      )}
      <EventBlocks event={event} blocks={event.blocks} />
      {club ? <AboutClub /> : (
        <div className="shell flex flex-wrap justify-center gap-3 pb-24 pt-10">
          <Link to="/" className="btn btn-primary">Visit the Nexora website</Link>
          <Link to="/events" className="btn btn-ghost">All Nexora events</Link>
        </div>
      )}
      <Footer />
    </div>
  );
}
