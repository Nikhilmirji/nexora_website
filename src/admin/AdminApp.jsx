import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CalendarDays, ExternalLink, Handshake, Images, KeyRound, LayoutDashboard, LogOut, Newspaper, PanelsTopLeft, Users } from 'lucide-react';
import { dropEmbedded } from '@/lib/content';
import { api } from './api';
import { AdminStore, useAdmin } from './store';
import Login from './Login';
import Overview from './tabs/Overview';
import Team from './tabs/Team';
import Gallery from './tabs/Gallery';
import Events from './tabs/Events';
import EventEditor from './tabs/EventEditor';
import Blog from './tabs/Blog';
import PostEditor from './tabs/PostEditor';
import Sponsors from './tabs/Sponsors';
import Site from './tabs/Site';
import Settings from './tabs/Settings';

export const BASE = '/nexoraadmin';

const TABS = [
  ['', 'Overview', LayoutDashboard],
  ['team', 'Team', Users],
  ['gallery', 'Gallery', Images],
  ['events', 'Events', CalendarDays],
  ['blog', 'Blog', Newspaper],
  ['sponsors', 'Sponsors', Handshake],
  ['site', 'Site', PanelsTopLeft],
  ['settings', 'Settings', KeyRound],
];

function Shell({ onSignOut, isInitial, onPasswordChanged }) {
  const { okToLeave } = useAdmin();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current = pathname.slice(BASE.length).split('/')[1] || '';

  const go = async (e, to) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (await okToLeave()) navigate(to);
  };
  const tabs = TABS.map(([path, label, Icon]) => {
    const to = path ? `${BASE}/${path}` : BASE;
    const on = current === path;
    return (
      <Link key={label} to={to} onClick={(e) => go(e, to)} aria-current={on ? 'page' : undefined} className={`flex shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-semibold transition-colors max-lg:min-h-14 max-lg:min-w-0 max-lg:flex-1 max-lg:flex-col max-lg:justify-center max-lg:gap-1 max-lg:rounded-none max-lg:px-0 max-lg:text-[10px] max-lg:tracking-tight lg:min-h-11 ${on ? 'bg-primary/12 text-primary' : 'text-text-secondary hover:bg-white/[0.06] hover:text-white'}`}>
        <Icon size={19} /> {label}
      </Link>
    );
  });

  return (
    <div className="min-h-svh bg-bg-dark lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-50 hidden w-60 flex-col border-r border-white/10 bg-surface p-4 lg:flex">
        <div className="mb-7 flex items-center gap-2.5 px-2 pt-2">
          <img src="/assets/logo.png" alt="" width="40" height="40" className="size-10" />
          <span className="font-bold leading-tight text-white">Nexora<span className="block text-xs font-normal text-text-secondary">Admin</span></span>
        </div>
        <nav aria-label="Admin" className="flex flex-col gap-1">{tabs}</nav>
        <div className="mt-auto flex flex-col gap-1">
          <a href="/" target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-text-secondary hover:bg-white/[0.06] hover:text-white"><ExternalLink size={18} /> View website</a>
          <button type="button" onClick={async () => { if (await okToLeave()) onSignOut(); }} className="flex min-h-11 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-text-secondary hover:bg-white/[0.06] hover:text-white"><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      <header className="flex items-center justify-between border-b border-white/10 bg-surface px-4 py-2.5 lg:hidden">
        <span className="flex items-center gap-2 font-bold text-white"><img src="/assets/logo.png" alt="" width="34" height="34" className="size-[34px]" /> Nexora admin</span>
        <span className="flex">
          <a href="/" target="_blank" rel="noopener" aria-label="View website" className="grid size-11 place-items-center text-text-secondary"><ExternalLink size={19} /></a>
          <button type="button" aria-label="Sign out" onClick={async () => { if (await okToLeave()) onSignOut(); }} className="grid size-11 place-items-center text-text-secondary"><LogOut size={19} /></button>
        </span>
      </header>
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-50 flex border-t border-white/10 bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">{tabs}</nav>

      <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-7 sm:px-8 lg:pb-20 lg:pt-10">
        {isInitial && current !== 'settings' && (
          <p className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-yellow/50 bg-yellow/10 px-5 py-3.5 text-sm text-white">
            You are still using the starting password. Change it before the site goes live.
            <Link to={`${BASE}/settings`} className="font-bold text-yellow hover:underline">Change password</Link>
          </p>
        )}
        <Routes>
          <Route path={BASE}>
            <Route index element={<Overview />} />
            <Route path="team" element={<Team />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="gallery/:id" element={<Gallery />} />
            <Route path="events" element={<Events />} />
            <Route path="events/:id" element={<EventEditor />} />
            <Route path="blog" element={<Blog />} />
            <Route path="blog/:id" element={<PostEditor />} />
            <Route path="sponsors" element={<Sponsors />} />
            <Route path="site" element={<Site />} />
            <Route path="settings" element={<Settings onPasswordChanged={onPasswordChanged} />} />
            <Route path="*" element={<Overview />} />
          </Route>
        </Routes>
      </main>
    </div>
  );
}

export default function AdminApp() {
  const [session, setSession] = useState(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    document.title = 'Nexora admin';
    dropEmbedded();
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.append(robots);
    api('/session').then(setSession).catch(() => setSession({ signedIn: false }));
    return () => robots.remove();
  }, []);

  const expired = useCallback(() => setSession((s) => ({ ...s, signedIn: false })), []);
  const signIn = (isInitial) => {
    setSession({ signedIn: true, isInitial });
    setEntered(true);
  };
  const signOut = async () => {
    await api('/logout', { method: 'POST' }).catch(() => {});
    setEntered(false);
    setSession({ signedIn: false });
  };

  if (!session) return <div className="min-h-svh bg-bg-dark" />;
  const inside = session.signedIn || entered;
  return (
    <>
      {inside && (
        <AdminStore onExpired={() => { setEntered(true); expired(); }}>
          <Shell onSignOut={signOut} isInitial={session.isInitial} onPasswordChanged={() => setSession((s) => ({ ...s, isInitial: false }))} />
        </AdminStore>
      )}
      {/* If the login runs out mid-edit, the password box opens on top and nothing typed is lost. */}
      {!session.signedIn && <Login overlay={inside} onSignIn={signIn} />}
    </>
  );
}
