import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useContent } from '@/lib/content';
import { Heading } from '@/components/Section';
import { PostArt, PostMeta } from './PostCard';

const TURN_MS = 6000;
const arrow = 'grid size-12 shrink-0 place-items-center rounded-full border border-primary/40 bg-surface text-primary transition-colors hover:bg-primary hover:text-[#02093d]';

function Slide({ post, offset, onPick }) {
  const front = offset === 0;
  return (
    <motion.article
      initial={false}
      animate={{ x: `${offset * 82}%`, scale: front ? 1 : 0.84, opacity: front ? 1 : Math.abs(offset) === 1 ? 0.38 : 0 }}
      transition={{ type: 'spring', stiffness: 170, damping: 26 }}
      aria-hidden={!front}
      inert={!front && Math.abs(offset) > 1}
      style={{ zIndex: 10 - Math.abs(offset) }}
      className="group absolute inset-y-0 left-1/2 -ml-[min(43vw,430px)] w-[min(86vw,860px)] overflow-hidden rounded-3xl border border-white/15 bg-surface shadow-2xl shadow-black/50"
    >
      <PostArt post={post} sizes="(min-width: 1000px) 860px, 86vw" className="absolute inset-0 transition-transform duration-[1200ms] group-hover:scale-[1.03]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#04040c] via-[#04040c]/75 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
        {post.tags.length > 0 && <div className="mb-3 flex flex-wrap gap-2">{post.tags.slice(0, 3).map((t) => <span key={t} className="chip !bg-black/50">{t}</span>)}</div>}
        <h3 className="line-clamp-3 max-w-2xl text-balance break-words text-2xl font-bold leading-tight text-white sm:text-4xl">{post.title}</h3>
        {post.summary && <p className="mt-3 line-clamp-2 max-w-2xl leading-relaxed text-[#c3cbda]">{post.summary}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="btn btn-primary min-h-11">Read the post <ArrowRight size={17} /></span>
          <PostMeta post={post} />
        </div>
      </div>
      {front
        ? <Link to={`/blog/${post.slug}`} aria-label={`Read ${post.title}`} className="absolute inset-0 rounded-3xl !-outline-offset-4" />
        : <button type="button" tabIndex={-1} onClick={onPick} aria-label={`Show ${post.title}`} className="absolute inset-0" />}
    </motion.article>
  );
}

/** Posts the admin chose for the front page. They slide by on their own, and stop while someone is reading. */
export default function HomeBlog() {
  const { posts } = useContent();
  const chosen = posts.filter((p) => p.onHome);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const area = useRef(null);
  const touch = useRef(null);
  const seen = useInView(area, { amount: 0.4 });
  const calm = useReducedMotion();
  const many = chosen.length > 1;
  const running = many && seen && !held && !calm;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setIndex((i) => i + 1), TURN_MS);
    return () => clearTimeout(timer);
  }, [running, index]);

  if (!chosen.length) return null;
  // Two or three posts are repeated, so a slide that goes round the back is never seen doing it.
  const slides = many ? Array.from({ length: Math.ceil(5 / chosen.length) }, () => chosen).flat() : chosen;
  const n = slides.length;
  const half = Math.floor(n / 2);
  const wrap = (value, size) => ((value % size) + size) % size;
  const at = wrap(index, chosen.length);

  return (
    <section id="blog" className="overflow-x-clip py-16">
      <div className="shell"><Heading title="From the Blog" /></div>
      <div
        ref={area}
        role="group"
        aria-roledescription="carousel"
        aria-label="Blog posts"
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false); }}
        onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
        onTouchEnd={(e) => {
          if (!touch.current || !many) return;
          const dx = e.changedTouches[0].clientX - touch.current[0];
          const dy = e.changedTouches[0].clientY - touch.current[1];
          touch.current = null;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) setIndex((i) => i + (dx < 0 ? 1 : -1));
        }}
      >
        <div className="relative h-[460px] touch-pan-y sm:h-[480px]">
          {slides.map((post, i) => {
            const offset = many ? wrap(i - index + half, n) - half : 0;
            return <Slide key={`${post.id}-${i}`} post={post} offset={offset} onPick={() => setIndex((v) => v + offset)} />;
          })}
        </div>
        {many && (
          <div className="mt-7 flex items-center justify-center gap-5">
            <button type="button" className={arrow} onClick={() => setIndex((i) => i - 1)} aria-label="Previous post"><ChevronLeft size={21} /></button>
            <div className="flex items-center">
              {chosen.map((post, i) => (
                <button key={post.id} type="button" aria-label={`Show post ${i + 1}: ${post.title}`} aria-current={i === at || undefined} onClick={() => setIndex((v) => v + i - at)} className="grid h-11 place-items-center px-1">
                  <span className={`block h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-300 ${i === at ? 'w-10 bg-white/20' : 'w-3 bg-white/25 hover:bg-white/50'}`}>
                    {i === at && <motion.span key={`${index}-${running}`} initial={{ scaleX: running ? 0 : 1 }} animate={{ scaleX: 1 }} transition={{ duration: running ? TURN_MS / 1000 : 0, ease: 'linear' }} className="block size-full origin-left rounded-full bg-primary" />}
                  </span>
                </button>
              ))}
            </div>
            <button type="button" className={arrow} onClick={() => setIndex((i) => i + 1)} aria-label="Next post"><ChevronRight size={21} /></button>
          </div>
        )}
      </div>
      <div className="mt-8 text-center"><Link to="/blog" className="btn btn-ghost">See all posts <ArrowRight size={17} /></Link></div>
    </section>
  );
}
