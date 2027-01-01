import { ArrowRight, ArrowUpRight, Calendar, MapPin } from 'lucide-react';
import { dateLabel, eventColors, linkTo, opensNow, ownSiteOf, timerOf } from '@/lib/events';
import { SmartLink } from '@/components/RichText';
import Countdown from './Countdown';
import EventButtons from './EventButtons';

/** The timer of an event as a card of its own, for the events section of the home page. */
export function TimerCard({ event }) {
  const { register, final } = opensNow(event);
  return (
    <article className="edge rounded-[2rem]" style={eventColors(event)}>
      <div className="flex flex-col items-center rounded-[2rem] border border-white/10 bg-surface px-4 py-9 text-center sm:px-10 sm:py-12" style={{ backgroundImage: `radial-gradient(ellipse at 50% 0%, ${event.theme.accent}24, transparent 62%)` }}>
        <h3 className="text-balance text-2xl font-bold leading-tight text-white sm:text-4xl">{event.name}</h3>
        <p className="mt-2 text-lg font-semibold text-primary sm:text-xl">{timerOf(event).title || 'Starts in'}</p>
        <Countdown event={event} size="big" titled={false} className="mt-7 w-full justify-center" />
        <ul className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-text-secondary">
          <li className="flex items-center gap-2"><Calendar size={16} className="shrink-0 text-primary" /> {dateLabel(event)}</li>
          {event.venue && <li className="flex items-center gap-2"><MapPin size={16} className="shrink-0 text-yellow" /> {event.venue}</li>}
        </ul>
        <EventButtons event={event} className="mt-7 justify-center">
          <SmartLink url={linkTo(event)} className={`btn ${register || final ? 'btn-ghost' : 'btn-primary'}`}>Open event site {ownSiteOf(event) ? <ArrowUpRight size={17} /> : <ArrowRight size={17} />}</SmartLink>
        </EventButtons>
      </div>
    </article>
  );
}

/** The same timer in one line, for the first screen. */
export const TimerStrip = ({ event }) => (
  <SmartLink url={linkTo(event)} className="group flex max-w-[calc(100vw-2rem)] flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-2xl border border-primary/30 bg-surface/90 px-4 py-3 transition-colors hover:border-primary sm:px-5" style={eventColors(event)}>
    <span className="text-center sm:text-left">
      <b className="block max-w-64 truncate text-white transition-colors group-hover:text-primary">{event.name}</b>
      <span className="block text-sm text-primary">{timerOf(event).title || 'Starts in'}</span>
    </span>
    <Countdown event={event} size="small" titled={false} />
  </SmartLink>
);
