import { ArrowRight, ArrowUpRight, Calendar, MapPin, Trophy } from 'lucide-react';
import { dateLabel, eventColors, linkTo, opensNow, ownSiteOf, statusOf, timerOf } from '@/lib/events';
import Pic from '@/components/Pic';
import { SmartLink } from '@/components/RichText';
import Countdown from './Countdown';
import EventButtons from './EventButtons';

export function StatusChip({ event }) {
  const status = statusOf(event);
  const look = {
    live: ['Live now', 'border-danger/50 bg-danger/15 text-danger'],
    upcoming: ['Upcoming', ''],
    past: ['Completed', 'border-white/20 bg-white/[0.06] text-text-secondary'],
  }[status];
  return <span className={`chip ${look[1]}`}>{status === 'live' && <span className="size-1.5 animate-pulse rounded-full bg-danger" />}{look[0]}</span>;
}

/** Artwork for the event. Without a banner the club logo stands in, so a card is never blank. */
export function EventArt({ event, sizes, className = '' }) {
  if (event.banner) return <Pic image={event.banner} alt={`${event.name} banner`} sizes={sizes} className={`aspect-video w-full object-cover ${className}`} />;
  return (
    <div className={`relative grid aspect-video w-full place-items-center overflow-hidden bg-surface-2 ${className}`} style={{ backgroundImage: `radial-gradient(circle at 50% 40%, ${event.theme.accent}33, transparent 65%)` }}>
      {event.logo
        ? <Pic image={event.logo} alt={`${event.name} logo`} sizes="200px" className="max-h-[62%] w-auto max-w-[62%] !bg-transparent object-contain" />
        : <img src="/assets/logo.png" alt="" width="160" height="160" loading="lazy" className="w-[34%] max-w-40 transition-transform duration-700 group-hover:rotate-6 group-hover:scale-110" />}
    </div>
  );
}

const Facts = ({ event }) => (
  <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-text-secondary">
    <li className="flex items-center gap-2"><Calendar size={16} className="shrink-0 text-primary" /> {dateLabel(event)}</li>
    {event.venue && <li className="flex items-center gap-2"><MapPin size={16} className="shrink-0 text-yellow" /> {event.venue}</li>}
  </ul>
);

export function EventCard({ event }) {
  const winners = event.blocks.some((b) => b.type === 'projects' && b.items.length);
  return (
    <SmartLink url={linkTo(event)} className="edge group block h-full rounded-2xl">
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface">
        <div className="overflow-hidden"><EventArt event={event} sizes="(min-width: 1024px) 400px, (min-width: 640px) 46vw, 92vw" className="transition-transform duration-700 group-hover:scale-[1.03]" /></div>
        <div className="flex flex-1 flex-col p-6">
          <div className="flex flex-wrap gap-2">
            <StatusChip event={event} />
            {winners && <span className="chip border-yellow/40 bg-yellow/10 text-yellow"><Trophy size={12} /> Winners announced</span>}
          </div>
          <h3 className="mt-4 text-2xl font-bold leading-tight text-white transition-colors group-hover:text-primary">{event.name}</h3>
          {event.tagline && <p className="mt-2 text-text-secondary">{event.tagline}</p>}
          <div className="mt-auto pt-5"><Facts event={event} /></div>
        </div>
      </article>
    </SmartLink>
  );
}

/** The large card of an event. `timer` is off where the timer already stands next to it. */
export function EventSpotlight({ event, timer = true }) {
  const status = statusOf(event);
  const { register, final } = opensNow(event);
  return (
    <article className="edge group rounded-[2rem]" style={eventColors(event)}>
      <div className="grid overflow-hidden rounded-[2rem] border border-white/10 bg-surface lg:grid-cols-[1.1fr_1fr]">
        <SmartLink url={linkTo(event)} tabIndex={-1} aria-hidden="true" className="relative flex items-center overflow-hidden bg-surface-2">
          <EventArt event={event} sizes="(min-width: 1024px) 640px, 92vw" />
        </SmartLink>
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <div className="flex flex-wrap gap-2">
            <StatusChip event={event} />
            {event.badges.map((b) => <span key={b} className="chip border-white/20 bg-white/[0.05] text-white">{b}</span>)}
          </div>
          <h3 className="mt-5 text-balance text-3xl font-bold leading-tight text-white sm:text-4xl">{event.name}</h3>
          <p className="mb-6 mt-3 line-clamp-4 leading-relaxed text-text-secondary">{event.summary || event.tagline}</p>
          <Facts event={event} />
          {timer && timerOf(event).running && <Countdown event={event} className="mt-6" />}
          <EventButtons event={event} className="mt-7">
            <SmartLink url={linkTo(event)} className={`btn ${register || final ? 'btn-ghost' : 'btn-primary'}`}>{status === 'past' ? 'See what happened' : 'Open event site'} {ownSiteOf(event) ? <ArrowUpRight size={17} /> : <ArrowRight size={17} />}</SmartLink>
          </EventButtons>
        </div>
      </div>
    </article>
  );
}
