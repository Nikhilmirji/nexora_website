import { useNavigate, useParams } from 'react-router-dom';
import { Eye, EyeOff, Send, Trash2 } from 'lucide-react';
import { newId } from '../api';
import { SaveBar, useDraft } from '../draft';
import { toSlug, typedSlug } from '../fresh';
import { useAdmin } from '../store';
import { BackLink, Empty, ImageField, Input, ListEditor, PageHead, Panel, Textarea, Toggle } from '../ui';
import { POST_BLOCKS, PostBlockForm, hasWork } from './postBlocks';

const BASE = '/nexoraadmin/blog';
const two = 'grid gap-5 sm:grid-cols-2';

function Editor({ post }) {
  const { save, confirm, notify } = useAdmin();
  const navigate = useNavigate();
  const form = useDraft(`post:${post.id}`, post, async (draft) => {
    if (!draft.title.trim()) return notify('Give the post a title first.', true) ?? null;
    const saved = await save('posts', (all) => all.map((p) => (p.id === post.id ? draft : p)), draft.published && !post.published ? 'The post is live' : 'Post saved');
    return saved?.find((p) => p.id === post.id) ?? null;
  });
  const { draft, edit } = form;
  // Several uploads can finish at once, so changes always build on the newest version of the block.
  const setBlock = (id) => (change) => edit((d) => ({ blocks: d.blocks.map((b) => (b.id === id ? { ...b, ...(typeof change === 'function' ? change(b) : change) } : b)) }));
  const add = (type) => {
    const block = { id: newId(), type, ...POST_BLOCKS[type].make() };
    edit((d) => ({ blocks: [...d.blocks, block] }));
    setTimeout(() => document.getElementById(`block-${block.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };
  const okToRemove = async (block) => !hasWork(block) || confirm({ title: `Remove this ${POST_BLOCKS[block.type].name.toLowerCase()}?`, body: 'It will be taken out of the post. Nothing changes for visitors until you save.', action: 'Remove', danger: true });
  const remove = async () => {
    if (!(await confirm({ title: `Delete "${post.title}"?`, body: 'The post and its page will be gone. To keep it but hide it, turn off Published instead.', action: 'Delete post', danger: true }))) return;
    if (await save('posts', (all) => all.filter((p) => p.id !== post.id), 'Post deleted')) navigate(BASE);
  };
  const preview = async () => {
    const saved = form.dirty ? await form.submit() : post;
    if (saved) navigate(`/blog/${saved.slug}?preview=1`);
  };
  const publish = async () => {
    if (!draft.blocks.some(hasWork) && !(await confirm({ title: 'Publish an empty post?', body: 'There is no text, picture or video in this post yet.', action: 'Publish anyway' }))) return;
    form.submit({ published: true });
  };

  return (
    <>
      <BackLink to={BASE}>All posts</BackLink>
      <PageHead title={draft.title || 'Untitled post'}>
        {post.published
          ? <button type="button" className="btn btn-ghost" disabled={form.saving} onClick={() => form.submit({ published: false })}><EyeOff size={17} /> Unpublish</button>
          : <button type="button" className="btn btn-primary" disabled={form.saving} onClick={publish}><Send size={17} /> Publish</button>}
        <button type="button" className="btn btn-ghost text-danger" onClick={remove}><Trash2 size={16} /> Delete</button>
      </PageHead>

      <div className="space-y-6">
        <Panel>
          <div className="space-y-6">
            <Input label="Title" value={draft.title} onChange={(title) => edit({ title })} maxLength={140} />
            <ImageField label="Cover picture" folder="blog" max={2200} name={draft.title} value={draft.cover} onChange={(cover) => edit({ cover })} hint="Shown on the front page slide and on top of the post. Wide pictures (16:9) work best." />
            <Textarea label="Short summary" rows={2} value={draft.summary} onChange={(summary) => edit({ summary })} maxLength={300} hint="Shown on cards. Leave empty to use the first lines of the post." />
            <div className={two}>
              <Input label="Written by" value={draft.author} onChange={(author) => edit({ author })} maxLength={80} />
              <Input label="Date" type="date" value={draft.date?.slice(0, 10)} onChange={(date) => edit({ date })} />
              <Input label="Topics" value={draft.tagText ?? draft.tags.join(', ')} onChange={(tagText) => edit({ tagText, tags: tagText.split(',').map((t) => t.trim()).filter(Boolean) })} hint="Up to 6, separated by commas: Workshop, AI" />
              <Input label="Page address" value={draft.slug} onChange={(slug) => edit({ slug: typedSlug(slug) })} onBlur={() => { if (!draft.slug) edit({ slug: toSlug(draft.title) }); }} maxLength={80} autoCapitalize="none" spellCheck={false} hint={`${window.location.host}/blog/${draft.slug}`} />
            </div>
            <Toggle label="Show on the front page" hint={draft.published ? 'Slides across the home page with the other chosen posts.' : 'It appears there once the post is published.'} checked={draft.onHome} onChange={(onHome) => edit({ onHome })} />
          </div>
        </Panel>

        <section aria-label="Content">
          <h2 className="mb-4 text-xl font-bold text-white">Content</h2>
          <ListEditor
            items={draft.blocks}
            onChange={(blocks) => edit({ blocks })}
            okToRemove={okToRemove}
            empty="Nothing here yet. Add the first part below."
            render={(block) => <div id={`block-${block.id}`}><PostBlockForm block={block} set={setBlock(block.id)} title={draft.title} /></div>}
          />
          <div className="mt-4 rounded-2xl border border-dashed border-white/20 p-4">
            <p className="mb-3 text-sm font-semibold text-white">Add to the post</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(POST_BLOCKS).map(([type, { name, icon: Icon }]) => <button key={type} type="button" onClick={() => add(type)} className="btn btn-ghost min-h-10 px-3.5 py-2 text-sm"><Icon size={16} className="text-primary" /> {name}</button>)}
            </div>
          </div>
        </section>
      </div>

      <SaveBar form={form} label="Save post">
        <button type="button" className="btn btn-ghost min-h-11 px-4 py-2" disabled={form.saving} onClick={preview}><Eye size={16} /> {form.dirty ? 'Save and preview' : 'Preview'}</button>
      </SaveBar>
    </>
  );
}

export default function PostEditor() {
  const { id } = useParams();
  const { content } = useAdmin();
  const post = content.posts.find((p) => p.id === id);
  if (!post) return <><BackLink to={BASE}>All posts</BackLink><Empty title="This post no longer exists">It may have been deleted on another device.</Empty></>;
  return <Editor key={post.id} post={post} />;
}
