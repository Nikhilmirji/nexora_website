import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { visibleTo } from './visible';

const ContentContext = createContext(null);

/** In production the server sends the content inside the page, so nothing has to load. */
function embedded() {
  const node = document.getElementById('nexora-content');
  if (!node) return null;
  // Read once: coming back from the admin panel must show what was just changed there.
  node.remove();
  try {
    return JSON.parse(node.textContent);
  } catch {
    return null;
  }
}

/** The admin panel edits this content, so a copy sent with the page is out of date from then on. */
export const dropEmbedded = () => document.getElementById('nexora-content')?.remove();

const wantsPreview = () => new URLSearchParams(window.location.search).get('preview') === '1';

const load = (signal) => fetch(`/api/content${wantsPreview() ? '?preview=1' : ''}`, { signal })
  .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))));

export function ContentProvider({ children, fallback }) {
  const [content, setContent] = useState(() => (wantsPreview() ? null : embedded()));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { pathname } = useLocation();
  // A preview holds every draft. It shows what visitors see, and the draft at this address if there is one.
  const shown = useMemo(() => (content?.preview ? visibleTo(content, pathname) : content), [content, pathname]);

  useEffect(() => {
    if (content) return;
    const stop = new AbortController();
    load(stop.signal)
      .then(setContent)
      .catch((error) => { if (error.name !== 'AbortError') setFailed(true); });
    return () => stop.abort();
  }, [content, attempt]);

  // Someone who comes back to this tab sees what was changed in the meantime, without reloading.
  useEffect(() => {
    let last = Date.now();
    const look = () => {
      if (document.hidden || Date.now() - last < 3000) return;
      last = Date.now();
      load().then((next) => setContent((now) => (now && now.updatedAt !== next.updatedAt ? next : now))).catch(() => {});
    };
    window.addEventListener('focus', look);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.removeEventListener('focus', look);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);

  if (!content) {
    return fallback({ failed, retry: () => { setFailed(false); setAttempt((n) => n + 1); } });
  }
  return <ContentContext.Provider value={shown}>{children}</ContentContext.Provider>;
}

export const useContent = () => useContext(ContentContext);
