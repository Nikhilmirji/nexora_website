import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ratioOf } from '@/lib/media';
import Pic from './Pic';
import Lightbox from './Lightbox';

/**
 * Rows of photos that share one height. Each photo keeps its own shape, so
 * portraits stay portrait, landscapes stay landscape, and nothing is cut off.
 */
export default function PhotoWall({ photos, centered, title = 'Club life' }) {
  const [open, setOpen] = useState(-1);
  return (
    <>
      <ul className={`flex flex-wrap gap-2.5 sm:gap-3.5 [--row:150px] sm:[--row:220px] lg:[--row:270px] ${centered ? 'justify-center' : ''}`}>
        {photos.map((photo, i) => {
          const ratio = ratioOf(photo.image);
          return (
            <motion.li
              key={photo.id}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ duration: 0.5, delay: (i % 5) * 0.06, ease: [0.16, 1, 0.3, 1] }}
              style={{ flexGrow: ratio * 100, flexBasis: `calc(var(--row) * ${ratio})`, maxWidth: `calc(var(--row) * ${ratio * (centered ? 1.25 : 1.7)})` }}
            >
              <button
                type="button"
                onClick={() => setOpen(i)}
                aria-label={photo.caption ? `Open photo: ${photo.caption}` : `Open photo ${i + 1}`}
                className="edge group relative block w-full rounded-xl"
                style={{ aspectRatio: ratio }}
              >
                <span className="absolute inset-0 overflow-hidden rounded-xl">
                  <Pic image={photo.image} alt={photo.caption || `${title} at Nexora, NMIT, photo ${i + 1}`} sizes={`(min-width: 1024px) ${Math.round(ratio * 340)}px, (min-width: 640px) ${Math.round(ratio * 280)}px, ${ratio > 1.2 ? '92vw' : '46vw'}`} className="size-full transition-[scale,opacity] duration-500 group-hover:scale-[1.04]" />
                  {photo.caption && (
                    <span className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/85 to-transparent px-3 pb-2.5 pt-8 text-left text-sm text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                      {photo.caption}
                    </span>
                  )}
                </span>
              </button>
            </motion.li>
          );
        })}
        {!centered && <li aria-hidden="true" className="h-0 grow-[9999] basis-0" />}
      </ul>
      <AnimatePresence>
        {open >= 0 && <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} />}
      </AnimatePresence>
    </>
  );
}
