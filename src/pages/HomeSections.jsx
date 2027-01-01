import { Fragment, startTransition, useEffect, useRef, useState } from 'react';
import Highlights from '@/components/Highlights';
import HomeEvents from '@/components/events/HomeEvents';
import HomeBlog from '@/components/blog/HomeBlog';
import Faculty from '@/components/Faculty';
import CoreTeam from '@/components/team/CoreTeam';
import Sponsors from '@/components/Sponsors';
import FAQs from '@/components/FAQs';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';
import { Heading } from '@/components/Section';
import { useContent } from '@/lib/content';
import { homeEvents, homeSections } from '@/lib/home';
import { touchOnly, whenQuiet } from '@/lib/touch';

const Team = () => (
  <div id="team">
    <Faculty />
    <section className="quiet-circuit py-16">
      <div className="shell">
        <Heading title="Core Team" />
        <CoreTeam />
      </div>
    </section>
  </div>
);

/** Holds a section's place. Its name is there already, for menu highlights and for screen readers. */
function Place({ id, title, height, onNear }) {
  const place = useRef(null);

  useEffect(() => {
    const watch = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) onNear(); }, { rootMargin: '150% 0px' });
    watch.observe(place.current);
    return () => watch.disconnect();
  });

  return <div ref={place} id={id} style={{ height }}><h2 className="sr-only">{title}</h2></div>;
}

/**
 * Everything on the home page below About, downloaded when the visitor starts to scroll. Each section
 * is built when they are about one and a half screens away from it. On a phone the next one is already
 * built whenever the page rests, because building one while a finger moves the page makes it stutter.
 */
export default function HomeSections({ all }) {
  const { gallery, events, posts, faqs, home } = useContent();
  const [built, setBuilt] = useState(0);

  // Each with its name and the rough height that is kept free for it.
  const known = {
    gallery: gallery.some((s) => s.photos.some((p) => p.featured)) && ['Events & Highlights', 640, <Highlights />],
    events: homeEvents(events, home).parts.length > 0 && ['Events', 1600, <HomeEvents />],
    blog: posts.some((p) => p.onHome) && ['From the Blog', 860, <HomeBlog />],
    team: ['Team', 2600, <Team />],
    sponsors: ['Our Sponsors', 520, <Sponsors />],
    faqs: faqs.length > 0 && ['FAQs', 680, <FAQs />],
    contact: ['Contact Us', 900, <><Contact /><Footer /></>],
  };
  const sections = homeSections(home).filter((id) => known[id]).map((id) => [id, ...known[id]]);

  const ready = all || built >= sections.length;
  useEffect(() => {
    if (ready || !touchOnly()) return;
    return whenQuiet(() => startTransition(() => setBuilt(built + 1)), 200);
  }, [ready, built]);

  // A section is never built before the ones above it, so the page does not jump when scrolling up.
  return sections.map(([id, title, height, section], i) => (
    <Fragment key={id}>
      {all || i < built ? section : <Place id={id} title={title} height={height} onNear={() => startTransition(() => setBuilt((n) => Math.max(n, i + 1)))} />}
    </Fragment>
  ));
}
