import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpDown, CalendarClock, Copy, Eye, ExternalLink, Home, Pencil, Plus, Timer, Trash2, Trophy } from 'lucide-react';
import { dateLabel, opensNow, ownSiteOf, sortEvents, statusOf, timerOf } from '@/lib/events';
import { sized } from '@/lib/media';
import { newId } from '../api';
import { freeSlug, fresh, toSlug, typedSlug } from '../fresh';
import { useAdmin } from '../store';
import { Empty, IconButton, IconLink, Input, Modal, PageHead, SafeLink, Select, Toggle } from '../ui';
import { newBlock } from './blocks';
import { stateOf } from './EditMenu';
import HomeOrder from './HomeOrder';
import HomePicker, { shownParts } from './HomePicker';
import TimerForm, { showOnHome, timerFields } from './TimerForm';

const BASE = '/nexoraadmin/events';

const TEMPLATES = {
  hackathon: ['Hackathon', () => [newBlock('text', { title: 'About the Hackathon' }), newBlock('stats'), newBlock('timeline', { items: [{ id: newId(), day: 'Day 1', date: '', time: '', title: '', details: '', icon: '' }] }), newBlock('prizes'), newBlock('tracks'), newBlock('people'), newBlock('faqs'), newBlock('cta', { label: 'Register now' })]],
  workshop: ['Workshop or talk', () => [newBlock('text', { title: 'What you will learn' }), newBlock('people', { title: 'Speakers' }), newBlock('timeline', { title: 'Schedule' }), newBlock('files', { title: 'Resources' }), newBlock('faqs')]],
  blank: ['Blank page', () => []],
};

/** A new event never starts with the old one's dates or sign-up links. */
const copyOf = (event) => {
  const twin = fresh(event);
  const blocks = twin.blocks.map((b) => (b.type === 'timeline' ? { ...b, items: b.items.map((i) => ({ ...i, date: '' })) } : b));
  return { ...twin, blocks, timer: { ...timerFields(twin), endAt: '', home: '' }, homeCover: true, startAt: '', endAt: '', dateText: '', registerUrl: '', finalUrl: '', finalNote: '', ownSite: false, website: '', published: false, onHome: false };
};

function CreateDialog({ onClose }) {
  const { content, save } = useAdmin();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState(null);
  const [startAt, setStartAt] = useState('');
  const [from, setFrom] = useState('hackathon');
  // The timer, and whether it brings the event to the home page.
  const [timed, setTimed] = useState({ timer: timerFields({}), onHome: false, homeCover: true });
  const taken = content.events.map((e) => e.slug);
  const address = slug ?? freeSlug(toSlug(name), taken);
  const clash = taken.includes(address);

  const submit = async () => {
    const source = content.events.find((e) => e.id === from);
    const base = source ? copyOf(source) : { tagline: '', summary: '', badges: [], venue: 'NMIT, Yelahanka', registerUrl: '', registerLabel: '', registerOpen: true, finalUrl: '', finalLabel: '', finalNote: '', finalOpen: true, banner: null, logo: null, theme: { accent: '#00f0ff', second: '#facc15', effect: 'circuit', layout: 'center' }, blocks: TEMPLATES[from][1]() };
    const blocks = timed.onHome ? base.blocks.map((b) => ({ ...b, onHome: false })) : base.blocks;
    const event = { ...base, ...timed, blocks, id: newId(), name: name.trim(), slug: address, startAt, endAt: '', dateText: '', published: false };
    if (await save('events', (all) => [event, ...all], `${event.name} created`)) navigate(`${BASE}/${event.id}`);
  };
  return (
    <Modal title="Create an event" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!name.trim() || !address || clash} onClick={submit}>Create event</button></>}>
      <div className="space-y-5">
        <Input label="Event name" value={name} onChange={setName} placeholder="Vibathon 2.0" maxLength={100} />
        <Input label="Page address" value={address} onChange={(v) => setSlug(typedSlug(v))} hint={clash ? <span className="text-danger">Another event already uses this address.</span> : `The event gets its own site at ${window.location.host}/${address || '...'}`} maxLength={80} autoCapitalize="none" spellCheck={false} />
        <Input label="Starts (optional for now)" type="datetime-local" value={startAt} onChange={setStartAt} />
        <TimerForm event={{ ...timed, startAt, blocks: [] }} onChange={({ blocks, ...change }) => setTimed((t) => ({ ...t, ...change }))} />
        <Select label="Start with" value={from} onChange={setFrom} hint="You can add, remove and reorder every section later.">
          {Object.entries(TEMPLATES).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          {content.events.length > 0 && <optgroup label="Copy of">{content.events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</optgroup>}
        </Select>
      </div>
    </Modal>
  );
}

function EventRow({ event }) {
  const { content, save, confirm } = useAdmin();
  const navigate = useNavigate();
  const [choosing, setChoosing] = useState(false);
  const patch = (change, message) => save('events', (all) => all.map((e) => (e.id === event.id ? { ...e, ...change } : e)), message);
  const parts = shownParts(event);
  const timer = timerOf(event);
  const signUp = opensNow(event);
  const copy = async () => {
    const twin = { ...copyOf(event), name: `${event.name} (copy)`.slice(0, 100), slug: freeSlug(`${event.slug}-copy`, content.events.map((e) => e.slug)) };
    if (await save('events', (all) => [twin, ...all], 'Copied as a draft')) navigate(`${BASE}/${twin.id}`);
  };
  const remove = async () => {
    if (await confirm({ title: `Delete ${event.name}?`, body: `Its page at /${event.slug} and everything on it will be gone. To keep the page but hide it, turn off Published instead.`, action: 'Delete event', danger: true })) save('events', (all) => all.filter((e) => e.id !== event.id), `${event.name} deleted`);
  };
  const art = event.banner || event.logo;
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl border border-white/10 bg-surface p-4">
      <SafeLink to={`${BASE}/${event.id}`} className="group flex min-w-0 flex-1 basis-64 items-center gap-4">
        <span className="grid h-16 w-28 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-2">{art ? <img src={sized(art, 320)} alt="" className={`size-full ${event.banner ? 'object-cover' : 'object-contain p-1.5'}`} /> : <img src="/assets/logo.png" alt="" className="h-10 w-auto opacity-60" />}</span>
        <span className="min-w-0">
          <b className="block truncate text-lg text-white group-hover:text-primary">{event.name}</b>
          <span className="block text-sm text-text-secondary">{dateLabel(event)}{statusOf(event) === 'live' && <b className="text-danger"> Live now</b>}</span>
          <span className="flex items-center gap-1.5 truncate text-sm text-text-secondary">{ownSiteOf(event) ? <><ExternalLink size={13} className="shrink-0" /> {new URL(event.website).host}</> : `/${event.slug}`}</span>
          {(signUp.register || signUp.final) && <span className="block text-sm text-ok">{[signUp.register && 'Registration open', signUp.final && 'Final round open'].filter(Boolean).join(', ')}</span>}
        </span>
      </SafeLink>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Toggle label="Published" checked={event.published} onChange={(published) => patch({ published }, published ? `${event.name} is live` : `${event.name} is hidden`)} />
        <Toggle label={<span className="inline-flex items-center gap-1.5"><Home size={14} /> On home page</span>} checked={event.onHome} onChange={(onHome) => patch(showOnHome(event, onHome), onHome ? 'Added to the home page' : 'Removed from the home page')} />
        <span className="flex">
          <IconLink label={`View ${event.name}`} to={`/${event.slug}?preview=1`}><Eye size={17} /></IconLink>
          <IconLink label={`Edit ${event.name}`} to={`${BASE}/${event.id}`}><Pencil size={17} /></IconLink>
          <IconButton label={`Duplicate ${event.name}`} onClick={copy}><Copy size={17} /></IconButton>
          <IconButton label={`Delete ${event.name}`} danger onClick={remove}><Trash2 size={17} /></IconButton>
        </span>
      </div>
      <div className="flex basis-full flex-wrap gap-2">
        <SafeLink to={`${BASE}/${event.id}?edit=timer`} className="flex min-h-10 items-center gap-2 rounded-lg border border-white/12 px-3.5 text-sm font-semibold text-white transition-colors hover:border-primary hover:text-primary"><Timer size={16} className="text-primary" /> Timer <span className="font-normal text-text-secondary">{!timer.on ? 'Off' : timer.running ? 'Running' : timer.end ? 'Over' : 'No end time yet'}</span></SafeLink>
        {[['timeline', 'Timeline', CalendarClock], ['prizes', 'Prizes', Trophy]].map(([type, name, Icon]) => {
          const state = stateOf(event.blocks, type);
          return <SafeLink key={type} to={`${BASE}/${event.id}?edit=${type}`} className="flex min-h-10 items-center gap-2 rounded-lg border border-white/12 px-3.5 text-sm font-semibold text-white transition-colors hover:border-primary hover:text-primary"><Icon size={16} className="text-primary" /> {state ? name : `Add ${name.toLowerCase()}`}{state && <span className="font-normal text-text-secondary">{state}</span>}</SafeLink>;
        })}
      </div>
      {event.onHome && (
        <p className="flex basis-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-3 text-sm text-text-secondary">
          <span>{parts.length ? `Home page shows ${parts.join(', ')}.` : 'Nothing of it is chosen for the home page.'}</span>
          <button type="button" onClick={() => setChoosing(true)} className="min-h-9 font-semibold text-primary hover:underline">Choose what shows</button>
        </p>
      )}
      {choosing && (
        <Modal title={`${event.name} on the home page`} onClose={() => setChoosing(false)} footer={<button type="button" className="btn btn-primary" onClick={() => setChoosing(false)}>Done</button>}>
          <HomePicker event={event} onChange={(change) => patch(change, 'Home page updated')} />
        </Modal>
      )}
    </li>
  );
}

export default function Events() {
  const { content } = useAdmin();
  const [creating, setCreating] = useState(false);
  // The editor of an event links here with ?arrange=1
  const [params, setParams] = useSearchParams();
  const arranging = params.has('arrange');
  const { current, past } = sortEvents(content.events);
  return (
    <>
      <PageHead title="Events">
        {content.events.length > 0 && <SafeLink to="/events?preview=1" className="btn btn-ghost"><Eye size={17} /> See the page</SafeLink>}
        {content.events.some((e) => e.onHome) && <button type="button" className="btn btn-ghost" onClick={() => setParams({ arrange: '1' })}><ArrowUpDown size={17} /> Arrange home page</button>}
        <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={17} /> Create event</button>
      </PageHead>
      {content.events.length === 0 && <Empty title="No events yet">Create one and it gets its own page on the site.</Empty>}
      {[['Upcoming', current], ['Past', past]].map(([title, items]) => items.length > 0 && (
        <section key={title} className="mb-10">
          <h2 className="mb-3 text-lg font-bold text-white">{title}</h2>
          <ul className="space-y-3">{items.map((e) => <EventRow key={e.id} event={e} />)}</ul>
        </section>
      ))}
      {content.events.length > 0 && !content.events.some((e) => e.onHome) && <p className="text-sm text-text-secondary">No event is on the home page, so it has no events section. The Events page still shows every published event.</p>}
      {content.events.some((e) => e.onHome && !e.published) && <p className="text-sm text-yellow">An event marked for the home page is not published yet, so visitors cannot see it.</p>}
      {creating && <CreateDialog onClose={() => setCreating(false)} />}
      {arranging && <HomeOrder onClose={() => setParams({}, { replace: true })} />}
    </>
  );
}
