import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { api } from './api';
import { Modal } from './ui';

const Store = createContext(null);
export const useAdmin = () => useContext(Store);

export function AdminStore({ children, onExpired }) {
  const [content, setContent] = useState(null);
  const [problem, setProblem] = useState('');
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const latest = useRef(null);
  const queue = useRef(Promise.resolve());
  const unsaved = useRef(new Set());
  const dropped = useRef(false);

  const accept = useCallback((next) => {
    latest.current = next;
    setContent(next);
  }, []);

  const load = useCallback(() => api('/content').then(accept).catch((error) => {
    if (error.status === 401) onExpired();
    else setProblem(error.message);
  }), [accept, onExpired]);

  useEffect(() => { load(); }, [load]);

  const notify = useCallback((message, bad = false) => {
    const id = Math.random();
    setToasts((list) => [...list.slice(-2), { id, message, bad }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), bad ? 8000 : 2800);
  }, []);

  /** Every error ends up here, so an expired login always brings back the password screen. */
  const fail = useCallback((error) => {
    if (error.status === 401) onExpired();
    notify(error.message, true);
  }, [notify, onExpired]);

  /** Resolves true when the admin agrees. */
  const confirm = useCallback((options) => new Promise((resolve) => setQuestion({ ...options, resolve })), []);

  /**
   * Saves one section. Pass a value, or a function of the newest value.
   * Saves run one at a time, so quick changes never overwrite each other.
   */
  const save = useCallback((section, change, message = 'Saved') => {
    const isUpdate = typeof change === 'function';
    const put = async () => {
      const before = latest.current;
      const value = isUpdate ? change(before[section]) : change;
      accept({ ...before, [section]: value });
      try {
        const result = await api(`/content/${section}`, { method: 'PUT', body: { value, revision: before.revisions[section] } });
        accept({ ...latest.current, [section]: result.value, revisions: { ...latest.current.revisions, [section]: result.revision } });
        return result.value;
      } catch (error) {
        accept({ ...latest.current, [section]: before[section] });
        throw error;
      }
    };
    const task = queue.current.then(async () => {
      try {
        let saved;
        try {
          saved = await put();
        } catch (error) {
          if (error.status !== 409) throw error;
          // Changed in another tab or on another device: take their version, then add this change to it.
          accept(await api('/content'));
          if (!isUpdate && !(await confirm({ title: 'This was changed somewhere else', body: 'Someone saved this part from another tab or device after you opened it. Saving now replaces their version with yours.', action: 'Save mine', danger: true }))) return null;
          saved = await put();
        }
        if (message) notify(message);
        return saved;
      } catch (error) {
        fail(error);
        return null;
      }
    });
    queue.current = task;
    return task;
  }, [accept, confirm, fail, notify]);

  const answer = (yes) => {
    question.resolve(yes);
    setQuestion(null);
  };

  /** Each open form reports under its own name whether it has unsaved typing. */
  const setUnsaved = useCallback((name, value) => {
    if (value) {
      unsaved.current.add(name);
      dropped.current = false;
    } else unsaved.current.delete(name);
  }, []);
  /** True right after the admin chose to leave without saving, so that typing is not kept. */
  const wasDropped = useCallback(() => dropped.current, []);
  const okToLeave = useCallback(async () => {
    if (!unsaved.current.size) return true;
    const yes = await confirm({ title: 'Leave without saving?', body: 'Your latest changes on this page are not saved yet.', action: 'Leave without saving', danger: true });
    if (yes) {
      unsaved.current.clear();
      dropped.current = true;
    }
    return yes;
  }, [confirm]);

  useEffect(() => {
    const warn = (e) => { if (unsaved.current.size) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  if (problem) {
    return (
      <div className="grid min-h-svh place-items-center px-6 text-center">
        <div><p className="text-lg text-white">{problem}</p><button type="button" className="btn btn-primary mt-5" onClick={() => { setProblem(''); load(); }}>Try again</button></div>
      </div>
    );
  }
  if (!content) return <div className="grid min-h-svh place-items-center" role="status" aria-label="Loading"><span className="size-9 animate-spin rounded-full border-2 border-white/15 border-t-primary" /></div>;

  return (
    <Store.Provider value={{ content, save, notify, fail, confirm, setUnsaved, wasDropped, okToLeave, reload: load, accept }}>
      {children}
      {question && (
        <Modal title={question.title} onClose={() => answer(false)} narrow footer={(
          <>
            <button type="button" className="btn btn-ghost" onClick={() => answer(false)}>Cancel</button>
            <button type="button" autoFocus className={question.danger ? 'btn bg-danger text-black hover:bg-white' : 'btn btn-primary'} onClick={() => answer(true)}>{question.action}</button>
          </>
        )}
        >
          <p className="leading-relaxed text-text-secondary">{question.body}</p>
        </Modal>
      )}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[400] flex flex-col items-center gap-2 lg:bottom-6">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.p key={t.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className={`flex max-w-lg items-center gap-2.5 rounded-xl border bg-surface-2 px-4 py-3 text-sm font-semibold text-white shadow-2xl ${t.bad ? 'border-danger/70' : 'border-ok/50'}`}>
              {t.bad ? <CircleAlert size={18} className="shrink-0 text-danger" /> : <CircleCheck size={18} className="shrink-0 text-ok" />}{t.message}
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </Store.Provider>
  );
}
