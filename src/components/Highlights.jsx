import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useContent } from '@/lib/content';
import { ratioOf } from '@/lib/media';
import Pic from './Pic';
import Lightbox from './Lightbox';
import { Heading } from './Section';

const HEIGHT = 'clamp(170px, 22vw, 260px)';

/** The moving strip on the home page. Shows every gallery photo the admin has starred. */
export default function Highlights() {
  const { gallery } = useContent();
  const [open, setOpen] = useState(-1);
  const photos = useMemo(() => gallery.flatMap((s) => s.photos.filter((p) => p.featured)), [gallery]);
  if (!photos.length) return null;

  // Repeat short sets so one half of the strip is always wider than the screen.
  const width = photos.reduce((sum, p) => sum + ratioOf(p.image), 0);
  const copies = Math.max(1, Math.ceil(11 / width));
  const half = Array.from({ length: copies }, () => photos).flat();

  return (
    <section id="gallery" className="py-16">
      <div className="shell"><Heading title="Events & Highlights" /></div>
      <div className="relative overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
        <div className="marquee flex w-max" style={{ '--marquee-time': `${Math.max(24, width * copies * 4.5)}s` }}>
          {[0, 1].map((side) => (
            <ul key={side} className="flex shrink-0" aria-hidden={side === 1 || undefined}>
              {half.map((photo, i) => {
                const repeat = side === 1 || i >= photos.length;
                return (
                  <li key={i} className="pr-4 md:pr-6" aria-hidden={repeat || undefined}>
                    <button
                      type="button"
                      tabIndex={repeat ? -1 : 0}
                      onClick={() => setOpen(i % photos.length)}
                      aria-label={photo.caption || `Open highlight ${(i % photos.length) + 1}`}
                      className="edge block rounded-xl transition-[scale] duration-300 hover:scale-[1.03]"
                    >
                      <span className="block overflow-hidden rounded-xl border border-primary/25" style={{ height: HEIGHT, aspectRatio: ratioOf(photo.image) }}>
                        <Pic image={photo.image} alt={photo.caption || `Nexora event at NMIT, photo ${(i % photos.length) + 1}`} sizes="(min-width: 1024px) 460px, 320px" className="size-full" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>
      <div className="mt-8 text-center">
        <Link to="/gallery" className="btn btn-ghost">Open the gallery <ArrowRight size={17} /></Link>
      </div>
      <AnimatePresence>
        {open >= 0 && <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} />}
      </AnimatePresence>
    </section>
  );
}
