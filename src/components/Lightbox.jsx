import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLenis } from 'lenis/react';
import { sized, srcSet } from '@/lib/media';

const button = 'grid size-12 place-items-center rounded-full border border-white/15 bg-black/60 text-white transition-colors hover:border-primary hover:text-primary';

/** Full-screen photo viewer: arrow keys, swipe, and Escape all work. */
export default function Lightbox({ photos, index, onIndex, onClose }) {
  const lenis = useLenis();
  const panel = useRef(null);
  const [way, setWay] = useState(1);
  const photo = photos[index];
  const many = photos.length > 1;
  const move = (step) => {
    setWay(step);
    onIndex((index + step + photos.length) % photos.length);
  };

  const keys = useRef(null);
  useEffect(() => { keys.current = { move, onClose, many }; });

  useEffect(() => {
    const before = document.activeElement;
    panel.current?.focus();
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') keys.current.onClose();
      if (e.key === 'ArrowRight' && keys.current.many) keys.current.move(1);
      if (e.key === 'ArrowLeft' && keys.current.many) keys.current.move(-1);
      if (e.key === 'Tab') {
        const items = [...panel.current.querySelectorAll('button')];
        const at = items.indexOf(document.activeElement);
        e.preventDefault();
        items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      lenis?.start();
      before?.focus?.({ preventScroll: true });
    };
  }, [lenis]);

  // Have the neighbours ready so moving between photos feels instant.
  useEffect(() => {
    if (!many) return;
    for (const step of [1, -1]) {
      const near = photos[(index + step + photos.length) % photos.length];
      const img = new Image();
      img.srcset = srcSet(near.image) || '';
      img.sizes = '92vw';
      img.src = sized(near.image, 1600);
    }
  }, [index, photos, many]);

  if (!photo) return null;
  return createPortal(
    <motion.div
      ref={panel}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption || `Photo ${index + 1} of ${photos.length}`}
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] flex flex-col bg-[#030309]/95 outline-none"
      onClick={onClose}
    >
      <div className="flex items-center justify-between p-4" onClick={(e) => e.stopPropagation()}>
        <p className="px-2 text-sm tabular-nums text-text-secondary">{index + 1} / {photos.length}</p>
        <button type="button" className={button} onClick={onClose} aria-label="Close"><X size={20} /></button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={way}>
          <motion.div
            key={photo.id}
            custom={way}
            variants={{
              enter: (w) => ({ opacity: 0, x: w * 160 }),
              center: { opacity: 1, x: 0 },
              exit: (w) => ({ opacity: 0, x: w * -160 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 300, damping: 34 }}
            drag={many ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_event, info) => { if (Math.abs(info.offset.x) > 80) move(info.offset.x < 0 ? 1 : -1); }}
            className="absolute inset-0 flex items-center justify-center px-3 md:px-24"
          >
            <img
              src={sized(photo.image, 1600)}
              srcSet={srcSet(photo.image)}
              sizes="92vw"
              width={photo.image.width}
              height={photo.image.height}
              alt={photo.caption || ''}
              draggable={false}
              onClick={(e) => e.stopPropagation()}
              className="h-auto max-h-full w-auto max-w-full rounded-lg object-contain"
            />
          </motion.div>
        </AnimatePresence>
        {many && (
          <>
            <button type="button" className={`${button} absolute left-5 top-1/2 -translate-y-1/2 max-md:hidden`} onClick={(e) => { e.stopPropagation(); move(-1); }} aria-label="Previous photo"><ChevronLeft /></button>
            <button type="button" className={`${button} absolute right-5 top-1/2 -translate-y-1/2 max-md:hidden`} onClick={(e) => { e.stopPropagation(); move(1); }} aria-label="Next photo"><ChevronRight /></button>
          </>
        )}
      </div>
      <p className="min-h-16 px-6 py-4 text-center text-sm text-white">{photo.caption}</p>
    </motion.div>,
    document.body,
  );
}
