import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ListTree, X } from 'lucide-react';
import { MAIN, shortNames } from '@/lib/team';

/** The two letters. Leadership is yellow and domains are cyan, like their lines in the tree. */
function Letters({ item, on, className }) {
  const gold = item.id === MAIN;
  const look = on ? (gold ? 'bg-yellow text-[#02093d]' : 'bg-primary text-[#02093d]') : gold ? 'bg-yellow/10 text-yellow' : 'bg-primary/10 text-primary';
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-md text-[11px] font-bold transition-colors ${look} ${className}`}>{item.short}</span>;
}

/**
 * Laptops: a narrow strip of letters on the left edge that opens into the full menu under the cursor.
 * It starts beside the years, above the tree, so it is on the screen in full when the tree comes into view.
 */
function Rail({ items, focus, onPick }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="tree-rail pointer-events-none absolute -top-40 bottom-0 z-30">
      <nav
        aria-label="Parts of the team tree"
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={() => setOpen(false)}
        onFocus={(e) => e.target.matches(':focus-visible') && setOpen(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
        style={{ top: `max(6.5rem, calc(50vh - ${items.length * 20 + 5}px))` }}
        data-lenis-prevent={items.length > 12 || undefined}
        className={`no-scrollbar pointer-events-auto sticky flex max-h-[calc(100svh-8rem)] flex-col gap-1 overflow-y-auto overflow-x-hidden rounded-xl border bg-surface p-1 transition-[width,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none ${
          open ? 'w-52 border-primary/50 shadow-[0_12px_40px_rgba(0,0,0,0.6)]' : 'w-9 border-primary/30 shadow-[0_0_22px_14px_rgba(5,5,16,0.75)]'
        }`}
      >
        {items.map((item) => {
          const on = item.id === focus;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              // Closes after a choice, because the open menu would cover the branch it leads to.
              onClick={() => { setOpen(false); onPick(item.id); }}
              className="group flex h-9 shrink-0 items-center gap-2.5 rounded-lg text-left outline-offset-[-2px] hover:bg-white/[0.07]"
            >
              <Letters item={item} on={on} className="size-[26px]" />
              <span className={`whitespace-nowrap text-sm transition-opacity duration-200 group-hover:text-white ${on ? 'font-bold text-white' : 'text-text-secondary'} ${open ? 'opacity-100' : 'opacity-0'}`}>{item.name}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

/** Phones and tablets: a button that stays at the bottom of the screen while the tree is in view. */
function MenuButton({ items, focus, onPick, raised }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);
  const id = useId();
  const current = items.find((item) => item.id === focus);
  const label = focus ? current.name : 'Domains';

  useEffect(() => {
    if (!open) return;
    const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    const escape = (e) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current.focus({ preventScroll: true });
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="tree-button pointer-events-none absolute inset-x-0 -bottom-14 top-0 z-30 flex-col justify-end">
      <div ref={box} className={`pointer-events-auto sticky w-fit ${raised ? 'bottom-20' : 'bottom-4'}`}>
        <AnimatePresence>
          {open && (
            <motion.nav
              id={id}
              aria-label="Parts of the team tree"
              data-lenis-prevent
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="absolute bottom-full left-0 mb-2.5 flex max-h-[calc(100svh-11rem)] w-60 origin-bottom-left flex-col gap-0.5 overflow-y-auto overscroll-contain rounded-2xl border border-primary/40 bg-surface p-1.5 shadow-[0_16px_50px_rgba(0,0,0,0.7)]"
            >
              {items.map((item) => {
                const on = item.id === focus;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => { setOpen(false); onPick(item.id); }}
                    className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-2 text-left text-[15px] outline-offset-[-2px] active:bg-white/10 ${on ? 'bg-white/[0.07] font-bold text-white' : 'text-text-secondary'}`}
                  >
                    <Letters item={item} on={on} className="size-[30px]" />
                    {item.name}
                  </button>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-label={`${label}, choose a part of the team tree`}
          onClick={() => setOpen(!open)}
          className={`flex min-h-12 items-center gap-2.5 rounded-full border px-4.5 text-sm font-bold shadow-[0_8px_30px_rgba(0,0,0,0.65)] transition-colors ${
            !focus ? 'border-primary/50 bg-surface text-white' : focus === MAIN ? 'border-yellow bg-yellow text-[#02093d]' : 'border-primary bg-primary text-[#02093d]'
          }`}
        >
          {open ? <X size={18} /> : <ListTree size={18} className={focus ? '' : 'text-primary'} />} {label}
        </button>
      </div>
    </div>
  );
}

/** Leads to one part of the tree and back. An empty id is the full tree. */
export default function TeamMenu({ tree, focus, onPick, raised }) {
  const parts = [
    { id: '', name: 'Overall' },
    ...(tree.rows.length || tree.mentors.length ? [{ id: MAIN, name: 'Main' }] : []),
    ...tree.domains,
  ];
  const letters = shortNames(parts.map((part) => part.name));
  const items = parts.map(({ id, name }, i) => ({ id, name, short: letters[i] }));
  return (
    <>
      <Rail items={items} focus={focus} onPick={onPick} />
      <MenuButton items={items} focus={focus} onPick={onPick} raised={raised} />
    </>
  );
}
