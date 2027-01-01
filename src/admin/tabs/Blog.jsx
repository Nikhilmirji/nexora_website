import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Eye, Home, Pencil, PenLine, Trash2 } from 'lucide-react';
import { longDate } from '@/lib/events';
import { sized } from '@/lib/media';
import { newId } from '../api';
import { freeSlug, fresh, toSlug, typedSlug } from '../fresh';
import { useAdmin } from '../store';
import { Empty, IconButton, IconLink, Input, Modal, PageHead, SafeLink, Toggle } from '../ui';

const BASE = '/nexoraadmin/blog';
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

function NewPost({ onClose }) {
  const { content, save } = useAdmin();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [typed, setTyped] = useState(null);
  const taken = content.posts.map((p) => p.slug);
  const slug = typed ?? freeSlug(toSlug(title), taken);
  const clash = taken.includes(slug);
  const submit = async () => {
    const post = {
      id: newId(), title: title.trim(), slug, summary: '', cover: null, author: '', date: today(), tags: [], published: false, onHome: false,
      blocks: [{ id: newId(), type: 'text', body: '' }],
    };
    if (await save('posts', (all) => [post, ...all], 'Draft created')) navigate(`${BASE}/${post.id}`);
  };
  return (
    <Modal title="Write a post" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!title.trim() || !slug || clash} onClick={submit}>Start writing</button></>}>
      <div className="space-y-5">
        <Input label="Title" value={title} onChange={setTitle} placeholder="What we learned from our first hackathon" maxLength={140} />
        <Input label="Page address" value={slug} onChange={(v) => setTyped(typedSlug(v))} maxLength={80} autoCapitalize="none" spellCheck={false} hint={clash ? <span className="text-danger">Another post already uses this address.</span> : `The post opens at ${window.location.host}/blog/${slug || '...'}`} />
        <p className="text-sm text-text-secondary">It starts as a draft. Visitors see it only after you publish it.</p>
      </div>
    </Modal>
  );
}

function PostRow({ post }) {
  const { content, save, confirm } = useAdmin();
  const navigate = useNavigate();
  const patch = (change, message) => save('posts', (all) => all.map((p) => (p.id === post.id ? { ...p, ...change } : p)), message);
  const copy = async () => {
    const twin = { ...fresh(post), title: `${post.title} (copy)`.slice(0, 140), slug: freeSlug(post.slug, content.posts.map((p) => p.slug)), published: false, onHome: false };
    if (await save('posts', (all) => [twin, ...all], 'Copied as a draft')) navigate(`${BASE}/${twin.id}`);
  };
  const remove = async () => {
    if (await confirm({ title: `Delete "${post.title}"?`, body: 'The post and its page will be gone. To keep it but hide it, turn off Published instead.', action: 'Delete post', danger: true })) save('posts', (all) => all.filter((p) => p.id !== post.id), 'Post deleted');
  };
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-white/10 bg-surface p-4">
      <SafeLink to={`${BASE}/${post.id}`} className="group flex min-w-0 flex-1 basis-72 items-center gap-4">
        <span className="grid h-16 w-28 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-2 text-white/30">{post.cover ? <img src={sized(post.cover, 320)} alt="" className="size-full object-cover" /> : <PenLine size={22} />}</span>
        <span className="min-w-0">
          <b className="line-clamp-2 text-white group-hover:text-primary">{post.title}</b>
          <span className="block text-sm text-text-secondary">{[longDate(post.date), post.author].filter(Boolean).join(', ')}</span>
        </span>
      </SafeLink>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <Toggle label="Published" checked={post.published} onChange={(published) => patch({ published }, published ? 'The post is live' : 'The post is hidden')} />
        <Toggle label={<span className="inline-flex items-center gap-1.5"><Home size={14} /> On front page</span>} checked={post.onHome} onChange={(onHome) => patch({ onHome }, onHome ? 'Added to the front page' : 'Removed from the front page')} />
        <span className="flex">
          <IconLink label={`View ${post.title}`} to={`/blog/${post.slug}?preview=1`}><Eye size={17} /></IconLink>
          <IconLink label={`Edit ${post.title}`} to={`${BASE}/${post.id}`}><Pencil size={17} /></IconLink>
          <IconButton label={`Duplicate ${post.title}`} onClick={copy}><Copy size={17} /></IconButton>
          <IconButton label={`Delete ${post.title}`} danger onClick={remove}><Trash2 size={17} /></IconButton>
        </span>
      </div>
    </li>
  );
}

export default function Blog() {
  const { content } = useAdmin();
  const [writing, setWriting] = useState(false);
  const { posts } = content;
  const live = posts.filter((p) => p.published);
  return (
    <>
      <PageHead title="Blog">
        {live.length > 0 && <SafeLink to="/blog?preview=1" className="btn btn-ghost"><Eye size={17} /> See the blog</SafeLink>}
        <button type="button" className="btn btn-primary" onClick={() => setWriting(true)}><PenLine size={17} /> Write a post</button>
      </PageHead>
      <p className="-mt-3 mb-6 max-w-2xl text-sm leading-relaxed text-text-secondary">
        {live.length ? 'Newest posts come first. Turn on "On front page" to slide a post across the home page.' : 'The Blog tab and the home page section stay hidden from visitors until you publish a post.'}
      </p>
      {posts.length === 0 && <Empty title="No posts yet">Write about an event, a project or anything the club should know.</Empty>}
      <ul className="space-y-3">{posts.map((p) => <PostRow key={p.id} post={p} />)}</ul>
      {posts.some((p) => p.onHome && !p.published) && <p className="mt-4 text-sm text-yellow">A post chosen for the front page is not published yet, so visitors cannot see it.</p>}
      {writing && <NewPost onClose={() => setWriting(false)} />}
    </>
  );
}
