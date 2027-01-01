import { Link } from 'react-router-dom';
import { CalendarPlus, ImagePlus, PenLine, UserPlus } from 'lucide-react';
import { sized } from '@/lib/media';
import { useAdmin } from '../store';
import { PageHead, Panel } from '../ui';

const BASE = '/nexoraadmin';

export default function Overview() {
  const { content } = useAdmin();
  const { teams, gallery, events, sponsors, posts } = content;
  const slides = posts.filter((p) => p.published && p.onHome);
  const brochures = sponsors.documents.filter((d) => d.published && d.onHome);
  const onHome = events.filter((e) => e.published && e.onHome);
  const starred = gallery.filter((s) => s.published).flatMap((s) => s.photos.filter((p) => p.featured));
  const team = teams.find((t) => t.published);

  return (
    <>
      <PageHead title="Overview" />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[[UserPlus, 'Add a team member', 'team'], [ImagePlus, 'Add gallery photos', 'gallery'], [CalendarPlus, 'Create an event', 'events'], [PenLine, 'Write a blog post', 'blog']].map(([Icon, label, to]) => (
          <Link key={to} to={`${BASE}/${to}`} className="flex min-h-16 items-center gap-4 rounded-2xl border border-white/10 bg-surface px-5 font-semibold text-white transition-colors hover:border-primary hover:text-primary"><Icon size={22} className="text-primary" /> {label}</Link>
        ))}
      </div>
      <Panel title="On the home page now">
        <dl className="space-y-5 text-sm">
          <div>
            <dt className="font-semibold text-white">Events</dt>
            <dd className="mt-1 text-text-secondary">
              {onHome.length ? onHome.map((e) => <Link key={e.id} to={`${BASE}/events/${e.id}`} className="block py-1 text-primary hover:underline">{e.name}</Link>) : 'No event is chosen, so the home page has no events section.'}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-white">Moving photo strip: {starred.length} {starred.length === 1 ? 'photo' : 'photos'}</dt>
            <dd className="mt-2 flex flex-wrap gap-1.5">
              {starred.slice(0, 8).map((p) => <img key={p.id} src={sized(p.image, 160)} alt="" className="h-12 w-auto rounded-md" />)}
              {!starred.length && <span className="text-text-secondary">Star photos in the gallery to show them here.</span>}
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-white">Blog slides</dt>
            <dd className="mt-1 text-text-secondary">{slides.length ? slides.map((p) => <Link key={p.id} to={`${BASE}/blog/${p.id}`} className="block py-1 text-primary hover:underline">{p.title}</Link>) : posts.some((p) => p.published) ? 'No post is chosen for the front page.' : 'No post is published, so the blog is hidden.'}</dd>
          </div>
          <div><dt className="font-semibold text-white">Sponsor brochure</dt><dd className="mt-1 text-text-secondary">{brochures.length ? brochures.map((d) => d.title).join(', ') : 'No document is chosen for the home page.'}</dd></div>
          <div><dt className="font-semibold text-white">Core team</dt><dd className="mt-1 text-text-secondary">{team ? `${team.label}, ${team.members.length} members` : 'No team is published yet.'}</dd></div>
        </dl>
      </Panel>
    </>
  );
}
