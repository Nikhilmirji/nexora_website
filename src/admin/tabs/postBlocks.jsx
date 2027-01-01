import { useEffect, useRef, useState } from 'react';
import { Bold, Code2, FileText, Heading2, Image, Images, Italic, Link2, List, ListOrdered, MousePointerClick, Quote, Text, Trash2, Upload, Video } from 'lucide-react';
import RichText from '@/components/RichText';
import VideoPlayer from '@/components/blog/VideoPlayer';
import { embedOf, toHref } from '@/lib/links';
import { videoPoster } from '@/lib/media';
import { uploadVideo } from '../api';
import { useAdmin } from '../store';
import { FileField, IconButton, ImageField, Input, LinkInput, Modal, PhotoStrip, Textarea } from '../ui';

/** Everything a post can be built from. */
export const POST_BLOCKS = {
  text: { name: 'Text', icon: Text, make: () => ({ body: '' }) },
  image: { name: 'Picture', icon: Image, make: () => ({ image: null, caption: '' }) },
  photos: { name: 'Photo set', icon: Images, make: () => ({ items: [] }) },
  video: { name: 'Video', icon: Video, make: () => ({ url: '', video: null, caption: '' }) },
  link: { name: 'Link button', icon: MousePointerClick, make: () => ({ label: '', url: '', note: '' }) },
  file: { name: 'PDF or slides', icon: FileText, make: () => ({ label: '', file: null }) },
  quote: { name: 'Quote', icon: Quote, make: () => ({ body: '', by: '' }) },
  code: { name: 'Code', icon: Code2, make: () => ({ body: '', language: '' }) },
};

export const hasWork = (b) => Boolean(b.body?.trim() || b.image || b.items?.length || b.video || b.url || b.file);

function LinkDialog({ text, onDone, onClose }) {
  const [label, setLabel] = useState(text);
  const [url, setUrl] = useState('');
  const href = toHref(url);
  const submit = () => { if (href) onDone(`[${(label.trim() || url.trim()).replace(/[[\]]/g, '')}](${href.replace(/\s/g, '%20')})`); };
  return (
    <Modal narrow title="Add a link" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!href} onClick={submit}>Add link</button></>}>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Input label="Words people click" value={label} onChange={setLabel} placeholder="our GitHub" maxLength={200} />
        <LinkInput label="Where it goes" value={url} onChange={setUrl} placeholder="github.com/nexora" hint="A website, an email address, or a page of this site such as /events." />
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

/** Plain typing with buttons for links, bold and lists, and a preview of the result. */
function TextForm({ block, set }) {
  const area = useRef(null);
  const [linking, setLinking] = useState(null);

  // Goes through the browser's own typing, so Ctrl+Z takes it back.
  const replace = (from, to, text, select = [from + text.length, from + text.length]) => {
    const el = area.current;
    el.focus();
    el.setSelectionRange(from, to);
    if (!document.execCommand('insertText', false, text)) set({ body: el.value.slice(0, from) + text + el.value.slice(to) });
    requestAnimationFrame(() => el.setSelectionRange(...select));
  };
  const wrap = (mark, sample) => () => {
    const { selectionStart: a, selectionEnd: b, value } = area.current;
    const inside = value.slice(a, b).trim() || sample;
    replace(a, b, `${mark}${inside}${mark}`, [a + mark.length, a + mark.length + inside.length]);
  };
  const lines = (prefix) => () => {
    const { selectionStart: a, selectionEnd: b, value } = area.current;
    const from = value.lastIndexOf('\n', a - 1) + 1;
    const to = value.indexOf('\n', b) < 0 ? value.length : value.indexOf('\n', b);
    const text = value.slice(from, to).split('\n').map((line, i) => `${prefix(i)}${line.replace(/^\s*(#{1,3}|[-*]|\d+[.)])\s+/, '')}`).join('\n');
    // Lists and headings need an empty line before them to stand apart from the paragraph above.
    const gap = from > 1 && value[from - 2] !== '\n' && !/^\s*([-*]|\d+[.)])\s/.test(value.slice(0, from - 1).split('\n').at(-1)) ? '\n' : '';
    replace(from, to, gap + text);
  };
  const tools = [
    ['Heading', Heading2, lines(() => '## ')], ['Bold', Bold, wrap('**', 'bold text')], ['Italic', Italic, wrap('*', 'italic text')],
    ['Link', Link2, () => { const { selectionStart: a, selectionEnd: b, value } = area.current; setLinking({ a, b, text: value.slice(a, b) }); }],
    ['Bullet list', List, lines(() => '- ')], ['Numbered list', ListOrdered, lines((i) => `${i + 1}. `)],
  ];
  const styled = /(^|\n)\s*(#{1,3}|[-*]|\d+[.)])\s|\*\*|\*\S|`|\]\(|https?:/.test(block.body);
  return (
    <div>
      <div className="overflow-hidden rounded-lg border border-white/15 bg-[#0d0f22] focus-within:border-primary">
        <div role="toolbar" aria-label="Format text" className="flex flex-wrap gap-0.5 border-b border-white/10 p-1">
          {tools.map(([label, Icon, act]) => <IconButton key={label} label={label} onClick={act} onMouseDown={(e) => e.preventDefault()}><Icon size={17} /></IconButton>)}
        </div>
        <textarea ref={area} aria-label="Text" value={block.body} onChange={(e) => set({ body: e.target.value })} maxLength={20000} rows={Math.min(22, Math.max(6, block.body.split('\n').length + 2))} placeholder="Write here. Leave an empty line between paragraphs." className="block w-full resize-y bg-transparent px-4 py-3 text-[15px] leading-relaxed text-white placeholder:text-white/35 !outline-none" />
      </div>
      {styled && (
        <details open className="mt-3 rounded-lg border border-white/10 bg-bg-dark/60 px-4 py-3">
          <summary className="cursor-pointer text-[13px] font-semibold text-text-secondary">How it will look</summary>
          <RichText text={block.body} className="pt-3 text-[15px] text-[#c3cbda] [&_h2]:!text-xl [&_h3]:!text-lg" />
        </details>
      )}
      {linking && <LinkDialog text={linking.text} onClose={() => setLinking(null)} onDone={(text) => { setLinking(null); setTimeout(() => replace(linking.a, linking.b, text)); }} />}
    </div>
  );
}

function VideoForm({ block, set }) {
  const { fail } = useAdmin();
  const [part, setPart] = useState(0);
  const input = useRef(null);
  const newest = useRef(set);
  useEffect(() => { newest.current = set; });
  const upload = async (file) => {
    if (!file) return;
    setPart(0.01);
    try {
      const video = await uploadVideo(file, { folder: 'blog', label: file.name.replace(/\.\w+$/, ''), onProgress: (p) => setPart(Math.max(0.01, p)) });
      newest.current({ video, url: '' });
    } catch (error) {
      fail(error);
    } finally {
      setPart(0);
      if (input.current) input.current.value = '';
    }
  };
  const known = !block.url || embedOf(block.url);
  return (
    <div className="space-y-4">
      {!block.video && <LinkInput label="Video link" value={block.url} onChange={(url) => set({ url })} placeholder="youtube.com/watch?v=..." hint={known ? 'YouTube, Shorts, Vimeo, Instagram and Google Drive links play inside the post.' : 'This site cannot play inside the post, so visitors get a button that opens it.'} />}
      {block.video ? (
        <div className="flex flex-wrap items-center gap-4">
          <img src={videoPoster(block.video, 480)} alt="" className="h-32 w-auto rounded-lg border border-white/10 bg-black" />
          <button type="button" className="btn btn-ghost min-h-10 px-4 py-2 text-sm text-danger" onClick={() => set({ video: null })}><Trash2 size={15} /> Remove video</button>
        </div>
      ) : !block.url && (
        <button type="button" disabled={part > 0} onClick={() => input.current.click()} className="btn btn-ghost min-h-10 border-dashed px-4 py-2 text-sm"><Upload size={15} /> {part > 0 ? (part < 1 ? `Uploading ${Math.round(part * 100)}%` : 'Finishing...') : 'Or upload a video, up to 100 MB'}</button>
      )}
      {block.url && known && <div className="max-w-md"><VideoPlayer url={block.url} title="Preview" key={block.url} /></div>}
      <Input label="Caption (optional)" value={block.caption} onChange={(caption) => set({ caption })} maxLength={300} />
      <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v" hidden onChange={(e) => upload(e.target.files[0])} />
    </div>
  );
}

const two = 'grid gap-4 sm:grid-cols-2';

const FORMS = {
  text: TextForm,
  image: ({ block, set, title }) => (
    <div className="space-y-4">
      <ImageField label="Picture" folder="blog" max={2200} name={title} value={block.image} onChange={(image) => set({ image })} />
      <Input label="Caption (optional)" value={block.caption} onChange={(caption) => set({ caption })} maxLength={300} />
    </div>
  ),
  photos: ({ block, set, title }) => <PhotoStrip items={block.items} folder="blog" label={title} onChange={(change) => set((b) => ({ items: change(b.items) }))} />,
  video: VideoForm,
  link: ({ block, set }) => (
    <div className="space-y-4">
      <div className={two}><Input label="Button text" value={block.label} onChange={(label) => set({ label })} placeholder="See the project" maxLength={80} /><LinkInput label="Link" value={block.url} onChange={(url) => set({ url })} /></div>
      <Input label="Small line under it (optional)" value={block.note} onChange={(note) => set({ note })} maxLength={200} />
    </div>
  ),
  file: ({ block, set }) => (
    <div className="space-y-4">
      <FileField label="File" value={block.file} onChange={(file) => set({ file })} />
      <Input label="Name (optional)" value={block.label} onChange={(label) => set({ label })} placeholder="Slides from the talk" maxLength={120} />
    </div>
  ),
  quote: ({ block, set }) => (
    <div className="space-y-4"><Textarea label="Quote" rows={2} value={block.body} onChange={(body) => set({ body })} maxLength={1000} /><Input label="Who said it (optional)" value={block.by} onChange={(by) => set({ by })} maxLength={120} /></div>
  ),
  code: ({ block, set }) => (
    <div className="space-y-4">
      <Textarea label="Code" rows={8} value={block.body} onChange={(body) => set({ body })} maxLength={20000} spellCheck={false} style={{ fontFamily: 'var(--font-mono)', fontSize: 13.5 }} />
      <Input label="Language (optional)" value={block.language} onChange={(language) => set({ language })} placeholder="python" maxLength={30} className="max-w-60" />
    </div>
  ),
};

export function PostBlockForm({ block, set, title }) {
  const Form = FORMS[block.type];
  const { name, icon: Icon } = POST_BLOCKS[block.type];
  return (
    <div>
      <p className="mb-3 flex items-center gap-2 text-[13px] font-bold text-text-secondary"><Icon size={16} className="text-primary" /> {name}</p>
      <Form block={block} set={set} title={title} />
    </div>
  );
}
