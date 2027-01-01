import { Eye } from 'lucide-react';
import { HOME as standard } from '@/lib/seo';
import { SaveBar, useDraft } from '../draft';
import { useAdmin } from '../store';
import { ImageField, Input, LinkInput, ListEditor, PageHead, Panel, SafeLink, Select, Textarea, Toggle } from '../ui';
import { LinkFields } from './Team';

const KINDS = { instagram: 'Instagram', linkedin: 'LinkedIn', twitter: 'Twitter (X)', github: 'GitHub', youtube: 'YouTube', discord: 'Discord', whatsapp: 'WhatsApp', website: 'Website', email: 'Email' };

function Texts() {
  const { content, save } = useAdmin();
  const form = useDraft('settings', content.settings, (draft) => save('settings', draft));
  const { draft, edit } = form;
  const search = draft.search ?? {};
  const note = draft.eventNote ?? {};
  return (
    <div className="space-y-6">
      <Panel title="Top of the home page">
        <div className="space-y-5">
          <Input label="Line under the Nexora name" value={draft.subtitle} onChange={(subtitle) => edit({ subtitle })} maxLength={120} />
          <Textarea label="Prompts that type themselves" rows={5} value={draft.prompts.join('\n')} onChange={(v) => edit({ prompts: v.split('\n') })} hint="One per line, up to 80 letters each." />
          <Toggle label="Interactive background" hint="The circuit board with tool logos and code symbols that lights up around the cursor, and the floating logos on the first screen." checked={draft.interactive} onChange={(interactive) => edit({ interactive })} />
        </div>
      </Panel>
      <Panel title="About us"><Textarea label="Description" rows={6} value={draft.about} onChange={(about) => edit({ about })} maxLength={2000} /></Panel>
      <Panel title="About the club, on event pages" hint="For people who open the page of an event first and do not know Nexora yet. Leave a field empty to use the standard text.">
        <div className="space-y-5">
          <Input label="Heading" value={note.title ?? ''} onChange={(title) => edit({ eventNote: { ...note, title } })} maxLength={80} placeholder="New to Nexora?" />
          <Textarea label="Text" rows={4} value={note.text ?? ''} onChange={(text) => edit({ eventNote: { ...note, text } })} maxLength={1200} placeholder={draft.about} />
        </div>
      </Panel>
      <Panel title="Social links">
        <ListEditor items={draft.socials} onChange={(socials) => edit({ socials })} create={() => ({ kind: 'instagram', url: '' })} addLabel="Add link" render={(s, set) => (
          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
            <Select label="Where" value={s.kind} onChange={(kind) => set({ kind })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
            <LinkInput label="Link" value={s.url} onChange={(url) => set({ url })} />
          </div>
        )} />
      </Panel>
      <Panel title="Google search" hint="How the home page is shown in search results. Leave a field empty to use the built-in text.">
        <div className="space-y-5">
          <Input label="Title" value={search.title ?? ''} onChange={(title) => edit({ search: { ...search, title } })} maxLength={70} placeholder={standard.title} hint="Best with 50 to 60 letters." />
          <Textarea label="Description" rows={3} value={search.description ?? ''} onChange={(description) => edit({ search: { ...search, description } })} maxLength={170} placeholder={standard.description} hint="Best with 120 to 158 letters." />
          <Input label="Google verification code" value={search.google ?? ''} onChange={(google) => edit({ search: { ...search, google } })} maxLength={300} hint="From Google Search Console, under HTML tag. Paste the whole tag or only the code." />
        </div>
      </Panel>
      <SaveBar form={form} />
    </div>
  );
}

function People() {
  const { content, save, notify } = useAdmin();
  const form = useDraft('people', content.people, (draft) => {
    if ([...draft.founding, ...draft.advisors].some((p) => !p.name.trim())) return notify('Every person needs a name.', true) ?? null;
    return save('people', draft);
  });
  const { draft, edit } = form;
  const person = (p, set) => (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Name" value={p.name} onChange={(name) => set({ name })} maxLength={100} /><Input label="Role" value={p.role} onChange={(role) => set({ role })} maxLength={200} /></div>
      <ImageField label="Photo" folder="people" max={1200} name={p.name} value={p.photo} onChange={(photo) => set({ photo })} />
      <details><summary className="cursor-pointer text-sm font-semibold text-primary">Links</summary><div className="mt-4"><LinkFields links={p.links} onChange={(links) => set({ links })} /></div></details>
    </div>
  );
  const create = () => ({ name: '', role: '', photo: null, links: {} });
  return (
    <div className="space-y-6">
      <Panel title="Founding member"><ListEditor items={draft.founding} onChange={(founding) => edit({ founding })} create={create} addLabel="Add founding member" render={person} /></Panel>
      <Panel title="Faculty advisors"><ListEditor items={draft.advisors} onChange={(advisors) => edit({ advisors })} create={create} addLabel="Add faculty advisor" render={person} /></Panel>
      <SaveBar form={form} />
    </div>
  );
}

function Questions() {
  const { content, save } = useAdmin();
  const form = useDraft('faqs', { items: content.faqs }, async ({ items }) => {
    const saved = await save('faqs', items);
    return saved && { items: saved };
  });
  return (
    <div className="space-y-6">
      <Panel title="Common questions">
        <ListEditor items={form.draft.items} onChange={(items) => form.edit({ items })} create={() => ({ question: '', answer: '' })} addLabel="Add question" render={(f, set) => (
          <div className="space-y-4"><Input label="Question" value={f.question} onChange={(question) => set({ question })} maxLength={300} /><Textarea label="Answer" rows={3} value={f.answer} onChange={(answer) => set({ answer })} maxLength={4000} /></div>
        )} />
      </Panel>
      <SaveBar form={form} />
    </div>
  );
}

export default function Site() {
  return (
    <>
      <PageHead title="Site text and faculty"><SafeLink to="/?preview=1" className="btn btn-ghost"><Eye size={17} /> See the home page</SafeLink></PageHead>
      <div className="space-y-6"><Texts /><People /><Questions /></div>
    </>
  );
}
