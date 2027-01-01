import { useState } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { ArrowDown, ArrowUp, CalendarDays, GripVertical, Image, Timer } from 'lucide-react';
import { timerOf } from '@/lib/events';
import { homeEvents, homeSections, keepOrder } from '@/lib/home';
import { hasContent } from '@/lib/visible';
import { useAdmin } from '../store';
import { IconButton, Modal, move } from '../ui';
import { BLOCK_TYPES } from './blocks';
import { timerFields } from './TimerForm';

const NAMES = { gallery: 'Photos', blog: 'Blog', team: 'Team', sponsors: 'Sponsors', faqs: 'Questions', contact: 'Contact' };

/** What a part is called, and why visitors may not see it yet. */
function about({ kind, event, block }) {
  const draft = !event.published && 'Not published yet';
  if (kind === 'cover') return ['Cover card', Image, draft];
  if (kind === 'timer') return ['Timer', Timer, draft || (!timerOf(event).running && 'Not running, so not shown')];
  const { name, icon } = BLOCK_TYPES[block.type];
  return [block.title || name, icon, draft || (!hasContent(block, event) && !block.sectionId && 'Empty, so not shown')];
}

const link = 'min-h-9 text-[13px] font-semibold text-primary hover:underline';

function PartRow({ part, index, count, onMove, onTop }) {
  const drag = useDragControls();
  const [name, Icon, note] = about(part);
  return (
    <Reorder.Item value={part.key} dragListener={false} dragControls={drag} className="flex items-center gap-1 rounded-xl border border-white/12 bg-surface-2 py-1.5 pr-1.5">
      <span onPointerDown={(e) => { e.preventDefault(); drag.start(e); }} title="Drag to reorder" className="grid h-11 w-8 shrink-0 cursor-grab touch-none place-items-center text-white/35 hover:text-white active:cursor-grabbing"><GripVertical size={17} /></span>
      <Icon size={18} className="shrink-0 text-primary" />
      <span className="ml-2 min-w-0 flex-1">
        <b className="block truncate text-sm text-white">{name}</b>
        <span className="block truncate text-[13px] text-text-secondary">{part.event.name}</span>
        {note && <span className="block text-[13px] text-yellow">{note}</span>}
        {part.kind === 'timer' && <button type="button" className={link} onClick={onTop}>Move to the first screen</button>}
      </span>
      <IconButton label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={16} /></IconButton>
      <IconButton label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={16} /></IconButton>
    </Reorder.Item>
  );
}

const Fixed = ({ children, name }) => <li className="rounded-xl border border-white/8 bg-white/[0.02] px-4 py-2.5 text-sm font-semibold text-text-secondary">{name}{children}</li>;

/** The home page from top to bottom. Everything that belongs to events can be moved up and down in it. */
export default function HomeOrder({ onClose }) {
  const { content, save } = useAdmin();
  const { gallery, posts, faqs, home } = content;
  const [after, setAfter] = useState(home.eventsAfter);
  const [order, setOrder] = useState(home.order);
  const [places, setPlaces] = useState({});
  const [saving, setSaving] = useState(false);

  const placed = (list) => list.map((e) => (places[e.id] ? { ...e, timer: { ...timerFields(e), home: places[e.id] } } : e));
  const { top, parts } = homeEvents(placed(content.events), { order }, { all: true });
  const keys = parts.map((p) => p.key);

  const shown = {
    gallery: gallery.some((a) => a.published && a.photos.some((p) => p.featured)),
    blog: posts.some((p) => p.published && p.onHome),
    faqs: faqs.length > 0,
  };
  const rows = homeSections({ eventsAfter: after }).filter((id) => shown[id] !== false);
  const at = rows.indexOf('events');
  // Past the row above it, or past the one below it.
  const shift = (step) => setAfter(step < 0 ? rows[at - 2] ?? 'about' : rows[at + 1]);

  const submit = async () => {
    setSaving(true);
    const moved = Object.keys(places).length > 0;
    const ok = !moved || await save('events', placed, '');
    const done = ok && await save('home', (now) => ({ eventsAfter: after, order: keepOrder(now.order, keys, content.events) }), 'Home page updated');
    setSaving(false);
    if (done) onClose();
  };

  return (
    <Modal title="Arrange home page" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={saving} onClick={submit}>{saving ? 'Saving...' : 'Save order'}</button></>}>
      <p className="mb-4 text-sm leading-relaxed text-text-secondary">This is the home page from top to bottom. Move the whole events section, or drag the parts inside it.</p>
      <ul className="space-y-2">
        <Fixed name="First screen">
          {top && (
            <span className="mt-2 flex flex-wrap items-center gap-x-3 rounded-xl border border-primary/40 bg-primary/8 px-3.5 py-2 text-white">
              <Timer size={18} className="shrink-0 text-primary" />
              <span className="min-w-0 flex-1"><b className="block">Timer</b><span className="block truncate text-[13px] font-normal text-text-secondary">{top.name}</span></span>
              <button type="button" className={link} onClick={() => setPlaces((p) => ({ ...p, [top.id]: 'events' }))}>Move to the events section</button>
            </span>
          )}
        </Fixed>
        <Fixed name="About us" />
        {rows.map((id) => (id !== 'events' ? <Fixed key={id} name={NAMES[id]} /> : (
          <li key={id} className="rounded-2xl border border-primary/45 bg-primary/[0.05] p-3">
            <div className="mb-2 flex items-center gap-2 pl-1">
              <CalendarDays size={18} className="text-primary" />
              <b className="flex-1 text-white">Events section</b>
              <IconButton label="Move the events section up" disabled={at === 0} onClick={() => shift(-1)}><ArrowUp size={17} /></IconButton>
              <IconButton label="Move the events section down" disabled={at === rows.length - 2} onClick={() => shift(1)}><ArrowDown size={17} /></IconButton>
            </div>
            {parts.length === 0 && <p className="px-1 pb-1 text-sm text-text-secondary">Nothing here yet. Turn on "On home page" for an event, then choose what it shows.</p>}
            <Reorder.Group axis="y" values={keys} onReorder={setOrder} className="space-y-2">
              {parts.map((part, i) => (
                <PartRow
                  key={part.key} part={part} index={i} count={parts.length}
                  onMove={(step) => setOrder(move(keys, i, i + step))}
                  onTop={() => setPlaces((p) => ({ ...p, ...(top && { [top.id]: 'events' }), [part.event.id]: 'top' }))}
                />
              ))}
            </Reorder.Group>
          </li>
        )))}
      </ul>
    </Modal>
  );
}
