import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, Eye, ImagePlus, Images, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { longDate } from '@/lib/events';
import { sized } from '@/lib/media';
import { newId } from '../api';
import { usePhotoPicker } from '../CropDialog';
import { useAdmin } from '../store';
import { BackLink, Empty, IconButton, IconLink, Input, Modal, PageHead, SafeLink, Select, Textarea, Toggle, move } from '../ui';

const BASE = '/nexoraadmin/gallery';

const askDelete = (album) => ({ title: `Delete ${album.title}?`, body: `The album and its ${album.photos.length} photos will be removed from the site. To keep it but hide it, turn off "Show on the website" instead.`, action: 'Delete album', danger: true });

function AlbumDialog({ album, onClose, onSaved }) {
  const { save } = useAdmin();
  const [draft, setDraft] = useState(album);
  const set = (change) => setDraft((d) => ({ ...d, ...change }));
  const isNew = !album.title;
  const submit = async () => {
    const { photos, ...details } = draft;
    const done = await save('gallery', (all) => (isNew ? [{ ...details, photos }, ...all] : all.map((a) => (a.id === album.id ? { ...a, ...details } : a))), `${draft.title} saved`);
    if (done) onSaved(draft.id);
  };
  return (
    <Modal title={isNew ? 'New album' : `Edit ${album.title}`} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!draft.title.trim()} onClick={submit}>{isNew ? 'Create album' : 'Save album'}</button></>}>
      <div className="space-y-5">
        <Input label="Album name" placeholder="Orientation Day" value={draft.title} onChange={(title) => set({ title })} maxLength={100} />
        <Input label="Date (optional)" type="date" value={draft.date?.slice(0, 10)} onChange={(date) => set({ date })} />
        <Textarea label="Description (optional)" rows={3} value={draft.description} onChange={(description) => set({ description })} maxLength={600} />
        <Toggle label="Show on the website" checked={draft.published} onChange={(published) => set({ published })} />
      </div>
    </Modal>
  );
}

function PhotoDialog({ photo, album, albums, onChange, onMove, onRemove, onClose }) {
  const [caption, setCaption] = useState(photo.caption);
  const [to, setTo] = useState(album.id);
  const { recrop, dialog, busy } = usePhotoPicker({ folder: 'gallery', label: album.title, onImage: (image) => onChange({ image }, 'New crop saved') });
  const submit = async () => {
    if (caption !== photo.caption && !(await onChange({ caption }, 'Photo saved'))) return;
    if (to !== album.id && !(await onMove(to))) return;
    onClose();
  };
  return (
    <Modal title="Photo" onClose={onClose} footer={(
      <>
        <button type="button" className="btn btn-ghost mr-auto text-danger" onClick={onRemove}><Trash2 size={16} /> Delete</button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={submit}>Save photo</button>
      </>
    )}
    >
      <div className="space-y-5">
        <img src={sized(photo.image, 1080)} alt="" className="mx-auto max-h-[42svh] w-auto max-w-full rounded-xl" />
        <button type="button" className="btn btn-ghost min-h-10 px-4 py-2 text-sm" disabled={Boolean(busy)} onClick={() => recrop(photo.image)}>{busy ? `Uploading ${Math.round(busy * 100)}%` : 'Crop again'}</button>
        <Input label="Caption (optional)" value={caption} onChange={setCaption} maxLength={200} />
        {albums.length > 1 && <Select label="Album" value={to} onChange={setTo}>{albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</Select>}
        <Toggle label="Show in the moving strip on the home page" checked={photo.featured} onChange={(featured) => onChange({ featured }, featured ? 'Added to the home page' : 'Removed from the home page')} />
      </div>
      {dialog}
    </Modal>
  );
}

function Album({ album }) {
  const { content, save, confirm } = useAdmin();
  const navigate = useNavigate();
  const [open, setOpen] = useState(null);
  const [editing, setEditing] = useState(false);
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(false);
  const update = (change, message = '') => save('gallery', (all) => all.map((a) => (a.id === album.id ? { ...a, photos: change(a.photos) } : a)), message);
  const picker = usePhotoPicker({
    folder: 'gallery', label: album.title, multiple: true,
    onImage: (image) => update((photos) => [...photos, { id: newId(), image, caption: '', featured: false }], 'Photo added'),
  });
  const patch = (id, change, message) => update((photos) => photos.map((p) => (p.id === id ? { ...p, ...change } : p)), message);
  const remove = async (photo) => {
    if (await confirm({ title: 'Delete this photo?', body: `It will be removed from ${album.title}${photo.featured ? ' and from the home page' : ''}.`, action: 'Delete photo', danger: true })) {
      setOpen(null);
      update((photos) => photos.filter((p) => p.id !== photo.id), 'Photo deleted');
    }
  };
  const moveTo = (id, target) => save('gallery', (all) => {
    const photo = all.find((a) => a.id === album.id)?.photos.find((p) => p.id === id);
    if (!photo) return all;
    return all.map((a) => (a.id === album.id ? { ...a, photos: a.photos.filter((p) => p.id !== id) } : a.id === target ? { ...a, photos: [...a.photos, photo] } : a));
  }, 'Photo moved');
  const drop = (targetId) => {
    if (dragged && dragged !== targetId) update((photos) => move(photos, photos.findIndex((p) => p.id === dragged), photos.findIndex((p) => p.id === targetId)));
    setDragged(null);
  };
  const current = album.photos.find((p) => p.id === open);

  return (
    <>
      <BackLink to={BASE}>All albums</BackLink>
      <PageHead title={album.title}>
        <button type="button" className="btn btn-ghost text-danger" onClick={async () => {
          if (!(await confirm(askDelete(album)))) return;
          if (await save('gallery', (all) => all.filter((a) => a.id !== album.id), `${album.title} deleted`)) navigate(BASE);
        }}><Trash2 size={16} /> Delete album</button>
        <SafeLink to={`/gallery/${album.slug}?preview=1`} className="btn btn-ghost"><Eye size={17} /> See the page</SafeLink>
        <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}><Pencil size={16} /> Edit album</button>
        <button type="button" className="btn btn-primary" onClick={picker.pick}><ImagePlus size={17} /> Add photos</button>
      </PageHead>
      <p className="-mt-3 mb-6 max-w-2xl text-sm leading-relaxed text-text-secondary">Tap the star to put a photo in the moving strip on the home page. Drag photos to change their order.</p>
      <div
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setOver(false); picker.open([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))); } }}
        className={`rounded-2xl border border-dashed p-3 transition-colors ${over ? 'border-primary bg-primary/10' : 'border-white/15'}`}
      >
        {picker.busy > 0 && <p role="status" className="mb-3 rounded-lg bg-primary/12 px-4 py-2.5 text-sm font-semibold text-primary">Uploading photo, {Math.round(picker.busy * 100)}%</p>}
        {album.photos.length === 0 && !picker.busy && <button type="button" onClick={picker.pick} className="grid w-full place-items-center gap-3 py-16 text-text-secondary hover:text-white"><ImagePlus size={34} className="text-primary" /> Choose photos, or drop them here</button>}
        <ul className="flex flex-wrap gap-3">
          {album.photos.map((photo) => (
            <li
              key={photo.id}
              draggable
              onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); setDragged(photo.id); }}
              onDragEnd={() => setDragged(null)}
              onDragOver={(e) => dragged && e.preventDefault()}
              onDrop={() => drop(photo.id)}
              className={`group relative h-36 overflow-hidden rounded-xl bg-surface-2 sm:h-44 ${dragged === photo.id ? 'opacity-40' : ''}`}
              style={{ aspectRatio: photo.image.width / photo.image.height }}
            >
              <button type="button" onClick={() => setOpen(photo.id)} aria-label={`Edit photo${photo.caption ? `: ${photo.caption}` : ''}`} className="block size-full"><img src={sized(photo.image, 480)} alt="" loading="lazy" draggable={false} className="size-full object-cover transition-opacity group-hover:opacity-80" /></button>
              <button type="button" aria-pressed={photo.featured} aria-label="Show on the home page" title={photo.featured ? 'On the home page' : 'Show on the home page'} onClick={() => patch(photo.id, { featured: !photo.featured }, photo.featured ? 'Removed from the home page' : 'Added to the home page')} className={`absolute right-1.5 top-1.5 grid size-10 place-items-center rounded-lg bg-black/70 ${photo.featured ? 'text-yellow' : 'text-white/80 hover:text-yellow'}`}><Star size={18} fill={photo.featured ? 'currentColor' : 'none'} /></button>
            </li>
          ))}
        </ul>
      </div>
      {current && <PhotoDialog key={current.id} photo={current} album={album} albums={content.gallery} onChange={(change, message) => patch(current.id, change, message)} onMove={(target) => moveTo(current.id, target)} onRemove={() => remove(current)} onClose={() => setOpen(null)} />}
      {editing && <AlbumDialog album={album} onClose={() => setEditing(false)} onSaved={() => setEditing(false)} />}
      {picker.dialog}
    </>
  );
}

export default function Gallery() {
  const { id } = useParams();
  const { content, save, confirm } = useAdmin();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(null);
  const [editing, setEditing] = useState(null);
  const albums = content.gallery;
  const album = albums.find((a) => a.id === id);
  if (album) return <Album key={album.id} album={album} />;

  const patch = (target, change, message) => save('gallery', (all) => all.map((a) => (a.id === target ? { ...a, ...change } : a)), message);
  const start = () => setCreating({ id: newId(), title: '', slug: '', date: '', description: '', published: true, photos: [] });
  return (
    <>
      <PageHead title="Gallery">
        {albums.length > 0 && <SafeLink to="/gallery?preview=1" className="btn btn-ghost"><Eye size={17} /> See the page</SafeLink>}
        <button type="button" className="btn btn-primary" onClick={start}><Plus size={17} /> New album</button>
      </PageHead>
      {albums.length === 0 && <Empty title="No albums yet">Make one for each day or event, for example Orientation Day.</Empty>}
      <ul className="space-y-3">
        {albums.map((a, i) => {
          const starred = a.photos.filter((p) => p.featured).length;
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-surface p-3 sm:flex-nowrap">
              <SafeLink to={`${BASE}/${a.id}`} className="group flex min-w-0 flex-1 basis-full items-center gap-4 rounded-xl sm:basis-auto">
                <span className="flex h-20 w-36 shrink-0 overflow-hidden rounded-lg bg-surface-2">
                  {a.photos.length ? a.photos.slice(0, 2).map((p) => <img key={p.id} src={sized(p.image, 320)} alt="" className="h-full min-w-0 flex-1 object-cover" />) : <Images className="m-auto text-white/30" />}
                </span>
                <span className="min-w-0">
                  <b className="block truncate text-lg text-white group-hover:text-primary">{a.title}</b>
                  <span className="block text-sm text-text-secondary">{a.photos.length} {a.photos.length === 1 ? 'photo' : 'photos'}{starred > 0 && a.published && `, ${starred} on the home page`}</span>
                  <span className="block text-sm text-text-secondary">{longDate(a.date)}</span>
                </span>
              </SafeLink>
              <Toggle label="Published" checked={a.published} onChange={(published) => patch(a.id, { published }, published ? `${a.title} is live` : `${a.title} is hidden`)} />
              <div className="flex max-sm:ml-auto sm:ml-3">
                <IconButton label="Move up" disabled={i === 0} onClick={() => save('gallery', (all) => move(all, i, i - 1), '')}><ArrowUp size={17} /></IconButton>
                <IconButton label="Move down" disabled={i === albums.length - 1} onClick={() => save('gallery', (all) => move(all, i, i + 1), '')}><ArrowDown size={17} /></IconButton>
                <IconLink label={`View ${a.title}`} to={`/gallery/${a.slug}?preview=1`}><Eye size={17} /></IconLink>
                <IconButton label={`Edit ${a.title}`} onClick={() => setEditing(a)}><Pencil size={17} /></IconButton>
                <IconButton label={`Delete ${a.title}`} danger onClick={async () => { if (await confirm(askDelete(a))) save('gallery', (all) => all.filter((x) => x.id !== a.id), `${a.title} deleted`); }}><Trash2 size={17} /></IconButton>
              </div>
            </li>
          );
        })}
      </ul>
      {editing && <AlbumDialog album={editing} onClose={() => setEditing(null)} onSaved={() => setEditing(null)} />}
      {creating && <AlbumDialog album={creating} onClose={() => setCreating(null)} onSaved={(created) => { setCreating(null); navigate(`${BASE}/${created}`); }} />}
    </>
  );
}
