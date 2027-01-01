import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useContent } from '@/lib/content';
import { eventColors, linkTo, statusOf, timerOf } from '@/lib/events';
import { homeEvents } from '@/lib/home';
import { Heading, Reveal } from '@/components/Section';
import { SmartLink } from '@/components/RichText';
import { EventSpotlight } from './EventCard';
import { TimerCard } from './EventTimer';
import EventBlocks from './EventBlocks';

/** Cards that follow each other share one group, so they stand closer together than sections do. */
const grouped = (parts) => parts.reduce((groups, part) => {
  const card = part.kind !== 'block';
  if (card && groups.at(-1)?.[0].kind !== 'block' && groups.length) groups.at(-1).push(part);
  else groups.push([part]);
  return groups;
}, []);

/** The parts of the events that the admin chose for the home page, in the admin's order. Never any others. */
export default function HomeEvents() {
  const { events, home } = useContent();
  const { parts } = homeEvents(events, home);
  // Without its cover card or timer, nothing else would say which event a section belongs to.
  const named = new Set(parts.filter((p) => p.kind !== 'block').map((p) => p.event));

  return (
    <div id="events">
      <div className="shell pt-16"><Heading title={parts.some((p) => statusOf(p.event) !== 'past') ? 'Upcoming Events' : 'Our Events'} /></div>
      {grouped(parts).map(([first, ...rest]) => (first.kind === 'block' ? (
        <div key={first.key} style={eventColors(first.event)}>
          {!named.has(first.event) && <p className="-mb-6 pt-4 text-center"><SmartLink url={linkTo(first.event)} className="inline-flex min-h-11 items-center gap-2 text-lg font-bold text-primary hover:underline">{first.event.name} <ArrowRight size={17} /></SmartLink></p>}
          <EventBlocks event={first.event} blocks={[first.block]} />
        </div>
      ) : (
        <div key={first.key} className="shell space-y-10 pb-16">
          {[first, ...rest].map(({ key, kind, event }) => (
            <Reveal key={key}>{kind === 'timer' ? <TimerCard event={event} /> : <EventSpotlight event={event} timer={!timerOf(event).home} />}</Reveal>
          ))}
        </div>
      )))}
      <div className="pb-16 text-center"><Link to="/events" className="btn btn-ghost">See all events <ArrowRight size={17} /></Link></div>
    </div>
  );
}
