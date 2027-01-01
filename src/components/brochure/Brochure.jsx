import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { BookOpen, Download, Eye, MousePointerClick } from 'lucide-react';
import { fileSize, fileUrl } from '@/lib/media';
import { useContent } from '@/lib/content';
import { Reveal } from '@/components/Section';

const BrochureReader = lazy(() => import('./BrochureReader'));

/**
 * A brochure behind its cover. The cover swings open under the cursor, or with a tap or a key. Then the
 * logo inside switches on, its light runs along the wires to the other page and brings in the text.
 */
function Item({ doc, single, as: Title }) {
  const box = useRef(null);
  const view = useRef(null);
  const [near, setNear] = useState(false);
  const [held, setHeld] = useState(false);
  const [reading, setReading] = useState(false);
  const { settings } = useContent();
  const open = near || held || reading;
  const readable = doc.file.ext === 'pdf';
  const facts = [doc.pages > 0 && `${doc.pages} ${doc.pages === 1 ? 'page' : 'pages'}`, `${doc.file.ext.toUpperCase()}, ${fileSize(doc.file.size)}`].filter(Boolean).join(', ');

  // Opened with a tap or a key, it stays open until the visitor goes on with something else.
  useEffect(() => {
    if (!held || reading) return;
    const away = (e) => { if (!box.current.contains(e.target)) setHeld(false); };
    const onKey = (e) => { if (e.key === 'Escape') setHeld(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', onKey);
    };
  }, [held, reading]);

  const unfold = (e) => {
    setHeld(true);
    // With the keyboard, go on to the first button inside.
    if (e.detail === 0) setTimeout(() => view.current?.focus({ preventScroll: true }), 60);
  };
  const read = () => { setHeld(true); setReading(true); };

  return (
    <Reveal className="relative">
      <div
        ref={box}
        data-brochure={open ? 'open' : 'shut'}
        className="folder"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setNear(true)}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') { setNear(false); if (!reading) setHeld(false); } }}
      >
        <div className="folder-body">
          <span aria-hidden="true" className="folder-ring border-primary" />
          <span aria-hidden="true" className="folder-ring border-accent [animation-delay:1s]" />

          <div inert={!open} className="absolute inset-0 flex flex-col items-center justify-center rounded-r-2xl folder-page border border-white/10 bg-gradient-to-br from-[#12132a] to-[#0a0a14] px-9 py-8 text-center shadow-[0_20px_60px_-20px_color-mix(in_srgb,var(--color-primary)_45%,transparent)]">
            <BookOpen size={34} className="mb-4 shrink-0 text-primary" />
            <Title className="line-clamp-3 text-balance break-words text-2xl font-bold leading-tight text-white">{doc.title}</Title>
            {doc.description && <p className="mt-3 line-clamp-4 text-pretty text-sm leading-relaxed text-text-secondary">{doc.description}</p>}
            <p className="mt-3 text-xs text-text-secondary">{facts}</p>
            <div className="mt-6 flex w-full max-w-48 flex-col gap-3">
              {readable && <button ref={view} type="button" onClick={read} className="btn btn-primary !rounded-full"><Eye size={18} /> View</button>}
              <a ref={readable ? undefined : view} href={fileUrl(doc.file, true)} className="shimmer-pill"><span><Download size={18} /> Download</span></a>
            </div>
          </div>

          <div className="folder-cover">
            <button type="button" aria-expanded={open} aria-label={`Open ${doc.title}`} onClick={unfold} inert={open} className="folder-face rounded-r-2xl border border-l-[3px] border-white/10 border-l-[#4b5063] bg-gradient-to-br from-[#0f0f1f] via-[#1a1a33] to-[#0a0a12] p-6 shadow-[10px_10px_30px_rgba(0,0,0,0.7)]">
              <span className="pointer-events-none absolute inset-3 rounded-xl border border-dashed border-white/10" />
              <span className="mt-6 grid size-28 shrink-0 place-items-center rounded-full border border-white/10 bg-[#2b306f] shadow-[0_0_34px_-4px_color-mix(in_srgb,var(--color-primary)_45%,transparent)]">
                <img src="/assets/logo.png" alt="" width="112" height="112" loading="lazy" className="size-28" />
              </span>
              {single
                ? <span className="mt-7 text-2xl font-black uppercase tracking-[0.2em] text-white">Brochure</span>
                : <span className="mt-7 line-clamp-3 text-balance break-words text-xl font-bold leading-snug text-white">{doc.title}</span>}
              <span className="mt-4 h-1 w-14 shrink-0 bg-gradient-to-r from-transparent via-primary to-transparent" />
              <span className="mt-auto flex flex-col items-center gap-2 pb-5 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
                <span className="hidden [@media(hover:hover)]:inline">Hover to open</span>
                <span className="[@media(hover:hover)]:hidden">Tap to open</span>
                <MousePointerClick size={20} />
              </span>
              <span className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-black/70 via-black/25 to-transparent" />
            </button>
            <div aria-hidden="true" className="folder-face folder-back justify-center rounded-l-2xl border border-r-[3px] border-white/10 border-r-[#4b5063] bg-[radial-gradient(circle_at_50%_38%,#1a1d46,#0b0c1a_62%)]">
              <img src="/assets/logo.png" alt="" width="160" height="160" loading="lazy" className="size-40" />
              <span className="mt-4 px-8">
                <span className="block text-2xl font-black tracking-[0.18em] text-white">NE<span className="text-yellow">X</span>ORA</span>
                <span className="mt-2 line-clamp-2 block text-balance text-xs text-text-secondary">{settings.subtitle}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
      <AnimatePresence>{reading && <Suspense fallback={null}><BrochureReader doc={doc} onClose={() => setReading(false)} /></Suspense>}</AnimatePresence>
    </Reveal>
  );
}

/** Documents to look through on the site, or to download. */
export default function Brochures({ documents, as = 'h3' }) {
  return (
    <div className="flex flex-wrap justify-center gap-x-16 gap-y-16 py-6">
      {documents.map((doc) => <Item key={doc.id} doc={doc} single={documents.length === 1} as={as} />)}
    </div>
  );
}
