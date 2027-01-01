import { useState } from 'react';
import { ArrowDown, ArrowUp, CalendarPlus, ChevronDown, Clock, ListOrdered, Trash2 } from 'lucide-react';
import { SYMBOLS, clocksOf, datesOf, lengthText, symbolOf, timeOf, writeTimes } from '@/lib/schedule';
import { newId } from '../api';
import { useAdmin } from '../store';
import { IconButton, Input, ListEditor, move } from '../ui';

const small = 'min-h-9 text-[13px] font-semibold text-primary hover:underline';

/** Clocks for when something starts and ends. Anything else, such as "After lunch", can be typed. */
function When({ value, onChange }) {
  const clocks = clocksOf(value);
  const [typing, setTyping] = useState(!clocks);
  if (typing || !clocks) {
    return (
      <div>
        <Input label="Time" value={value} onChange={onChange} placeholder="After lunch" maxLength={160} />
        <button type="button" className={small} onClick={() => { if (!clocks) onChange(''); setTyping(false); }}>Pick the time instead</button>
      </div>
    );
  }
  const length = timeOf(value)?.length;
  return (
    <div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(118px,1fr))] gap-3">
        <Input label="From" type="time" value={clocks.from} onChange={(from) => onChange(writeTimes(from, clocks.to))} />
        <Input label="To (optional)" type="time" value={clocks.to} disabled={!clocks.from} onChange={(to) => onChange(writeTimes(clocks.from, to))} />
      </div>
      <p className="flex flex-wrap items-center justify-between gap-x-3 text-[13px] text-text-secondary">
        <span>{length ? lengthText(length) : ''}</span>
        <button type="button" className={small} onClick={() => setTyping(true)}>Write it in words</button>
      </p>
    </div>
  );
}

/** What happens, with the symbol it gets on the timeline. Without a pick, the words choose the symbol. */
function What({ item, edit }) {
  const [open, setOpen] = useState(false);
  const picked = Object.hasOwn(SYMBOLS, item.icon ?? '') ? item.icon : '';
  const [name, Icon] = SYMBOLS[symbolOf(item)];
  const Auto = SYMBOLS[symbolOf({ title: item.title })][1];
  const pick = (icon) => { edit({ icon }); setOpen(false); };
  return (
    <div>
      <div className="flex items-start gap-3">
        <div>
          <span className="mb-1.5 block text-sm font-semibold text-white">Symbol</span>
          <button type="button" aria-expanded={open} aria-label={`Symbol: ${name}${picked ? '' : ', chosen automatically'}. Change it`} title="Change the symbol" onClick={() => setOpen(!open)} className="flex h-11 items-center gap-1 text-text-secondary hover:text-white">
            <span className="slot-node" data-on="true"><Icon size={20} /></span><ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
        <Input label="What happens" className="min-w-0 flex-1" value={item.title} onChange={(title) => edit({ title })} placeholder="Opening ceremony" maxLength={160} />
      </div>
      {open && (
        <div role="radiogroup" aria-label="Symbol" className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-x-1 gap-y-2 rounded-xl border border-white/10 bg-[#0d0f22] p-3 sm:grid-cols-[repeat(auto-fill,minmax(88px,1fr))]">
          <button type="button" role="radio" aria-checked={!picked} onClick={() => pick('')} className={`col-span-full flex items-center gap-3.5 rounded-lg px-2 py-2.5 text-left text-sm font-semibold transition-colors hover:bg-white/[0.06] ${picked ? 'text-text-secondary hover:text-white' : 'text-primary'}`}>
            <span className="slot-node shrink-0" data-on={!picked || undefined}><Auto size={20} /></span><span>Automatic<span className="block text-[13px] font-normal text-text-secondary">Follows the words you type</span></span>
          </button>
          {Object.entries(SYMBOLS).map(([key, [label, Symbol]]) => (
            <button key={key} type="button" role="radio" aria-checked={picked === key} title={label} onClick={() => pick(key)} className={`flex flex-col items-center gap-2.5 rounded-lg px-1 py-3 text-[13px] leading-tight transition-colors hover:bg-white/[0.06] sm:pb-1.5 ${picked === key ? 'text-primary' : 'text-text-secondary hover:text-white'}`}>
              <span className="slot-node" data-on={picked === key || undefined}><Symbol size={20} /></span><span className="max-sm:sr-only">{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The name of a day. It only counts once the admin is done typing: halfway, "Day 10" is still "Day 1". */
function DayName({ name, taken, onRename }) {
  const [typed, setTyped] = useState(name);
  const clash = typed.trim() !== name && taken.includes(typed.trim());
  const done = () => { if (clash) setTyped(name); else if (typed.trim() !== name) onRename(typed.trim()); };
  return (
    <Input
      label="Name of the day" value={typed} onChange={setTyped} onBlur={done} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} placeholder="Day 1" maxLength={40}
      hint={clash ? <span className="text-danger">Another day already has this name.</span> : typed.trim() ? undefined : 'Without a name, no day is shown on the timeline.'}
    />
  );
}

const startOf = (item) => timeOf(item.time)?.start;
/** A day may run past midnight: what starts before six in the morning can come last. */
const nightLast = (item) => { const start = startOf(item) ?? 0; return start < 360 ? start + 1440 : start; };
const rising = (times) => times.every((time, i) => !i || times[i - 1] <= time);
const inOrder = (items) => { const timed = items.filter((i) => startOf(i) !== undefined); return rising(timed.map(startOf)) || rising(timed.map(nightLast)); };
const sorted = (items) => { const key = startOf(items[0]) < 360 ? (i) => startOf(i) ?? 0 : nightLast; return [...items].sort((a, b) => key(a) - key(b)); };
const nextDate = (date) => (date ? new Date(Date.parse(date) + 24 * 3600 * 1000).toISOString().slice(0, 10) : '');

/** The schedule of an event, day by day. */
export default function TimelineForm({ block, set, event }) {
  const { confirm } = useAdmin();
  const days = [...new Set(block.items.map((i) => i.day))];
  const dates = datesOf(block.items, event);
  const of = (items, day) => items.filter((i) => i.day === day);
  const change = (how) => set((b) => ({ items: how(b.items) }));
  const setDay = (day, more) => change((items) => items.map((i) => (i.day === day ? { ...i, ...more } : i)));
  const setItems = (day, next) => change((items) => days.flatMap((d) => (d === day ? next : of(items, d))));

  const addDay = () => {
    const count = Math.max(0, ...days.map((d) => Number(/^day\s*(\d+)$/i.exec(d)?.[1]) || 0)) + 1;
    const own = block.items.at(-1)?.date;
    change((items) => [...items, { id: newId(), day: `Day ${count}`, date: nextDate(own), time: '', title: '', details: '', icon: '' }]);
  };
  const removeDay = async (day) => {
    const items = of(block.items, day);
    const empty = items.every((i) => !i.title && !i.time);
    if (empty || await confirm({ title: `Remove ${day || 'this day'}?`, body: `Its ${items.length === 1 ? 'entry' : `${items.length} entries`} will be removed from the timeline.`, action: 'Remove day', danger: true })) {
      change((all) => all.filter((i) => i.day !== day));
    }
  };

  return (
    <div className="space-y-5">
      {days.map((day, n) => {
        const items = of(block.items, day);
        const own = items.find((i) => i.date)?.date;
        return (
          <section key={n} aria-label={day || 'Schedule'} className="rounded-2xl border border-yellow/30 bg-yellow/[0.03] p-3 sm:p-5">
            <div className="mb-4 flex items-start gap-2">
              <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2">
                <DayName key={day} name={day} taken={days} onRename={(name) => setDay(day, { day: name })} />
                <Input label="Date" type="date" value={dates[day] ?? ''} onChange={(date) => setDay(day, { date })} hint={own ? 'Clear it to follow the start date of the event.' : dates[day] ? 'Follows the start date of the event until you change it.' : 'Optional. Shown next to the name of the day.'} />
              </div>
              <div className="flex shrink-0 max-sm:flex-col sm:pt-7">
                <IconButton label={`Move ${day || 'day'} up`} disabled={n === 0} onClick={() => change((all) => move(days, n, n - 1).flatMap((d) => of(all, d)))}><ArrowUp size={16} /></IconButton>
                <IconButton label={`Move ${day || 'day'} down`} disabled={n === days.length - 1} onClick={() => change((all) => move(days, n, n + 1).flatMap((d) => of(all, d)))}><ArrowDown size={16} /></IconButton>
                <IconButton label={`Remove ${day || 'day'}`} danger onClick={() => removeDay(day)}><Trash2 size={16} /></IconButton>
              </div>
            </div>
            <ListEditor
              items={items}
              onChange={(next) => setItems(day, next)}
              // The next thing usually starts when the one before it ends.
              create={(all) => { const last = clocksOf(all.at(-1)?.time ?? ''); return { day, date: own ?? '', time: last ? writeTimes(last.to) : '', title: '', details: '', icon: '' }; }}
              addLabel={day ? `Add to ${day}` : 'Add entry'}
              render={(x, edit) => (
                <div className="grid gap-x-5 gap-y-4 lg:grid-cols-[minmax(240px,0.8fr)_1.4fr]">
                  <When value={x.time} onChange={(time) => edit({ time })} />
                  <div className="space-y-4">
                    <What item={x} edit={edit} />
                    <Input label="Details (optional)" value={x.details} onChange={(details) => edit({ details })} maxLength={600} />
                  </div>
                </div>
              )}
            />
            {!inOrder(items) && (
              <p className="mt-3 flex flex-wrap items-center gap-x-3 text-[13px] text-yellow">
                <span className="flex items-center gap-1.5"><Clock size={15} /> Some times are not in order.</span>
                <button type="button" className={`${small} flex items-center gap-1.5`} onClick={() => setItems(day, sorted(items))}><ListOrdered size={15} /> Sort by time</button>
              </p>
            )}
          </section>
        );
      })}
      <button type="button" onClick={addDay} className="btn btn-ghost min-h-11 border-dashed px-4 py-2 text-sm"><CalendarPlus size={17} /> {days.length ? 'Add another day' : 'Add the first day'}</button>
    </div>
  );
}
