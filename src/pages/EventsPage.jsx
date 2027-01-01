import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useContent } from '@/lib/content';
import { sortEvents, toDate } from '@/lib/events';
import { Heading, Reveal } from '@/components/Section';
import { EventCard, EventSpotlight } from '@/components/events/EventCard';
import Footer from '@/components/Footer';

export default function EventsPage() {
  const { events } = useContent();
  const { current, past } = sortEvents(events);
  const [year, setYear] = useState('All');

  const yearOf = (e) => String(toDate(e.startAt).getFullYear());
  const years = ['All', ...new Set(past.map(yearOf))];
  const shown = past.filter((e) => year === 'All' || yearOf(e) === year);

  return (
    <>
      <div className="shell min-h-svh pb-24 pt-36">
        <Heading as="h1" title="Nexora Events" intro="Every event has its own site with the schedule, prizes, results and photos." />
        <section aria-label="Upcoming events" className="space-y-10">
          {current.map((e) => <Reveal key={e.id}><EventSpotlight event={e} /></Reveal>)}
          {!current.length && (
            <Reveal className="mx-auto max-w-2xl rounded-2xl border border-dashed border-white/20 px-6 py-10 text-center">
              <h2 className="text-xl font-bold text-white">Nothing on the calendar yet</h2>
              <p className="mt-2 text-text-secondary">The next event will show up here as soon as it is announced.</p>
            </Reveal>
          )}
        </section>

        {past.length > 0 && (
          <section className="mt-24">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-3xl font-bold text-white">Past events</h2>
              {years.length > 2 && (
                <div role="group" aria-label="Filter by year" className="flex flex-wrap gap-2">
                  {years.map((y) => (
                    <button key={y} type="button" aria-pressed={y === year} onClick={() => setYear(y)} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition-colors ${y === year ? 'border-primary bg-primary text-[#02093d]' : 'border-white/15 text-text-secondary hover:text-white'}`}>{y}</button>
                  ))}
                </div>
              )}
            </div>
            <motion.div layout className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {shown.map((e) => (
                  <motion.div key={e.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}>
                    <EventCard event={e} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </section>
        )}
      </div>
      <Footer />
    </>
  );
}
