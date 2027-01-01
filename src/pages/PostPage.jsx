import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useContent } from '@/lib/content';
import Pic from '@/components/Pic';
import Footer from '@/components/Footer';
import NotFound from '@/components/NotFound';
import { PageLoading } from '@/components/Boot';
import PostBody from '@/components/blog/PostBody';
import PostCard, { PostMeta } from '@/components/blog/PostCard';

// Kept per version of the list, so a post that was edited or switched off meanwhile is never shown from here.
const kept = new WeakMap();

/** Lists carry only the summaries. The body is fetched when a post is opened, once. */
function usePost(slug) {
  const { posts } = useContent();
  const [, refresh] = useState(0);
  const listed = posts.find((p) => p.slug === slug);
  const post = listed?.blocks ? listed : kept.get(listed);

  useEffect(() => {
    if (!listed || post !== undefined) return;
    let gone = false;
    fetch(`/api/posts/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : res.status === 404 ? null : Promise.reject(new Error(String(res.status)))))
      .then((found) => { kept.set(listed, found); }, () => { kept.set(listed, false); })
      .then(() => { if (!gone) refresh((n) => n + 1); });
    return () => { gone = true; };
  }, [post, listed, slug]);

  const retry = () => { kept.delete(listed); refresh((n) => n + 1); };
  return { post, listed, retry };
}

export default function PostPage() {
  const { slug } = useParams();
  const { posts } = useContent();
  const { post, listed, retry } = usePost(slug);
  const shown = post || listed;

  if (!shown) {
    return <NotFound reason="This post was removed, or it is not published yet." to="/blog" label="See all posts" />;
  }
  const more = posts.filter((p) => p.slug !== slug).sort((a, b) => b.tags.filter((t) => shown.tags.includes(t)).length - a.tags.filter((t) => shown.tags.includes(t)).length).slice(0, 3);
  return (
    <>
      <article className="shell min-h-svh pb-20 pt-32">
        <Link to="/blog" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-text-secondary transition-colors hover:text-primary"><ArrowLeft size={17} /> All posts</Link>
        <header className="mx-auto mt-6 max-w-[860px] text-center">
          {shown.tags.length > 0 && <div className="mb-5 flex flex-wrap justify-center gap-2">{shown.tags.map((t) => <span key={t} className="chip">{t}</span>)}</div>}
          <h1 className="text-balance break-words text-4xl font-bold leading-[1.1] text-white sm:text-5xl lg:text-6xl">{shown.title}</h1>
          <PostMeta post={shown} className="mt-6 justify-center" />
        </header>
        {shown.ownCover && <Pic image={shown.cover} alt="" eager sizes="(min-width: 1024px) 960px, 92vw" className="mx-auto mt-10 h-auto max-h-[70svh] w-auto max-w-full rounded-3xl border border-white/10" />}
        <div className="mt-12">
          {post && <PostBody blocks={post.blocks} />}
          {post === undefined && <PageLoading />}
          {post === false && <p className="text-center text-text-secondary">The post could not be loaded. <button type="button" onClick={retry} className="font-bold text-primary hover:underline">Try again</button></p>}
          {post === null && <p className="text-center text-text-secondary">This post is not available any more.</p>}
        </div>
      </article>
      <section className="shell pb-24">
        {more.length > 0 && (
          <>
            <h2 className="mb-7 text-center text-2xl font-bold text-white">More from the blog</h2>
            <div className={`grid gap-6 ${['', 'mx-auto max-w-md', 'mx-auto max-w-3xl sm:grid-cols-2', 'sm:grid-cols-2 lg:grid-cols-3'][more.length]}`}>{more.map((p) => <PostCard key={p.id} post={p} />)}</div>
          </>
        )}
        <div className="mt-10 text-center"><Link to="/blog" className="btn btn-ghost"><ArrowLeft size={17} /> All posts</Link></div>
      </section>
      <Footer />
    </>
  );
}
