import { useState } from 'react';
import { useContent } from '@/lib/content';
import { Heading, Reveal } from '@/components/Section';
import PostCard from '@/components/blog/PostCard';
import Footer from '@/components/Footer';

export default function BlogPage() {
  const { posts } = useContent();
  const [tag, setTag] = useState('All');
  const tags = ['All', ...new Set(posts.flatMap((p) => p.tags))];
  const [first, ...rest] = posts.filter((p) => tag === 'All' || p.tags.includes(tag));

  return (
    <>
      <div className="shell min-h-svh pb-24 pt-36">
        <Heading as="h1" title="Nexora Blog" intro={posts.length ? 'News, guides and stories from the club.' : 'The first post is on its way.'} />
        {tags.length > 2 && (
          <div role="group" aria-label="Filter by topic" className="mb-10 flex flex-wrap justify-center gap-2">
            {tags.map((t) => <button key={t} type="button" aria-pressed={t === tag} onClick={() => setTag(t)} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition-colors ${t === tag ? 'border-primary bg-primary text-[#02093d]' : 'border-white/15 text-text-secondary hover:text-white'}`}>{t}</button>)}
          </div>
        )}
        {first && <Reveal key={first.id}><PostCard post={first} wide /></Reveal>}
        {rest.length > 0 && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((p, i) => <Reveal key={p.id} delay={(i % 3) * 0.07}><PostCard post={p} /></Reveal>)}
          </div>
        )}
      </div>
      <Footer />
    </>
  );
}
