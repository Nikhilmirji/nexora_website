import { useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';
import { fileUrl } from '@/lib/media';
import { countPages } from '@/lib/pdf';
import { SaveBar, useDraft } from '../draft';
import { useAdmin } from '../store';
import { FileField, ImageField, Input, LinkInput, ListEditor, PageHead, Panel, SafeLink, Select, Textarea, Toggle } from '../ui';

const two = 'grid gap-4 sm:grid-cols-2';
const isPhone = (value) => /^\+?\d[\d\s()-]{6,22}$/.test(value.trim());
const isEmail = (value) => /^[^\s@:/]+@[^\s@/]+\.[^\s@/]+$/.test(value.trim());

/** A brochure. A PDF gets its number of pages by itself. */
function DocumentForm({ doc, set }) {
  const { notify } = useAdmin();
  const newest = useRef(null);
  useEffect(() => { newest.current = { doc, set }; });

  const setFile = async (file) => {
    set({ file, pages: 0, title: doc.title || (file ? file.name.replace(/\.\w+$/, '') : '') });
    if (file?.ext !== 'pdf') return;
    try {
      const pages = await countPages(fileUrl({ ...file, own: true }));
      // By now the file may have been replaced or removed.
      if (newest.current.doc.file?.id === file.id) newest.current.set({ pages });
    } catch {
      notify('This PDF could not be opened, so visitors may not be able to read it. Try saving it as a PDF again.', true);
    }
  };

  return (
    <div className="space-y-4">
      <FileField label="File" value={doc.file} onChange={setFile} hint={doc.file && doc.file.ext !== 'pdf' ? 'Visitors can download this. Upload a PDF instead if they should be able to read it on the site.' : undefined} />
      <div className={two}><Input label="Title" value={doc.title} onChange={(title) => set({ title })} placeholder="Sponsorship brochure" maxLength={120} /><Input label="Short description (optional)" value={doc.description} onChange={(description) => set({ description })} maxLength={300} /></div>
      <div className={two}>
        <Toggle label="Show on the website" hint="Visitors find it on the sponsors page." checked={doc.published} onChange={(published) => set({ published })} />
        <Toggle label="Show on the home page" hint={doc.published ? 'Visitors can open, view and download it.' : 'Turn on "Show on the website" first.'} checked={Boolean(doc.onHome)} onChange={(onHome) => set({ onHome })} />
      </div>
    </div>
  );
}

export default function Sponsors() {
  const { content, save, notify, confirm } = useAdmin();
  const form = useDraft('sponsors', content.sponsors, async (draft) => {
    const noFile = draft.documents.find((d) => !d.file);
    if (noFile) return notify(`Upload a file for "${noFile.title || 'the new document'}" first, or remove it.`, true) ?? null;
    if ([...draft.tiers, ...draft.list, ...(draft.contacts || [])].some((x) => !x.name.trim())) return notify('Every category, sponsor and contact person needs a name.', true) ?? null;
    const wrong = (draft.contacts || []).find((c) => c.phone.trim() && !isPhone(c.phone));
    if (wrong) return notify(`The phone number of ${wrong.name} does not look right.`, true) ?? null;
    if (draft.email?.trim() && !isEmail(draft.email)) return notify('The sponsorship email does not look right.', true) ?? null;
    return save('sponsors', draft);
  });
  const { draft, edit } = form;
  const ask = (name) => confirm({ title: `Remove ${name}?`, body: 'Visitors still see it until you save.', action: 'Remove', danger: true });
  return (
    <>
      <PageHead title="Sponsors"><SafeLink to="/sponsors?preview=1" className="btn btn-ghost"><Eye size={17} /> See the page</SafeLink></PageHead>
      <div className="space-y-6">
        <Panel title="Brochures and documents" hint="Each one gets a cover that opens when visitors move over it or tap it, with View and Download inside. The files are part of the website itself.">
          <ListEditor items={draft.documents} onChange={(documents) => edit({ documents })} create={() => ({ title: '', description: '', file: null, pages: 0, published: true, onHome: true })} addLabel="Add document" okToRemove={(d) => !d.file || ask(d.title || d.file.name)} render={(d, set) => <DocumentForm doc={d} set={set} />} />
        </Panel>

        <Panel title="Sponsorship categories" hint="What each level costs and what the sponsor gets.">
          <ListEditor items={draft.tiers} onChange={(tiers) => edit({ tiers })} create={() => ({ name: '', price: '', description: '', perks: [], highlight: false, slots: '' })} addLabel="Add category" okToRemove={(t) => !t.name || ask(t.name)} render={(t, set) => (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Input label="Name" value={t.name} onChange={(name) => set({ name })} placeholder="Title Sponsor" maxLength={60} />
                <Input label="Amount" value={t.price} onChange={(price) => set({ price })} placeholder="₹50,000" maxLength={60} />
                <Input label="Availability (optional)" value={t.slots} onChange={(slots) => set({ slots })} placeholder="1 slot left" maxLength={40} />
              </div>
              <Input label="Short description (optional)" value={t.description} onChange={(description) => set({ description })} maxLength={400} />
              <Textarea label="What they get" rows={5} value={t.perks.join('\n')} onChange={(perks) => set({ perks: perks.split('\n') })} hint="One per line." placeholder={'Logo on the main stage\nStall at the venue\nShout-out on Instagram'} />
              <Toggle label="Highlight this category" checked={t.highlight} onChange={(highlight) => set({ highlight })} />
            </div>
          )} />
        </Panel>

        <Panel title="Our sponsors" hint="Their logos appear on the home page and the sponsors page.">
          <ListEditor items={draft.list} onChange={(list) => edit({ list })} create={() => ({ name: '', tierId: draft.tiers[0]?.id || '', url: '', about: '', logo: null })} addLabel="Add sponsor" okToRemove={(s) => !s.name || ask(s.name)} render={(s, set) => (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Input label="Name" value={s.name} onChange={(name) => set({ name })} maxLength={100} />
                <Select label="Category" value={s.tierId} onChange={(tierId) => set({ tierId })}><option value="">No category</option>{draft.tiers.filter((t) => t.name).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
                <LinkInput label="Website" value={s.url} onChange={(url) => set({ url })} />
              </div>
              <Input label="About (optional)" value={s.about} onChange={(about) => set({ about })} maxLength={400} />
              <ImageField label="Logo" folder="sponsors" max={900} contain name={s.name} value={s.logo} onChange={(logo) => set({ logo })} />
            </div>
          )} />
        </Panel>

        <Panel title="Page text" hint="Visitors can click the last sentence, such as &quot;Reach out to us!&quot;. It opens the people to talk to."><Textarea label="Introduction" rows={3} value={draft.intro} onChange={(intro) => edit({ intro })} maxLength={800} /></Panel>

        <Panel title="Become a sponsor" hint="Visitors who press this button see these people and the email in a popup. Everyone can see the numbers.">
          <div className="space-y-5">
            <div className={two}>
              <Input label="Button text" value={draft.contactLabel} onChange={(contactLabel) => edit({ contactLabel })} placeholder="Become a sponsor" maxLength={40} />
              <Input label="Email" type="email" value={draft.email} onChange={(email) => edit({ email })} placeholder="name@example.com" maxLength={200} />
            </div>
            <ListEditor items={draft.contacts || []} onChange={(contacts) => edit({ contacts })} create={() => ({ name: '', role: '', phone: '' })} addLabel="Add person" okToRemove={(c) => !c.name || ask(c.name)} render={(c, set) => (
              <div className="grid gap-4 sm:grid-cols-3">
                <Input label="Name" value={c.name} onChange={(name) => set({ name })} maxLength={80} />
                <Input label="Role" value={c.role} onChange={(role) => set({ role })} placeholder="President" maxLength={80} />
                <Input label="Phone" type="tel" value={c.phone} onChange={(phone) => set({ phone })} placeholder="+91 98765 43210" maxLength={24} />
              </div>
            )} />
          </div>
        </Panel>
      </div>
      <SaveBar form={form} />
    </>
  );
}
