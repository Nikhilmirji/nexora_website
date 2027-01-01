import { timerOf } from '@/lib/events';
import Countdown from '@/components/events/Countdown';
import { Input, Select, Toggle } from '../ui';

/** The timer of an event with every field filled in. Events from before there were timers have none yet. */
export const timerFields = (event) => ({ on: true, endAt: '', title: '', home: '', ...event.timer });

const hasSections = (event) => event.blocks.some((b) => b.onHome && b.visible);

/** Puts an event on the home page or takes it off. It never comes back with nothing to show. */
export function showOnHome(event, onHome) {
  const timer = timerFields(event);
  const empty = event.homeCover === false && !hasSections(event) && !(timer.on && timer.home);
  return { onHome, ...(onHome && empty ? { homeCover: true } : {}) };
}

/** Puts the timer on the home page or takes it off. An event that was not there yet brings only its timer. */
export function placeTimer(event, home) {
  const timer = { ...timerFields(event), home, ...(home ? { on: true } : {}) };
  if (home && !event.onHome) return { timer, onHome: true, homeCover: false, blocks: event.blocks.map((b) => ({ ...b, onHome: false })) };
  if (!home && event.homeCover === false && !hasSections(event)) return { timer, onHome: false, homeCover: true };
  return { timer };
}

export function TimerPlace({ event, onChange }) {
  return (
    <Select label="Timer on the home page" value={event.onHome ? timerFields(event).home : ''} onChange={(home) => onChange(placeTimer(event, home))} hint="In the events section you can move it above or below the other parts, with Arrange home page.">
      <option value="">{event.onHome && event.homeCover !== false ? 'Only inside the cover card' : 'Not on the home page'}</option>
      <option value="events">Large, in the events section</option>
      <option value="top">On the first screen, under the buttons</option>
    </Select>
  );
}

const withTime = (value) => (value?.length === 10 ? `${value}T00:00` : value);

/** Everything about the timer of an event. Used while creating an event and while editing one. */
export default function TimerForm({ event, onChange }) {
  const timer = timerFields(event);
  const { end, running } = timerOf(event);
  const set = (change) => onChange({ timer: { ...timer, ...change } });
  const hint = !end ? 'Pick a moment here, or give the event a start date. Until then no timer is shown.'
    : !running ? <span className="text-yellow">{timer.endAt ? 'This moment has passed, so visitors do not see the timer.' : 'The event has started, so the timer is over. Pick a later moment to show it again.'}</span>
      : timer.endAt ? 'The timer disappears after this moment.' : 'Empty, so it counts down to the start of the event.';
  return (
    <div className="space-y-5">
      <Toggle label="Show a timer" hint="Days, hours, minutes and seconds that count down, on the page of the event." checked={timer.on} onChange={(on) => set({ on })} />
      {timer.on && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Input label="Timer ends" type="datetime-local" value={withTime(timer.endAt)} onChange={(endAt) => set({ endAt })} hint={hint} />
              {timer.endAt && event.startAt && <button type="button" className="min-h-9 text-[13px] font-semibold text-primary hover:underline" onClick={() => set({ endAt: '' })}>Count down to the start of the event instead</button>}
            </div>
            <Input label="Words above the timer" value={timer.title} onChange={(title) => set({ title })} placeholder={timer.endAt ? 'Registration closes in' : 'Starts in'} maxLength={60} />
          </div>
          <TimerPlace event={event} onChange={onChange} />
          {running && (
            <div aria-label="Preview of the timer" role="group" className="rounded-xl border border-white/10 bg-white/[0.025] px-3 py-5 text-center">
              <Countdown key={timer.endAt || event.startAt} event={event} className="justify-center" />
            </div>
          )}
        </>
      )}
    </div>
  );
}
