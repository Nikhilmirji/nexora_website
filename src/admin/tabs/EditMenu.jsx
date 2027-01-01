import { CalendarDays, Globe, House, Info, Link2, Palette, Plus, Timer } from 'lucide-react';
import { dateLabel, opensNow, ownSiteOf, timerOf } from '@/lib/events';
import { filledRows } from '@/lib/visible';
import { BLOCK_TYPES } from './blocks';

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const COUNTS = {
  timeline: (items) => `${count(items.length, 'entry', 'entries')}, ${count(new Set(items.map((i) => i.day)).size, 'day', 'days')}`,
  prizes: (items) => count(items.length, 'prize', 'prizes'),
  tracks: (items) => count(items.length, 'track', 'tracks'),
  people: (items) => count(items.length, 'person', 'people'),
  faqs: (items) => count(items.length, 'question', 'questions'),
  projects: (items) => count(items.length, 'project', 'projects'),
};

/** What the page has of one kind of section. Null when there is none yet. */
export function stateOf(blocks, type) {
  const found = blocks.filter((b) => b.type === type);
  if (!found.length) return null;
  const items = found.flatMap(filledRows);
  if (type === 'text') return count(found.length, 'text', 'texts');
  if (type === 'photos' && found.some((b) => b.sectionId)) return 'Gallery album';
  return items.length ? (COUNTS[type]?.(items) ?? `${items.length} added`) : 'Empty';
}

const signUps = (event) => { const { register, final } = opensNow(event); return [register && 'Registration open', final && 'Final round open'].filter(Boolean).join(', ') || (event.registerUrl || event.finalUrl ? 'Closed' : 'No links yet'); };
const timerState = (event) => { const { on, end, running } = timerOf(event); return !on ? 'Off' : running ? 'Running' : end ? 'Over' : 'No end time yet'; };
/** Parts that every event has. Each leads to the panel with this id. */
const PANELS = {
  dates: ['Dates and place', CalendarDays, dateLabel],
  timer: ['Timer', Timer, timerState],
  'sign-up': ['Sign-up links', Link2, signUps],
  look: ['Banner and colours', Palette, (e) => (e.banner ? 'Banner added' : 'No banner yet')],
  home: ['On the home page', House, (e) => (e.onHome ? 'Shown' : 'Not shown')],
  club: ['About Nexora', Info, (e) => (e.showClub !== false ? 'Shown' : 'Hidden')],
  website: ['Page or own website', Globe, (e) => (ownSiteOf(e) ? 'Own website' : 'Built-in page')],
};
const ORDER = ['dates', 'timer', 'timeline', 'prizes', 'tracks', 'sign-up', 'look', 'text', 'people', 'faqs', 'sponsors', 'photos', 'files', 'projects', 'home', 'club', 'website'];

/** Everything that can be filled in for an event, in one place. */
export default function EditMenu({ event, onOpen }) {
  return (
    <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
      {ORDER.map((part) => {
        const [name, Icon, about] = PANELS[part] ?? [BLOCK_TYPES[part].name, BLOCK_TYPES[part].icon, (e) => stateOf(e.blocks, part)];
        const state = about(event);
        return (
          <li key={part}>
            <button type="button" onClick={() => onOpen(part)} className={`flex size-full min-h-16 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors hover:border-primary ${state ? 'border-white/12 bg-white/[0.03]' : 'border-dashed border-white/20'}`}>
              {state ? <Icon size={19} className="shrink-0 text-primary" /> : <Plus size={19} className="shrink-0 text-text-secondary" />}
              <span className="min-w-0"><b className="block text-sm leading-snug text-white">{name}</b><span className="line-clamp-1 text-[13px] text-text-secondary">{state ?? 'Add'}</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
