import { Check, House, Image, Plus, Timer } from 'lucide-react';
import { timerOf } from '@/lib/events';
import { hasContent } from '@/lib/visible';
import { Toggle } from '../ui';
import { BLOCK_TYPES } from './blocks';
import { TimerPlace, placeTimer, showOnHome, timerFields } from './TimerForm';

const USUAL = ['timeline', 'prizes', 'tracks'];
const isEmpty = (b, event) => !hasContent(b, event) && !b.sectionId;

function Part({ on, icon: Icon, note, onClick, children }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${on ? 'border-primary bg-primary/12 text-primary' : 'border-white/15 text-text-secondary hover:border-white/35 hover:text-white'}`}>
      {on ? <Check size={16} /> : <Icon size={16} />} {children}{note && <span className="font-normal opacity-70">({note})</span>}
    </button>
  );
}

/** The parts of an event that are on the home page now, by name. */
export function shownParts(event) {
  const timer = timerFields(event);
  return [
    timer.on && timer.home && 'the timer',
    event.homeCover !== false && 'the cover',
    ...event.blocks.filter((b) => b.onHome && b.visible).map((b) => b.title || BLOCK_TYPES[b.type].name),
  ].filter(Boolean);
}

/** Chooses what the home page shows of an event: its timer, the cover card, and any parts of its page. */
export default function HomePicker({ event, onChange, onAdd }) {
  const setPart = (id, onHome) => onChange({ blocks: event.blocks.map((b) => (b.id === id ? { ...b, onHome, visible: onHome || b.visible } : b)) });
  const missing = onAdd ? USUAL.filter((type) => !event.blocks.some((b) => b.type === type)) : [];
  const timer = timerFields(event);
  const timed = Boolean(timer.on && timer.home);
  return (
    <div className="space-y-5">
      <Toggle label="Show this event on the home page" hint="Until the event is over, the main button at the top of the home page leads to it too." checked={event.onHome} onChange={(onHome) => onChange(showOnHome(event, onHome))} />
      {event.onHome && (
        <div>
          <p className="mb-1 text-sm font-semibold text-white">What to show</p>
          <p className="mb-3 text-[13px] text-text-secondary">Tap the parts visitors should see without opening the event page. The cover card has the date, place and sign-up buttons.</p>
          <div className="flex flex-wrap gap-2">
            <Part on={event.homeCover !== false} icon={Image} onClick={() => onChange({ homeCover: event.homeCover === false })}>Cover card</Part>
            <Part on={timed} icon={Timer} note={!timerOf(event).running && 'not running'} onClick={() => onChange(timed ? { timer: { ...timer, home: '' } } : placeTimer(event, 'events'))}>Timer</Part>
            {event.blocks.map((b) => {
              const { name, icon } = BLOCK_TYPES[b.type];
              const on = b.onHome && b.visible;
              return <Part key={b.id} on={on} icon={icon} note={isEmpty(b, event) && 'empty'} onClick={() => setPart(b.id, !on)}>{b.title || name}</Part>;
            })}
            {missing.map((type) => <button key={type} type="button" onClick={() => onAdd(type)} className="flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-white/25 px-4 text-sm font-semibold text-text-secondary hover:border-primary hover:text-primary"><Plus size={16} /> {BLOCK_TYPES[type].name}</button>)}
          </div>
          {timed && <div className="mt-5 max-w-md"><TimerPlace event={event} onChange={onChange} /></div>}
          {!shownParts(event).length && <p className="mt-4 text-sm text-yellow">Nothing is chosen, so the events section leaves this event out.</p>}
        </div>
      )}
      {event.onHome && !event.published && <p className="flex items-center gap-2 text-sm text-yellow"><House size={16} /> The event is not published yet, so visitors cannot see it on the home page.</p>}
    </div>
  );
}
