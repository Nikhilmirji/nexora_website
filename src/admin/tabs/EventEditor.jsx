import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Reorder, useDragControls } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Copy, Eye, EyeOff, GripVertical, Home, Plus, Trash2, Trophy } from 'lucide-react';
import { statusOf, timerOf } from '@/lib/events';
import { filledRows, hasContent } from '@/lib/visible';
import { newId } from '../api';
import { SaveBar, useDraft } from '../draft';
import { typedSlug } from '../fresh';
import { useAdmin } from '../store';
import { BackLink, Empty, IconButton, ImageField, Input, LinkInput, Modal, PageHead, Panel, SafeLink, Select, Textarea, Toggle, move } from '../ui';
import { BLOCK_TYPES, BlockForm, newBlock } from './blocks';
import EditMenu from './EditMenu';
import HomePicker from './HomePicker';
import SharePreview from './SharePreview';
import TimerForm from './TimerForm';

const BASE = '/nexoraadmin/events';
const two = 'grid gap-5 sm:grid-cols-2';

function Color({ label, hint, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      <span className="flex h-11 items-center gap-3 rounded-lg border border-white/15 bg-[#0d0f22] px-2.5 focus-within:border-primary">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-7 w-11 cursor-pointer rounded border-0 bg-transparent p-0" />
        <span className="font-mono text-sm text-white">{value}</span>
      </span>
      {hint && <span className="mt-1.5 block text-[13px] text-text-secondary">{hint}</span>}
    </label>
  );
}

const countOf = (block, event) => {
  if (block.type === 'photos' && block.sectionId) return 'Gallery album';
  if (!hasContent(block, event)) {
    if (block.type !== 'countdown') return 'Empty, so visitors do not see it yet';
    const { on, end } = timerOf(event);
    if (!on) return 'Not shown, since the timer is off';
    return end ? 'Not shown, since the timer is over' : 'Shows once the timer has an end';
  }
  if (!block.items) return '';
  const filled = filledRows(block).length;
  const blank = block.items.length - filled;
  return [filled > 0 && `${filled} added`, blank > 0 && `${blank} still blank, so not shown`].filter(Boolean).join(', ');
};

function BlockRow({ block, event, index, count, open, onToggle, set, onMove, onCopy, onRemove }) {
  const drag = useDragControls();
  const { name, icon: Icon } = BLOCK_TYPES[block.type];
  return (
    <Reorder.Item value={block} dragListener={false} dragControls={drag} layout="position" id={`section-${block.id}`} className={`scroll-mt-6 rounded-2xl border bg-surface ${open ? 'border-primary/50' : 'border-white/10'}`}>
      <div className="flex items-center gap-1 p-2 pr-3">
        <span onPointerDown={(e) => { e.preventDefault(); drag.start(e); }} title="Drag to reorder" className="grid h-12 w-8 shrink-0 cursor-grab touch-none place-items-center text-white/35 hover:text-white active:cursor-grabbing"><GripVertical size={18} /></span>
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg text-left">
          <Icon size={20} className="shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <b className="block truncate text-white">{block.title || name}</b>
            <span className="flex flex-wrap items-center gap-x-3 text-[13px] text-text-secondary">
              {block.title && block.title !== name && <span>{name}</span>}
              <span>{countOf(block, event)}</span>
              {!block.visible && <span className="flex items-center gap-1 text-yellow"><EyeOff size={13} /> Hidden</span>}
              {block.onHome && block.visible && event.onHome && <span className="flex items-center gap-1 text-primary"><Home size={13} /> On home page</span>}
            </span>
          </span>
          <ChevronDown size={19} className={`shrink-0 text-text-secondary transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <span className="flex">
          <IconButton label="Move up" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={16} /></IconButton>
          <IconButton label="Move down" disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={16} /></IconButton>
          <IconButton label="Remove section" danger className="max-sm:hidden" onClick={onRemove}><Trash2 size={16} /></IconButton>
        </span>
      </div>
      {open && (
        <div className="border-t border-white/10 p-4 sm:p-6">
          <BlockForm block={block} set={set} event={event} />
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={onCopy} className="btn btn-ghost min-h-10 px-4 py-2 text-sm"><Copy size={15} /> Duplicate section</button>
            <button type="button" onClick={onRemove} className="btn btn-ghost min-h-10 px-4 py-2 text-sm text-danger"><Trash2 size={15} /> Remove section</button>
          </div>
        </div>
      )}
    </Reorder.Item>
  );
}

function Editor({ event }) {
  const { content, save, confirm, notify } = useAdmin();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const form = useDraft(`event:${event.id}`, event, async (draft) => {
    if (!draft.name.trim()) return notify('Give the event a name first. To remove the event, use Delete event.', true) ?? null;
    const saved = await save('events', (all) => all.map((e) => (e.id === event.id ? draft : e)), 'Event saved');
    return saved?.find((e) => e.id === event.id) ?? null;
  });
  const { draft, edit } = form;
  const theme = (change) => edit((d) => ({ theme: { ...d.theme, ...change } }));
  const setBlocks = (change) => edit((d) => ({ blocks: change(d.blocks) }));
  const setBlock = (id) => (change) => setBlocks((blocks) => blocks.map((b) => (b.id === id ? { ...b, ...(typeof change === 'function' ? change(b) : change) } : b)));
  const add = (type, more) => {
    const block = newBlock(type, more);
    setBlocks((blocks) => (type === 'projects' ? [block, ...blocks] : [...blocks, block]));
    setAdding(false);
    show(block.id);
  };
  const glide = (id) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  const show = (id) => { setOpen(id); glide(`section-${id}`); };
  /** Opens a part of the event: one of the panels, or a section of the page. A missing section is added. */
  const openPart = (part) => {
    if (!BLOCK_TYPES[part]) return glide(part);
    const block = draft.blocks.find((b) => b.type === part);
    if (block) show(block.id);
    else add(part);
  };
  // The list of events links straight to a part, as in ?edit=timeline
  const wanted = useRef(params.get('edit'));
  useEffect(() => {
    if (!wanted.current) return;
    openPart(wanted.current);
    wanted.current = null;
    setParams({}, { replace: true });
  });
  const copy = (block) => {
    const twin = { ...block, id: newId(), items: block.items?.map((x) => ({ ...x, id: newId() })) };
    setBlocks((blocks) => blocks.flatMap((b) => (b.id === block.id ? [b, twin] : [b])));
    setOpen(twin.id);
  };
  const removeBlock = async (block) => {
    const empty = !block.items?.length && !block.body;
    if (empty || await confirm({ title: 'Remove this section?', body: `"${block.title || BLOCK_TYPES[block.type].name}" and everything in it will be removed from the page.`, action: 'Remove section', danger: true })) {
      setBlocks((blocks) => blocks.filter((b) => b.id !== block.id));
    }
  };
  const preview = async () => {
    const saved = form.dirty ? await form.submit() : event;
    if (saved) navigate(`/${saved.slug}?preview=1`);
  };
  const remove = async () => {
    if (!(await confirm({ title: `Delete ${event.name}?`, body: `Its page at /${event.slug} and everything on it will be gone. To keep the page but hide it, turn off Published instead.`, action: 'Delete event', danger: true }))) return;
    if (await save('events', (all) => all.filter((e) => e.id !== event.id), `${event.name} deleted`)) navigate(BASE);
  };

  return (
    <>
      <BackLink to={BASE}>All events</BackLink>
      <PageHead title={draft.name || 'Untitled event'}>
        <button type="button" className="btn btn-ghost text-danger" onClick={remove}><Trash2 size={16} /> Delete event</button>
      </PageHead>

      <div className="space-y-6">
        <Panel title="What do you want to edit?" hint="Everything on the page of this event. Tap a part to open it, or to add it."><EditMenu event={draft} onOpen={openPart} /></Panel>

        <Panel title="Visibility">
          <Toggle label="Published" hint={draft.published ? `Anyone can open /${draft.slug}` : 'Only you can see this event.'} checked={draft.published} onChange={(published) => edit({ published })} />
        </Panel>

        <Panel id="website" title="Page or own website" hint="A big event can have a separate website with its own design. Its card and buttons on this site then lead there.">
          <div role="radiogroup" aria-label="Where visitors land" className="grid gap-3 sm:grid-cols-2">
            {[[false, 'Built-in page', `/${draft.slug}, made of the sections below`], [true, 'Own website', 'A separate site, on any address']].map(([own, name, about]) => (
              <button key={name} type="button" role="radio" aria-checked={Boolean(draft.ownSite) === own} onClick={() => edit({ ownSite: own })} className={`flex min-h-16 items-center gap-3.5 rounded-xl border px-4 py-3 text-left transition-colors ${Boolean(draft.ownSite) === own ? 'border-primary bg-primary/10' : 'border-white/15 hover:border-white/35'}`}>
                <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${Boolean(draft.ownSite) === own ? 'border-primary' : 'border-white/35'}`}>{Boolean(draft.ownSite) === own && <span className="size-2.5 rounded-full bg-primary" />}</span>
                <span className="min-w-0"><b className="block text-white">{name}</b><span className="block break-words text-[13px] text-text-secondary">{about}</span></span>
              </button>
            ))}
          </div>
          {draft.ownSite && (
            <div className="mt-5">
              <LinkInput label="Address of the website" value={draft.website} onChange={(website) => edit({ website })} placeholder="vibethon.nexoravibe.in" hint={`Links to /${draft.slug} that you already shared go there too, and still show the banner of this event. The sections below are then only used on the home page.`} />
            </div>
          )}
        </Panel>

        <Panel id="sign-up" title="Sign-up buttons" hint="Each button takes visitors to your form or website. They appear on the event page and on its cover card, and disappear once the event is over.">
          {statusOf(draft) === 'past' && (draft.registerUrl || draft.finalUrl) && <p className="mb-4 rounded-lg bg-yellow/10 px-4 py-3 text-sm text-yellow">This event is already over, so visitors do not see these buttons. Change its dates below to bring them back.</p>}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
              <h3 className="font-bold text-white">Registration</h3>
              <LinkInput label="Registration link" value={draft.registerUrl} onChange={(registerUrl) => edit({ registerUrl })} placeholder="forms.gle/..." />
              <Input label="Button text" value={draft.registerLabel} onChange={(registerLabel) => edit({ registerLabel })} placeholder="Register now" maxLength={40} />
              <Toggle label="Registration is open" hint={draft.registerUrl ? 'Turn this off to hide the button and keep the link.' : 'Add a link and the button appears.'} checked={draft.registerOpen !== false} onChange={(registerOpen) => edit({ registerOpen })} />
            </div>
            <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 font-bold text-white"><Trophy size={17} className="text-yellow" /> Final round, for selected teams</h3>
              <LinkInput label="Final round link" value={draft.finalUrl} onChange={(finalUrl) => edit({ finalUrl })} placeholder="forms.gle/..." />
              <Input label="Button text" value={draft.finalLabel} onChange={(finalLabel) => edit({ finalLabel })} placeholder="Final round registration" maxLength={40} />
              <Input label="Line under the button" value={draft.finalNote} onChange={(finalNote) => edit({ finalNote })} placeholder="The final round is only for selected teams." maxLength={160} />
              <Toggle label="Final round is open" hint={draft.finalUrl ? 'Turn this off to hide the button and keep the link.' : 'Add a link and the button appears.'} checked={draft.finalOpen !== false} onChange={(finalOpen) => edit({ finalOpen })} />
            </div>
          </div>
        </Panel>

        <Panel id="home" title="On the home page" action={<SafeLink to={`${BASE}?arrange=1`} className="btn btn-ghost min-h-10 px-4 py-2 text-sm"><ArrowUpDown size={15} /> Arrange home page</SafeLink>}><HomePicker event={draft} onChange={edit} onAdd={(type) => add(type, { onHome: true })} /></Panel>

        <Panel title="Details">
          <div className="space-y-5">
            <div className={two}>
              <Input label="Event name" value={draft.name} onChange={(name) => edit({ name })} maxLength={100} />
              <Input label="Page address" value={draft.slug} onChange={(slug) => edit({ slug: typedSlug(slug) })} maxLength={80} autoCapitalize="none" spellCheck={false} hint={`${window.location.host}/${draft.slug}. Changing it breaks links you already shared.`} />
            </div>
            <Input label="Tagline" value={draft.tagline} onChange={(tagline) => edit({ tagline })} maxLength={200} />
            <Textarea label="Short description" rows={3} value={draft.summary} onChange={(summary) => edit({ summary })} maxLength={2000} />
            <Input label="Badges" value={draft.badgeText ?? draft.badges.join(', ')} onChange={(badgeText) => edit({ badgeText, badges: badgeText.split(',').map((b) => b.trim()).filter(Boolean) })} hint="Separate with commas, for example: 24 Hours, Free entry" />
          </div>
        </Panel>

        <Panel id="dates" title="Date and place">
          <div className={two}>
            <Input label="Starts" type="datetime-local" value={withTime(draft.startAt)} onChange={(startAt) => edit({ startAt })} />
            <Input label="Ends" type="datetime-local" value={withTime(draft.endAt)} min={withTime(draft.startAt) || undefined} onChange={(endAt) => edit({ endAt })} hint="After this, the event moves to past events by itself." />
            <Input label="Date as text (optional)" value={draft.dateText} onChange={(dateText) => edit({ dateText })} placeholder="25th and 26th April 2027" hint="Replaces the date shown to visitors." maxLength={80} />
            <Input label="Venue" value={draft.venue} onChange={(venue) => edit({ venue })} maxLength={160} />
          </div>
        </Panel>

        <Panel id="timer" title="Timer" hint="Counts down to the start of the event, or to any moment you pick, such as the end of registration."><TimerForm event={draft} onChange={edit} /></Panel>

        <Panel id="look" title="Look">
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <ImageField label="Banner" folder="events" max={2400} name={`${draft.name} banner`} value={draft.banner} onChange={(banner) => edit({ banner })} hint="Wide pictures (16:9) work best. The banner is also what people see when the link is shared." />
              <ImageField label="Event logo (optional)" folder="events" max={1000} contain name={`${draft.name} logo`} value={draft.logo} onChange={(logo) => edit({ logo })} />
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Color label="Main colour" value={draft.theme.accent} onChange={(accent) => theme({ accent })} />
              <Color label="Second colour" value={draft.theme.second} onChange={(second) => theme({ second })} />
              <Select label="Top of the page" value={draft.theme.layout} onChange={(layout) => theme({ layout })}><option value="center">Centred title</option><option value="split">Title beside picture</option><option value="banner">Full-width banner</option></Select>
              <Select label="Background" value={draft.theme.effect} onChange={(effect) => theme({ effect })}><option value="circuit">Circuit board</option><option value="none">Plain</option></Select>
            </div>
          </div>
        </Panel>

        <Panel title="When the link is shared" hint="What WhatsApp, LinkedIn and others show for this event."><SharePreview content={content} event={draft} saved={event} /></Panel>

        <Panel id="club" title="About Nexora"><Toggle label="Tell visitors about the club" hint="A part at the end of the page with who we are and a button to the home page, for people who open the event first. You can change its text under Site." checked={draft.showClub !== false} onChange={(showClub) => edit({ showClub })} /></Panel>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-xl font-bold text-white">Page sections</h2><p className="mt-1 text-sm text-text-secondary">Visitors see these from top to bottom. Open one to edit it.</p></div>
            <div className="flex flex-wrap gap-2">
              {!draft.blocks.some((b) => b.type === 'projects') && <button type="button" className="btn btn-ghost min-h-11 px-4 py-2" onClick={() => add('projects')}><Plus size={16} /> Winning projects</button>}
              <button type="button" className="btn btn-primary min-h-11 px-4 py-2" onClick={() => setAdding(true)}><Plus size={16} /> Add section</button>
            </div>
          </div>
          {draft.blocks.length === 0 && <Empty title="No sections yet">Add a timeline, prizes, photos or anything else this event needs.</Empty>}
          <Reorder.Group axis="y" values={draft.blocks} onReorder={(blocks) => edit({ blocks })} className="space-y-3">
            {draft.blocks.map((block, i) => (
              <BlockRow
                key={block.id}
                block={block}
                event={draft}
                index={i}
                count={draft.blocks.length}
                open={open === block.id}
                onToggle={() => setOpen(open === block.id ? null : block.id)}
                set={setBlock(block.id)}
                onMove={(step) => setBlocks((blocks) => move(blocks, i, i + step))}
                onCopy={() => copy(block)}
                onRemove={() => removeBlock(block)}
              />
            ))}
          </Reorder.Group>
        </section>

      </div>

      <SaveBar form={form} label="Save event">
        <button type="button" className="btn btn-ghost min-h-11 px-4 py-2" disabled={form.saving} onClick={preview}><Eye size={16} /> {form.dirty ? 'Save and preview' : 'Preview'}</button>
      </SaveBar>

      {adding && (
        <Modal title="Add a section" onClose={() => setAdding(false)}>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {Object.entries(BLOCK_TYPES).map(([type, { name, hint, icon: Icon }]) => (
              <li key={type}><button type="button" onClick={() => add(type)} className="flex w-full items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left transition-colors hover:border-primary"><Icon size={22} className="shrink-0 text-primary" /><span><b className="block text-white">{name}</b><span className="text-[13px] text-text-secondary">{hint}</span></span></button></li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  );
}

const withTime = (value) => (value?.length === 10 ? `${value}T00:00` : value);

export default function EventEditor() {
  const { id } = useParams();
  const { content } = useAdmin();
  const event = content.events.find((e) => e.id === id);
  if (!event) return <><BackLink to={BASE}>All events</BackLink><Empty title="This event no longer exists">It may have been deleted on another device.</Empty></>;
  return <Editor key={event.id} event={event} />;
}
