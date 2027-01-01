import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Reorder, motion, useDragControls } from 'framer-motion';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, FileText, GripVertical, ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import { icons } from '@/lib/icons';
import { fileSize, fileUrl, sized } from '@/lib/media';
import { newId, uploadDocument } from './api';
import { useAdmin } from './store';
import { usePhotoPicker } from './CropDialog';

const control = 'w-full rounded-lg border border-white/15 bg-[#0d0f22] px-3.5 text-[15px] text-white placeholder:text-white/35 transition-colors hover:border-white/30 focus:border-primary focus:outline-none';

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[13px] leading-snug text-text-secondary">{hint}</span>}
    </label>
  );
}

export const Input = ({ label, hint, value, onChange, className, ...rest }) => (
  <Field label={label} hint={hint} className={className}>
    <input className={`${control} h-11`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
  </Field>
);

const looksLikeLink = (value) => {
  const raw = value.trim();
  if (!raw || /^[/#]/.test(raw)) return true;
  if (/\s/.test(raw)) return false;
  if (/^(mailto|tel):/i.test(raw) || /^[^@:/]+@[^@/]+\.[^@/]+$/.test(raw)) return true;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.');
  } catch {
    return false;
  }
};

export function LinkInput({ hint, value, ...rest }) {
  const ok = looksLikeLink(value ?? '');
  return <Input {...rest} value={value} inputMode="url" autoCapitalize="none" spellCheck={false} aria-invalid={!ok} hint={ok ? hint : <span className="text-danger">This link does not look right, so it will not be saved.</span>} />;
}

export const Textarea = ({ label, hint, value, onChange, className, rows = 4, ...rest }) => (
  <Field label={label} hint={hint} className={className}>
    <textarea className={`${control} py-2.5 leading-relaxed`} rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />
  </Field>
);

export const Select = ({ label, hint, value, onChange, children, className, ...rest }) => (
  <Field label={label} hint={hint} className={className}>
    <select className={`${control} h-11`} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest}>{children}</select>
  </Field>
);

export function Toggle({ label, hint, checked, onChange }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${checked ? 'bg-primary' : 'bg-white/20'}`}
      >
        <span className={`absolute left-1 top-1 size-5 rounded-full transition-transform duration-200 ${checked ? 'translate-x-5 bg-[#02093d]' : 'bg-white'}`} />
      </button>
      <span className="cursor-pointer" onClick={() => onChange(!checked)}>
        <span id={id} className="block text-sm font-semibold leading-8 text-white">{label}</span>
        {hint && <span className="block text-[13px] leading-snug text-text-secondary">{hint}</span>}
      </span>
    </div>
  );
}

export const IconButton = ({ label, danger, className = '', children, ...rest }) => (
  <button type="button" aria-label={label} title={label} className={`grid size-9 shrink-0 place-items-center rounded-lg text-text-secondary transition-colors hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent ${danger ? 'hover:text-danger' : 'hover:text-white'} ${className}`} {...rest}>{children}</button>
);

/** A link that first asks about changes that are not saved. */
export function SafeLink({ to, children, ...rest }) {
  const { okToLeave } = useAdmin();
  const navigate = useNavigate();
  const go = async (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (await okToLeave()) navigate(to);
  };
  return <Link to={to} onClick={go} {...rest}>{children}</Link>;
}

export const BackLink = ({ to, children }) => (
  <SafeLink to={to} className="btn btn-ghost mb-5 min-h-10 px-4 py-2 text-sm"><ArrowLeft size={16} /> {children}</SafeLink>
);

export const IconLink = ({ label, children, ...rest }) => (
  <SafeLink aria-label={label} title={label} className="grid size-9 shrink-0 place-items-center rounded-lg text-text-secondary transition-colors hover:bg-white/10 hover:text-white" {...rest}>{children}</SafeLink>
);

export const Panel = ({ id, title, hint, action, children }) => (
  <section id={id} className="scroll-mt-6 rounded-2xl border border-white/10 bg-surface p-5 sm:p-6">
    {(title || action) && (
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl"><h2 className="text-lg font-bold text-white">{title}</h2>{hint && <p className="mt-1 text-sm leading-relaxed text-text-secondary">{hint}</p>}</div>
        {action}
      </div>
    )}
    {children}
  </section>
);

export const PageHead = ({ title, children }) => (
  <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
    <h1 className="text-3xl font-bold text-white">{title}</h1>
    <div className="flex flex-wrap gap-2.5">{children}</div>
  </div>
);

export const Empty = ({ title, children }) => (
  <div className="rounded-2xl border border-dashed border-white/20 px-6 py-12 text-center">
    <p className="text-lg font-bold text-white">{title}</p>
    <div className="mt-2 text-text-secondary">{children}</div>
  </div>
);

const openModals = [];

export function Modal({ title, onClose, children, footer, narrow, wide }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const me = {};
    openModals.push(me);
    const before = document.activeElement;
    const panel = ref.current;
    if (!panel.contains(document.activeElement)) panel.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (openModals.at(-1) !== me) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
      }
      if (e.key === 'Tab') {
        const items = [...panel.querySelectorAll('a[href],button:not(:disabled),input:not([type=file]),select,textarea,[tabindex="0"]')].filter((el) => el.offsetParent);
        if (!items.length) return;
        if (e.shiftKey && (document.activeElement === items[0] || document.activeElement === panel)) {
          e.preventDefault();
          items.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === items.at(-1)) {
          e.preventDefault();
          items[0].focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      openModals.splice(openModals.indexOf(me), 1);
      if (!openModals.length) document.body.style.overflow = '';
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[300] grid items-end bg-black/75 sm:place-items-center sm:p-6">
      <motion.div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className={`flex max-h-[94svh] w-full flex-col overflow-hidden rounded-t-2xl border border-white/15 bg-surface !outline-none sm:rounded-2xl ${narrow ? 'sm:max-w-md' : wide ? 'sm:max-w-5xl' : 'sm:max-w-2xl'}`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 py-3 pl-6 pr-3">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <IconButton label="Close" onClick={onClose}><X size={20} /></IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2.5 border-t border-white/10 px-5 py-4 sm:px-6">{footer}</div>}
      </motion.div>
    </div>,
    document.body,
  );
}

/** Pick, crop and upload one picture. */
export function ImageField({ label, hint, value, onChange, folder, name, aspect = null, max = 1600, contain }) {
  const { pick, recrop, dialog, busy } = usePhotoPicker({ folder, aspect, max, label: name, onImage: onChange });
  // Very tall pictures, such as a whole brochure page, show their top.
  const ratio = Math.max(0.6, value ? value.width / value.height : aspect || 1.6);
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={pick}
          disabled={busy}
          aria-label={value ? `Change ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
          className="group relative grid place-items-center overflow-hidden rounded-xl border border-dashed border-white/25 bg-[#0d0f22] transition-colors hover:border-primary"
          style={ratio >= 1 ? { width: 168, aspectRatio: ratio } : { height: 150, aspectRatio: ratio }}
        >
          {value ? <img src={sized(value, 480)} alt="" className={`size-full ${contain ? 'object-contain p-2' : 'object-cover object-top'}`} /> : <ImagePlus className="text-text-secondary transition-colors group-hover:text-primary" />}
          {busy > 0 && <span className="absolute inset-0 grid place-items-center bg-black/70 text-sm font-bold text-white">{Math.round(busy * 100)}%</span>}
        </button>
        <div className="flex flex-col items-start gap-1.5">
          <button type="button" onClick={pick} disabled={busy} className="btn btn-ghost min-h-10 px-4 py-2 text-sm">{value ? 'Change photo' : 'Choose photo'}</button>
          {value?.publicId && <button type="button" onClick={() => recrop(value)} disabled={busy} className="px-1 py-1 text-sm font-semibold text-primary hover:underline">Crop again</button>}
          {value && <button type="button" onClick={() => onChange(null)} disabled={busy} className="px-1 py-1 text-sm font-semibold text-danger hover:underline">Remove</button>}
        </div>
      </div>
      {hint && <p className="mt-2 text-[13px] leading-snug text-text-secondary">{hint}</p>}
      {dialog}
    </div>
  );
}

/** PDF or slides. They travel with the website's code, so new ones are added on the club's computer. */
export function FileField({ label, hint, value, onChange }) {
  const { content, fail } = useAdmin();
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const handler = useRef(onChange);
  useEffect(() => { handler.current = onChange; });
  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      // The form may have changed during the upload, so the newest handler is used.
      handler.current(await uploadDocument(file));
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      <div className="flex min-h-14 flex-wrap items-center gap-3 rounded-lg border border-white/15 bg-[#0d0f22] px-3.5 py-2">
        <FileText size={20} className="shrink-0 text-primary" />
        {value
          ? <a href={fileUrl({ ...value, own: true })} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-sm font-semibold text-white hover:text-primary">{value.name} <span className="font-normal text-text-secondary">({fileSize(value.size)})</span></a>
          : <span className="flex-1 text-sm text-text-secondary">{content.live ? 'No file' : busy ? 'Uploading...' : 'PDF, PPT or PPTX, up to 40 MB'}</span>}
        {!content.live && <button type="button" disabled={busy} onClick={() => input.current.click()} className="btn btn-ghost min-h-9 px-3 py-1.5 text-sm"><Upload size={15} /> {busy ? 'Uploading' : value ? 'Replace' : 'Upload'}</button>}
        {value && <IconButton label="Remove file" danger onClick={() => onChange(null)}><Trash2 size={17} /></IconButton>}
      </div>
      {hint && <p className="mt-1.5 text-[13px] text-text-secondary">{hint}</p>}
      <p className="mt-1.5 text-[13px] text-text-secondary">{content.live ? "New files are added in the admin panel on the club's computer, then pushed." : 'A new file goes online with the next push.'}</p>
      <input ref={input} type="file" accept=".pdf,.ppt,.pptx" hidden onChange={(e) => upload(e.target.files[0])} />
    </div>
  );
}

export function IconPicker({ value, onChange, label = 'Icon' }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-white">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1">
        {Object.entries(icons).map(([name, Icon]) => (
          <button key={name} type="button" role="radio" aria-checked={value === name} aria-label={name} title={name} onClick={() => onChange(name)} className={`grid size-9 place-items-center rounded-lg transition-colors ${value === name ? 'bg-primary text-[#02093d]' : 'text-text-secondary hover:bg-white/10 hover:text-white'}`}><Icon size={17} /></button>
        ))}
      </div>
    </div>
  );
}

export const move = (list, from, to) => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
};

/** Pictures in a row: add several at once, change their order, remove them. */
export function PhotoStrip({ items, onChange, folder, label }) {
  const picker = usePhotoPicker({ folder, label, multiple: true, onImage: (image) => onChange((all) => [...all, { id: newId(), image, caption: '', featured: false }]) });
  return (
    <div>
      <ul className="flex flex-wrap gap-2.5">
        {items.map((p, i) => (
          <li key={p.id} className="overflow-hidden rounded-lg border border-white/10 bg-surface-2">
            <img src={sized(p.image, 320)} alt="" className="h-28 w-auto" />
            <span className="flex justify-center">
              <IconButton label="Move left" disabled={i === 0} onClick={() => onChange((all) => move(all, i, i - 1))}><ArrowLeft size={15} /></IconButton>
              <IconButton label="Move right" disabled={i === items.length - 1} onClick={() => onChange((all) => move(all, i, i + 1))}><ArrowRight size={15} /></IconButton>
              <IconButton label="Remove photo" danger onClick={() => onChange((all) => all.filter((x) => x.id !== p.id))}><Trash2 size={15} /></IconButton>
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={picker.pick} className="btn btn-ghost mt-3 min-h-10 border-dashed px-4 py-2 text-sm"><ImagePlus size={16} /> {picker.busy ? `Uploading ${Math.round(picker.busy * 100)}%` : 'Add photos'}</button>
      {picker.dialog}
    </div>
  );
}

function Row({ item, index, count, onMove, onRemove, children, boxed }) {
  const drag = useDragControls();
  return (
    <Reorder.Item value={item} dragListener={false} dragControls={drag} className={`flex items-start gap-1 ${boxed ? 'rounded-xl border border-white/10 bg-white/[0.025] p-3 pl-1 sm:p-4 sm:pl-2' : ''}`}>
      <span onPointerDown={(e) => { e.preventDefault(); drag.start(e); }} title="Drag to reorder" className="grid h-11 w-7 shrink-0 cursor-grab touch-none place-items-center text-white/35 hover:text-white active:cursor-grabbing"><GripVertical size={17} /></span>
      <div className="min-w-0 flex-1">{children}</div>
      <div className={`flex shrink-0 ${boxed ? 'flex-col' : 'items-center pt-1'}`}>
        <IconButton label="Move up" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={16} /></IconButton>
        <IconButton label="Move down" disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={16} /></IconButton>
        <IconButton label="Remove" danger onClick={onRemove}><Trash2 size={16} /></IconButton>
      </div>
    </Reorder.Item>
  );
}

/** A list the admin can add to, reorder by dragging or with arrows, and remove from. */
export function ListEditor({ items, onChange, create, render, addLabel, boxed = true, empty, okToRemove }) {
  const patch = (id, change) => onChange(items.map((i) => (i.id === id ? { ...i, ...change } : i)));
  // The list may change while the admin is still answering the question.
  const newest = useRef(null);
  useEffect(() => { newest.current = { items, onChange }; });
  const remove = async (item) => {
    if (okToRemove && !(await okToRemove(item))) return;
    newest.current.onChange(newest.current.items.filter((x) => x.id !== item.id));
  };
  return (
    <div>
      {items.length === 0 && empty && <p className="mb-3 text-sm text-text-secondary">{empty}</p>}
      <Reorder.Group axis="y" values={items} onReorder={onChange} className={boxed ? 'space-y-3' : 'space-y-2'}>
        {items.map((item, i) => (
          <Row key={item.id} item={item} index={i} count={items.length} boxed={boxed} onMove={(step) => onChange(move(items, i, i + step))} onRemove={() => remove(item)}>
            {render(item, (change) => patch(item.id, change), i)}
          </Row>
        ))}
      </Reorder.Group>
      {addLabel && <button type="button" onClick={() => onChange([...items, { id: newId(), ...create(items) }])} className="btn btn-ghost mt-3 min-h-10 border-dashed px-4 py-2 text-sm"><Plus size={16} /> {addLabel}</button>}
    </div>
  );
}
