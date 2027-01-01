import {
  CalendarClock, CircleHelp, FileText, Handshake, Images, Layers, Medal, MousePointerClick, Sparkles, Text, Timer, Trophy, Users,
} from 'lucide-react';
import { newId } from '../api';
import { useAdmin } from '../store';
import { FileField, IconPicker, ImageField, Input, LinkInput, ListEditor, PhotoStrip, Select, Textarea, Toggle } from '../ui';
import PrizesForm from './PrizesForm';
import TimelineForm from './TimelineForm';

/** Every kind of section an event page can have. `title` is the starting heading. */
export const BLOCK_TYPES = {
  text: { name: 'Text and picture', hint: 'About the event, rules, anything written', icon: Text, title: 'About' },
  stats: { name: 'Big numbers', hint: '24 hours, 200 builders, and so on', icon: Sparkles, title: '' },
  countdown: { name: 'Countdown', hint: 'The timer of the event, large, as its own section', icon: Timer, title: 'Starts in' },
  timeline: { name: 'Timeline', hint: 'Days, dates and what happens when', icon: CalendarClock, title: 'Timeline' },
  prizes: { name: 'Prizes', hint: 'The prize pool, each prize and how it is shared', icon: Trophy, title: 'Prizes' },
  tracks: { name: 'Domains or tracks', hint: 'Themes or problem statements, each with its own prize', icon: Layers, title: 'Tracks' },
  projects: { name: 'Winning projects', hint: 'Winners, GitHub links and slides', icon: Medal, title: 'Winning Projects' },
  photos: { name: 'Photos', hint: 'From the gallery, or just for this event', icon: Images, title: 'Photos' },
  people: { name: 'People', hint: 'Judges, speakers, mentors', icon: Users, title: 'Judges and Mentors' },
  faqs: { name: 'Questions', hint: 'Common questions and answers', icon: CircleHelp, title: 'FAQs' },
  sponsors: { name: 'Event sponsors', hint: 'Logos for this event only', icon: Handshake, title: 'Sponsors' },
  files: { name: 'Files and links', hint: 'Rulebook, brochure, problem PDFs', icon: FileText, title: 'Downloads' },
  cta: { name: 'Call to action', hint: 'A big closing message with a button', icon: MousePointerClick, title: 'Ready to build?' },
};

const LISTS = ['stats', 'timeline', 'prizes', 'tracks', 'projects', 'photos', 'people', 'faqs', 'sponsors', 'files'];

export const newBlock = (type, more = {}) => ({
  id: newId(), type, title: BLOCK_TYPES[type].title, intro: '', visible: true, onHome: false,
  ...(LISTS.includes(type) ? { items: [] } : {}),
  ...more,
});

function Photos({ block, set }) {
  const { content } = useAdmin();
  return (
    <div className="space-y-5">
      <Select label="Show a gallery album" value={block.sectionId} onChange={(sectionId) => set({ sectionId })} hint="New photos added to that album appear here on their own.">
        <option value="">None</option>
        {content.gallery.map((a) => <option key={a.id} value={a.id}>{a.title} ({a.photos.length})</option>)}
      </Select>
      <div>
        <span className="mb-2 block text-sm font-semibold text-white">Photos only for this page</span>
        <PhotoStrip items={block.items} folder="events" label={block.title} onChange={(change) => set((b) => ({ items: change(b.items) }))} />
      </div>
    </div>
  );
}

const two = 'grid gap-4 sm:grid-cols-2';

const FORMS = {
  text: ({ block, set }) => (
    <div className="space-y-5">
      <Textarea label="Text" rows={7} value={block.body} onChange={(body) => set({ body })} maxLength={4000} hint="Leave an empty line between paragraphs." />
      <ImageField label="Picture (optional)" folder="events" name={block.title} value={block.image} onChange={(image) => set({ image })} />
      {block.image && <Select label="Picture side" value={block.side} onChange={(side) => set({ side })}><option value="right">Right</option><option value="left">Left</option></Select>}
    </div>
  ),
  stats: ({ block, set }) => (
    <ListEditor items={block.items} onChange={(items) => set({ items })} create={() => ({ value: '', label: '' })} addLabel="Add number" render={(x, edit) => (
      <div className={two}><Input label="Number" placeholder="24h" value={x.value} onChange={(value) => edit({ value })} /><Input label="Label" placeholder="of building" value={x.label} onChange={(label) => edit({ label })} /></div>
    )} />
  ),
  countdown: ({ block, set }) => <Input label="Line under the clock (optional)" value={block.note} onChange={(note) => set({ note })} hint="Uses the timer set above. It hides itself once the timer is over." />,
  timeline: TimelineForm,
  prizes: PrizesForm,
  tracks: ({ block, set }) => (
    <ListEditor items={block.items} onChange={(items) => set({ items })} create={() => ({ title: '', prize: '', description: '', icon: 'code' })} addLabel="Add domain or track" render={(x, edit) => (
      <div className="space-y-4">
        <div className={two}><Input label="Name" value={x.title} onChange={(title) => edit({ title })} /><Input label="Its own prize (optional)" value={x.prize} onChange={(prize) => edit({ prize })} /></div>
        <Textarea label="Description (optional)" rows={2} value={x.description} onChange={(description) => edit({ description })} maxLength={600} />
        <IconPicker value={x.icon} onChange={(icon) => edit({ icon })} />
      </div>
    )} />
  ),
  projects: ({ block, set }) => (
    <ListEditor items={block.items} onChange={(items) => set({ items })} create={(items) => ({ rank: ['Winner', '1st Runner-up', '2nd Runner-up'][items.length] || '', title: '', team: '', members: '', description: '', track: '', image: null, github: '', demo: '', video: '', slides: null, slidesUrl: '' })} addLabel="Add project" render={(x, edit) => (
      <div className="space-y-4">
        <div className={two}>
          <Input label="Position" value={x.rank} onChange={(rank) => edit({ rank })} placeholder="Winner" />
          <Input label="Project name" value={x.title} onChange={(title) => edit({ title })} />
          <Input label="Team name" value={x.team} onChange={(team) => edit({ team })} />
          <Input label="Track (optional)" value={x.track} onChange={(track) => edit({ track })} />
        </div>
        <Input label="Team members" value={x.members} onChange={(members) => edit({ members })} placeholder="Asha, Ravi, Meera" maxLength={400} />
        <Textarea label="What they built" rows={3} value={x.description} onChange={(description) => edit({ description })} maxLength={1500} />
        <div className={two}>
          <LinkInput label="GitHub link" value={x.github} onChange={(github) => edit({ github })} placeholder="github.com/team/project" />
          <LinkInput label="Live demo link" value={x.demo} onChange={(demo) => edit({ demo })} />
          <LinkInput label="Video link" value={x.video} onChange={(video) => edit({ video })} />
          <LinkInput label="Slides link" value={x.slidesUrl} onChange={(slidesUrl) => edit({ slidesUrl })} hint="Only if the slides are online already." />
        </div>
        <FileField label="Or upload the slides" value={x.slides} onChange={(slides) => edit({ slides })} />
        <ImageField label="Project picture" folder="projects" name={x.title} value={x.image} onChange={(image) => edit({ image })} />
      </div>
    )} />
  ),
  photos: Photos,
  people: ({ block, set }) => (
    <ListEditor items={block.items} onChange={(items) => set({ items })} create={() => ({ name: '', role: '', photo: null, url: '' })} addLabel="Add person" render={(x, edit) => (
      <div className="space-y-4">
        <div className={two}><Input label="Name" value={x.name} onChange={(name) => edit({ name })} /><Input label="Role" value={x.role} onChange={(role) => edit({ role })} placeholder="Judge, Company" /></div>
        <LinkInput label="Profile link (optional)" value={x.url} onChange={(url) => edit({ url })} />
        <ImageField label="Photo" folder="events" aspect={1} max={900} name={x.name} value={x.photo} onChange={(photo) => edit({ photo })} />
      </div>
    )} />
  ),
  faqs: ({ block, set }) => (
    <ListEditor items={block.items} onChange={(items) => set({ items })} create={() => ({ question: '', answer: '' })} addLabel="Add question" render={(x, edit) => (
      <div className="space-y-4"><Input label="Question" value={x.question} onChange={(question) => edit({ question })} maxLength={300} /><Textarea label="Answer" rows={3} value={x.answer} onChange={(answer) => edit({ answer })} maxLength={4000} /></div>
    )} />
  ),
  sponsors: ({ block, set }) => (
    <ListEditor items={block.items} onChange={(items) => set({ items })} create={() => ({ name: '', logo: null, url: '' })} addLabel="Add sponsor" render={(x, edit) => (
      <div className="space-y-4">
        <div className={two}><Input label="Name" value={x.name} onChange={(name) => edit({ name })} /><LinkInput label="Website (optional)" value={x.url} onChange={(url) => edit({ url })} /></div>
        <ImageField label="Logo" folder="sponsors" max={900} contain name={x.name} value={x.logo} onChange={(logo) => edit({ logo })} />
      </div>
    )} />
  ),
  files: ({ block, set }) => (
    <ListEditor items={block.items} onChange={(items) => set({ items })} create={() => ({ label: '', file: null, url: '' })} addLabel="Add file or link" render={(x, edit) => (
      <div className="space-y-4">
        <Input label="Name" value={x.label} onChange={(label) => edit({ label })} placeholder="Rulebook" />
        <FileField label="File" value={x.file} onChange={(file) => edit({ file })} />
        {!x.file && <LinkInput label="Or a link" value={x.url} onChange={(url) => edit({ url })} />}
      </div>
    )} />
  ),
  cta: ({ block, set }) => (
    <div className="space-y-4">
      <Textarea label="Text" rows={2} value={block.body} onChange={(body) => set({ body })} maxLength={600} />
      <div className={two}><Input label="Button text" value={block.label} onChange={(label) => set({ label })} placeholder="Register now" /><LinkInput label="Button link" value={block.url} onChange={(url) => set({ url })} /></div>
    </div>
  ),
};

export function BlockForm({ block, set, event }) {
  const Form = FORMS[block.type];
  return (
    <div className="space-y-6">
      <div className={two}>
        <Input label="Heading" value={block.title} onChange={(title) => set({ title })} maxLength={120} hint="Also used in the page menu. Leave empty for no heading." />
        <Input label="Short intro (optional)" value={block.intro} onChange={(intro) => set({ intro })} maxLength={600} />
      </div>
      <Form block={block} set={set} event={event} />
      <div className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
        <Toggle label="Show on the event page" checked={block.visible} onChange={(visible) => set({ visible })} />
        <Toggle label="Also show on the home page" hint={!block.visible ? 'Turn on "Show on the event page" first.' : event.onHome ? undefined : 'Works once the event itself is on the home page.'} checked={block.onHome} onChange={(onHome) => set({ onHome })} />
      </div>
    </div>
  );
}
