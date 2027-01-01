import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useLenis } from 'lenis/react';
import { Handshake, Mail, Phone, X } from 'lucide-react';
import { useContent } from '@/lib/content';

/** A number typed without a country is an Indian one. */
const dial = (phone) => {
  const digits = phone.replace(/[^\d+]/g, '');
  return `tel:${/^\d{10}$/.test(digits) ? `+91${digits}` : digits}`;
};

function Contacts({ people, email, title, onClose }) {
  const lenis = useLenis();
  const panel = useRef(null);
  const close = useRef(onClose);
  const name = useId();
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const before = document.activeElement;
    panel.current.focus({ preventScroll: true });
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll('a[href],button')];
      const at = items.indexOf(document.activeElement);
      e.preventDefault();
      items[at < 0 && e.shiftKey ? items.length - 1 : (at + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
      lenis?.start();
      before?.focus?.({ preventScroll: true });
    };
  }, [lenis]);

  return (
    <motion.div data-lenis-prevent initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={onClose} className="fixed inset-0 z-[200] grid items-end overflow-y-auto bg-[#030309]/85 sm:place-items-center sm:p-6">
      <motion.div
        ref={panel} role="dialog" aria-modal="true" aria-labelledby={name} tabIndex={-1} onClick={(e) => e.stopPropagation()}
        initial={{ y: 36 }} animate={{ y: 0 }} exit={{ y: 24 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full rounded-t-3xl border border-white/15 bg-surface p-6 pb-8 outline-none sm:max-w-lg sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={name} className="text-2xl font-bold leading-tight text-white sm:text-3xl">{title}</h2>
            {people.length > 0 && <p className="mt-2 text-text-secondary">Call any of us and we will take it from there.</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full text-text-secondary transition-colors hover:bg-white/10 hover:text-white"><X size={21} /></button>
        </div>
        {people.length > 0 && (
          <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
            {people.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-4 sm:gap-5">
                <div className="min-w-0">
                  <p className="font-semibold text-white">{p.name}</p>
                  {p.role && <p className="mt-0.5 text-sm text-yellow">{p.role}</p>}
                </div>
                {p.phone && <a href={dial(p.phone)} aria-label={`Call ${p.name} on ${p.phone}`} className="inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 px-3 text-sm font-semibold sm:gap-2.5 sm:px-4 sm:text-base tabular-nums text-white transition-colors hover:border-primary hover:text-primary"><Phone size={16} className="text-primary" /> {p.phone}</a>}
              </li>
            ))}
          </ul>
        )}
        {email && (
          <div className="mt-6">
            {people.length > 0 && <p className="mb-3 text-sm text-text-secondary">Or write to us</p>}
            <a href={`mailto:${email}`} className="btn btn-primary w-full break-all"><Mail size={18} className="shrink-0" /> {email}</a>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

/** The "Become a sponsor" button, or any other text. It opens the people to talk to, right where the visitor is. */
export default function SponsorButton({ className = 'btn btn-primary', children }) {
  const { sponsors } = useContent();
  const [open, setOpen] = useState(false);
  const people = sponsors.contacts || [];
  const title = sponsors.contactLabel || 'Become a sponsor';
  if (!people.length && !sponsors.email) return children ?? null;
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className}>{children ?? <><Handshake size={18} /> {title}</>}</button>
      {createPortal(<AnimatePresence>{open && <Contacts people={people} email={sponsors.email} title={title} onClose={() => setOpen(false)} />}</AnimatePresence>, document.body)}
    </>
  );
}

/** The introduction the admin wrote. Its last sentence, such as "Reach out to us!", opens the contacts. */
export function SponsorIntro({ className = '' }) {
  const { sponsors } = useContent();
  const parts = sponsors.intro.trim().split(/(?<=[.!?])\s+/);
  const last = parts.pop();
  if (!last) return null;
  const short = sponsors.intro.length <= 110;
  return (
    <p className={`mx-auto text-center ${short ? 'max-w-3xl text-balance text-2xl font-bold leading-snug text-white sm:text-3xl' : 'max-w-2xl text-pretty leading-relaxed text-text-secondary'} ${className}`}>
      {parts.join(' ')}{parts.length > 0 && (short ? <br /> : ' ')}
      <SponsorButton className="font-bold text-primary underline decoration-primary/40 decoration-2 underline-offset-[6px] transition-colors hover:text-white hover:decoration-white">{last}</SponsorButton>
    </p>
  );
}
