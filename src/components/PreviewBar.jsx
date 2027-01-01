import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Eye } from 'lucide-react';
import { useContent } from '@/lib/content';

const ADMIN = '/nexoraadmin';

/** Where this page is edited, so the way back always leads to the right place. */
function editorFor(pathname, { events, posts, gallery, teams }) {
  const [first = '', second = ''] = decodeURIComponent(pathname).split('/').filter(Boolean);
  const find = (list, value, key = 'slug') => list.find((x) => x[key] === value)?.id;
  if (!first) return [ADMIN, 'Back to admin'];
  if (first === 'team') {
    const id = find(teams, second, 'label');
    return [`${ADMIN}/team${id ? `?year=${id}` : ''}`, 'Back to the team'];
  }
  if (first === 'blog') return second && find(posts, second) ? [`${ADMIN}/blog/${find(posts, second)}`, 'Back to editing'] : [`${ADMIN}/blog`, 'Back to the blog tab'];
  if (first === 'gallery') return second && find(gallery, second) ? [`${ADMIN}/gallery/${find(gallery, second)}`, 'Back to the album'] : [`${ADMIN}/gallery`, 'Back to the gallery tab'];
  if (first === 'sponsors') return [`${ADMIN}/sponsors`, 'Back to sponsors'];
  if (first === 'events') return [`${ADMIN}/events`, 'Back to events'];
  const event = find(events, first);
  return event ? [`${ADMIN}/events/${event}`, 'Back to editing'] : [ADMIN, 'Back to admin'];
}

export default function PreviewBar() {
  const content = useContent();
  const { pathname } = useLocation();
  const [to, label] = editorFor(pathname, content);
  // Only the draft that is open right now is ever part of a preview.
  const draft = [content.events, content.posts, content.gallery, content.teams].some((list) => list.some((x) => !x.published));
  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] flex items-center justify-center gap-x-5 gap-y-1 bg-yellow px-3 py-2 text-black">
      <p className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-snug"><Eye size={17} className="shrink-0 max-sm:hidden" /> {draft ? 'Draft: only you can see this page.' : 'Preview: this is what visitors see.'}</p>
      <Link to={to} className="flex min-h-10 shrink-0 items-center gap-2 rounded-lg bg-black px-4 text-sm font-bold text-white transition-colors hover:bg-[#1c1c30]"><ArrowLeft size={16} /> {label}</Link>
    </div>
  );
}
