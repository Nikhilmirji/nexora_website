import { useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { embedOf } from '@/lib/links';
import { videoPoster, videoSources } from '@/lib/media';

const frame = 'relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black';

/** Plays an uploaded video or a link. Players from other sites load only after a tap, so they never slow the page. */
export default function VideoPlayer({ video, url, title = 'Video' }) {
  const [playing, setPlaying] = useState(false);
  const embed = video ? null : embedOf(url);
  const sources = video ? videoSources(video) : embed?.file ? [{ src: embed.file }] : null;

  if (sources) {
    const tall = video && video.height > video.width;
    return (
      <video controls playsInline preload="metadata" poster={video ? videoPoster(video) : undefined} aria-label={title} className={`mx-auto max-h-[80svh] rounded-2xl border border-white/10 bg-black ${tall ? 'w-auto max-w-full' : 'w-full'}`} style={video ? { aspectRatio: video.width / video.height } : undefined}>
        {sources.map((s) => <source key={s.src} {...s} />)}
      </video>
    );
  }
  if (!embed) {
    return url ? <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><Play size={17} /> Watch the video <ArrowUpRight size={16} /></a> : null;
  }
  const size = embed.tall ? 'mx-auto aspect-[9/16] max-w-[360px]' : 'aspect-video';
  if (playing) {
    return (
      <div className={`${frame} ${size}`}>
        <iframe src={embed.src} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 size-full" />
      </div>
    );
  }
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title} from ${embed.site}`} className={`group block ${frame} ${size}`}>
      {embed.poster
        ? <img src={embed.poster} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-80 transition-[scale,opacity] duration-500 group-hover:scale-[1.03] group-hover:opacity-100" />
        : <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,color-mix(in_srgb,var(--color-primary)_22%,transparent),transparent_65%)]" />}
      <span className="absolute inset-0 grid place-items-center"><span className="grid size-18 place-items-center rounded-full bg-primary text-[#02093d] transition-transform duration-300 group-hover:scale-110"><Play size={30} fill="currentColor" className="translate-x-0.5" /></span></span>
      <span className="absolute bottom-3 left-3 rounded-md bg-black/75 px-2.5 py-1 text-xs font-bold text-white">{embed.site}</span>
    </button>
  );
}
