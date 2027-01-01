import { Link } from 'react-router-dom';
import { longDate } from '@/lib/events';
import Pic from '@/components/Pic';

/** Without a picture, the title's first letters on a soft glow keep the card from looking broken. */
export const PostArt = ({ post, sizes, eager, className = '' }) => (post.cover
  ? <Pic image={post.cover} alt="" sizes={sizes} eager={eager} className={`size-full object-cover ${className}`} />
  : (
    <span className={`grid size-full place-items-center bg-surface-2 bg-[radial-gradient(circle_at_30%_20%,color-mix(in_srgb,var(--color-primary)_28%,transparent),transparent_60%),radial-gradient(circle_at_80%_90%,color-mix(in_srgb,var(--color-accent)_32%,transparent),transparent_60%)] ${className}`}>
      <img src="/assets/logo.png" alt="" width="120" height="120" loading="lazy" className="h-2/5 max-h-32 w-auto opacity-90" />
    </span>
  ));

export const PostMeta = ({ post, className = '' }) => (
  <p className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-text-secondary ${className}`}>
    {[post.author, longDate(post.date), post.minutes && `${post.minutes} min read`].filter(Boolean).map((part, i) => (
      <span key={part} className="flex items-center gap-2.5">{i > 0 && <span aria-hidden="true" className="size-1 rounded-full bg-white/30" />}{part}</span>
    ))}
  </p>
);

export default function PostCard({ post, wide }) {
  return (
    <Link to={`/blog/${post.slug}`} className="edge group block h-full rounded-2xl">
      <article className={`flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface ${wide ? 'lg:grid lg:grid-cols-[1.25fr_1fr]' : ''}`}>
        <div className={`overflow-hidden ${wide ? 'aspect-video lg:aspect-auto lg:min-h-[380px]' : 'aspect-video'}`}>
          <PostArt post={post} eager={wide} sizes={wide ? '(min-width: 1024px) 680px, 92vw' : '(min-width: 1024px) 400px, (min-width: 640px) 46vw, 92vw'} className="transition-transform duration-700 group-hover:scale-[1.03]" />
        </div>
        <div className={`flex flex-1 flex-col p-6 ${wide ? 'lg:justify-center lg:p-10' : ''}`}>
          {post.tags.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{post.tags.slice(0, 3).map((t) => <span key={t} className="chip">{t}</span>)}</div>}
          <h2 className={`text-balance break-words font-bold leading-tight text-white transition-colors group-hover:text-primary ${wide ? 'text-3xl sm:text-4xl' : 'text-xl'}`}>{post.title}</h2>
          {post.summary && <p className={`mt-3 leading-relaxed text-text-secondary ${wide ? 'line-clamp-4' : 'line-clamp-3'}`}>{post.summary}</p>}
          <PostMeta post={post} className={wide ? 'mt-6' : 'mt-auto pt-5'} />
        </div>
      </article>
    </Link>
  );
}
