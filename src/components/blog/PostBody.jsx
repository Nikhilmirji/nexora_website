import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Check, Copy, Download, FileText } from 'lucide-react';
import { fileSize, fileUrl } from '@/lib/media';
import Pic from '@/components/Pic';
import PhotoWall from '@/components/PhotoWall';
import Lightbox from '@/components/Lightbox';
import RichText, { SmartLink } from '@/components/RichText';
import VideoPlayer from './VideoPlayer';

const Caption = ({ children }) => (children ? <figcaption className="mt-3 text-center text-sm text-text-secondary">{children}</figcaption> : null);

function ImageBlock({ block }) {
  const [open, setOpen] = useState(false);
  return (
    <figure>
      <button type="button" onClick={() => setOpen(true)} aria-label={block.caption ? `Open picture: ${block.caption}` : 'Open picture'} className="mx-auto block w-fit max-w-full cursor-zoom-in">
        <Pic image={block.image} alt={block.caption} sizes="(min-width: 860px) 800px, 92vw" className="h-auto max-h-[85svh] w-auto max-w-full rounded-2xl border border-white/10" />
      </button>
      <Caption>{block.caption}</Caption>
      <AnimatePresence>{open && <Lightbox photos={[{ id: block.id, image: block.image, caption: block.caption }]} index={0} onIndex={() => {}} onClose={() => setOpen(false)} />}</AnimatePresence>
    </figure>
  );
}

function CodeBlock({ block }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(block.body);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Copying is blocked on some browsers. The code can still be selected by hand.
    }
  };
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#070816]">
      <div className="flex min-h-11 items-center justify-between border-b border-white/10 pl-5 pr-2">
        <span className="font-mono text-xs text-text-secondary">{block.language || 'code'}</span>
        <button type="button" onClick={copy} className="flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-text-secondary hover:text-primary">{copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}</button>
      </div>
      <pre data-lenis-prevent className="overflow-x-auto p-5 font-mono text-[13.5px] leading-relaxed text-[#d5e2f5]"><code>{block.body}</code></pre>
    </div>
  );
}

const VIEWS = {
  text: ({ block }) => <RichText text={block.body} className="text-lg text-[#c3cbda]" />,
  image: ImageBlock,
  photos: ({ block }) => <PhotoWall photos={block.items} centered />,
  video: ({ block }) => <figure><VideoPlayer video={block.video} url={block.url} title={block.caption || 'Video'} /><Caption>{block.caption}</Caption></figure>,
  link: ({ block }) => (
    <SmartLink url={block.url} className="group flex min-h-18 items-center gap-4 rounded-2xl border border-primary/35 bg-primary/[0.07] px-6 py-4 transition-colors hover:border-primary hover:bg-primary/[0.13]">
      <span className="min-w-0 flex-1"><b className="block text-lg text-white">{block.label || block.url.replace(/^https?:\/\//, '')}</b>{block.note && <span className="mt-0.5 block text-sm text-text-secondary">{block.note}</span>}</span>
      <ArrowUpRight className="shrink-0 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
    </SmartLink>
  ),
  file: ({ block }) => (
    <a href={fileUrl(block.file)} target="_blank" rel="noopener noreferrer" className="group flex min-h-18 items-center gap-4 rounded-2xl border border-white/10 bg-surface px-6 py-4 transition-colors hover:border-primary/60">
      <FileText className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1 font-semibold text-white">{block.label || block.file.name}<span className="block text-sm font-normal text-text-secondary">{block.file.ext.toUpperCase()}, {fileSize(block.file.size)}</span></span>
      <Download size={19} className="shrink-0 text-text-secondary group-hover:text-primary" />
    </a>
  ),
  quote: ({ block }) => (
    <figure className="py-2 text-center">
      <blockquote className="text-balance text-2xl font-bold leading-snug text-white sm:text-3xl">&ldquo;{block.body}&rdquo;</blockquote>
      {block.by && <figcaption className="mt-4 text-primary">{block.by}</figcaption>}
    </figure>
  ),
  code: CodeBlock,
};

/** Parts that are still empty are skipped, so a half-finished post never shows gaps. */
const filled = (b) => ({ text: b.body, quote: b.body, code: b.body?.trim(), image: b.image, photos: b.items?.length, video: b.video || b.url, link: b.url, file: b.file })[b.type];

export default function PostBody({ blocks }) {
  return (
    <div className="space-y-10">
      {blocks.filter(filled).map((block) => {
        const View = VIEWS[block.type];
        return <div key={block.id} className={block.type === 'photos' ? '' : 'mx-auto max-w-[720px]'}><View block={block} /></div>;
      })}
    </div>
  );
}
