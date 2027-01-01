import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Download, ExternalLink, X } from 'lucide-react';
import { useLenis } from 'lenis/react';
import { fileUrl } from '@/lib/media';
import { openPdf } from '@/lib/pdf';

const round = 'grid size-12 shrink-0 place-items-center rounded-full border border-white/15 bg-black/60 text-white transition-colors hover:border-primary hover:text-primary';

/** One part of a page. It is drawn when it comes near, and let go when it is far away again. */
function Part({ pdf, number, sharp, top, height }) {
  const holder = useRef(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const watch = new IntersectionObserver((seen) => setNear(seen.at(-1).isIntersecting), { root: holder.current.closest('[data-scroll]'), rootMargin: '70% 0px' });
    watch.observe(holder.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    const place = holder.current;
    // Parts that a reader scrolled past are given up, so the ones on the screen are ready sooner.
    const wanted = new AbortController();
    pdf.draw(number, sharp, top, height, wanted.signal).then((canvas) => {
      if (wanted.signal.aborted) return;
      canvas.className = 'block size-full';
      place.replaceChildren(canvas);
    }, () => {});
    return () => { wanted.abort(); place.replaceChildren(); };
  }, [near, pdf, number, sharp, top, height]);

  return <div ref={holder} style={{ aspectRatio: `${sharp} / ${height}` }} />;
}

// Phones refuse very tall pictures, so a page is drawn in parts of this height.
const PART = 1100;

/** All pages below each other, to scroll through. */
function Pages({ pdf, title, onPage }) {
  const stage = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    stage.current.focus({ preventScroll: true });
    const widest = pdf.shapes[0] < 1 ? 1400 : 1040;
    const watch = new ResizeObserver(([entry]) => setWidth(Math.floor(Math.min(entry.contentRect.width, widest))));
    watch.observe(stage.current);
    return () => watch.disconnect();
  }, [pdf]);

  const onScroll = () => {
    const middle = stage.current.getBoundingClientRect().top + stage.current.clientHeight / 2;
    onPage(1 + Math.max(0, [...stage.current.children].findLastIndex((page) => page.getBoundingClientRect().top <= middle)));
  };
  // Sharp enough to zoom in on a phone, without filling its memory.
  const sharp = Math.round(Math.min(2080, Math.max(1200, width * (window.devicePixelRatio || 1))));
  // Very long pages are made to flow into each other. Ordinary ones get a gap.
  const flowing = pdf.shapes[0] > 2.2;
  return (
    <div ref={stage} data-scroll tabIndex={0} aria-label={title} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain !outline-none">
      {width > 0 && pdf.shapes.map((shape, i) => {
        const full = Math.round(sharp * shape);
        return (
          <div key={i} role="img" aria-label={`${title}, page ${i + 1} of ${pdf.count}`} className={`mx-auto ${flowing ? 'bg-black' : 'mb-4 bg-white'}`} style={{ width }}>
            {Array.from({ length: Math.ceil(full / PART) }, (_, n) => <Part key={n} pdf={pdf} number={i + 1} sharp={sharp} top={n * PART} height={Math.min(PART, full - n * PART)} />)}
          </div>
        );
      })}
    </div>
  );
}

/** A PDF that fills the screen. */
export default function BrochureReader({ doc, onClose }) {
  const lenis = useLenis();
  const panel = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [page, setPage] = useState(1);
  const [failed, setFailed] = useState(false);
  const url = fileUrl(doc.file);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    let gone = false;
    let opened = null;
    openPdf(url).then((ready) => {
      opened = ready;
      if (gone) ready.close();
      else setPdf(ready);
    }, () => { if (!gone) setFailed(true); });
    return () => { gone = true; opened?.close(); };
  }, [url]);

  useEffect(() => {
    const before = document.activeElement;
    panel.current?.focus();
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll('a[href],button,[data-scroll]')].filter((item) => item.offsetParent);
      const at = items.indexOf(document.activeElement);
      e.preventDefault();
      items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      lenis?.start();
      before?.focus?.({ preventScroll: true });
    };
  }, [lenis]);

  return createPortal(
    <motion.div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={doc.title} data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex flex-col bg-[#030309]/[0.97] !outline-none">
      <div className="flex items-center gap-2 p-3 sm:p-4">
        <div className="min-w-0 flex-1 pl-2">
          <p className="truncate font-bold text-white">{doc.title}</p>
          {pdf?.count > 1 && <p className="text-sm tabular-nums text-text-secondary">Page {page} of {pdf.count}</p>}
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className={`${round} max-sm:hidden`} aria-label="Open the PDF in a new tab" title="Open the PDF in a new tab"><ExternalLink size={19} /></a>
        <a href={fileUrl(doc.file, true)} className={round} aria-label="Download the PDF" title="Download"><Download size={19} /></a>
        <button type="button" className={round} onClick={onClose} aria-label="Close" title="Close"><X size={20} /></button>
      </div>
      {pdf && <Pages pdf={pdf} title={doc.title} onPage={setPage} />}
      {!pdf && (
        <div className="grid flex-1 place-items-center px-6 text-center">
          {failed
            ? <div><p className="text-lg text-white">This document could not be opened here.</p><a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5"><ExternalLink size={17} /> Open the PDF</a></div>
            : <div role="status"><span className="mx-auto block size-9 animate-spin rounded-full border-2 border-white/15 border-t-primary" /><p className="mt-4 text-text-secondary">Opening...</p></div>}
        </div>
      )}
    </motion.div>,
    document.body,
  );
}
