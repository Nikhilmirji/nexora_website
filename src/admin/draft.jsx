import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAdmin } from './store';

// Typing that was never saved, kept while the admin looks at another page or presses the browser's Back button.
const kept = new Map();

/** Holds typing until the admin presses Save. `send` returns the stored version, or null if it failed. */
export function useDraft(name, stored, send) {
  const { setUnsaved, wasDropped } = useAdmin();
  const [draft, setDraft] = useState(() => kept.get(name) ?? stored);
  const [dirty, setDirty] = useState(() => kept.has(name));
  const [saving, setSaving] = useState(false);
  const newest = useRef(draft);
  const open = useRef(dirty);
  useEffect(() => { newest.current = draft; open.current = dirty; });

  useEffect(() => { setUnsaved(name, dirty); }, [dirty, name, setUnsaved]);
  useEffect(() => {
    kept.delete(name);
    return () => {
      if (open.current && !wasDropped()) kept.set(name, newest.current);
      setUnsaved(name, false);
    };
  }, [name, setUnsaved, wasDropped]);

  const edit = useCallback((change) => {
    setDraft((d) => ({ ...d, ...(typeof change === 'function' ? change(d) : change) }));
    setDirty(true);
    setUnsaved(name, true);
  }, [name, setUnsaved]);
  const submit = async (change) => {
    const sent = change ? { ...newest.current, ...change } : newest.current;
    if (change) {
      newest.current = sent;
      setDraft(sent);
      setDirty(true);
    }
    setSaving(true);
    const saved = await send(sent);
    setSaving(false);
    // Anything typed while the save was on its way stays, and still counts as unsaved.
    if (saved && newest.current === sent) {
      setDraft(saved);
      setDirty(false);
      open.current = false;
    }
    return saved;
  };
  const reset = () => {
    setDraft(stored);
    setDirty(false);
  };
  return { draft, edit, dirty, saving, submit, reset };
}

export function SaveBar({ form, label = 'Save changes', children }) {
  return (
    <AnimatePresence>
      {(form.dirty || children) && (
        <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ duration: 0.2 }} className="sticky bottom-[72px] z-40 mt-6 flex flex-wrap items-center justify-end gap-2.5 rounded-2xl border border-white/15 bg-surface-2 px-4 py-3 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] lg:bottom-4">
          <span role="status" className={`mr-auto text-sm font-semibold ${form.dirty ? 'text-yellow max-sm:basis-full' : 'text-text-secondary max-sm:sr-only'}`}>{form.dirty ? 'Not saved yet' : 'All changes saved'}</span>
          {children}
          {form.dirty && <button type="button" className="btn btn-ghost min-h-11 px-4 py-2" disabled={form.saving} onClick={form.reset}>Undo changes</button>}
          <button type="button" className="btn btn-primary min-h-11 px-5 py-2" disabled={!form.dirty || form.saving} onClick={() => form.submit()}>{form.saving ? 'Saving...' : label}</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
