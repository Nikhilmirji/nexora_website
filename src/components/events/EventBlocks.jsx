import { Link } from 'react-router-dom';
import { ArrowUpRight, Award, Download, FileText, Github, MonitorPlay, Play, Trophy, UserRound } from 'lucide-react';
import { useContent } from '@/lib/content';
import { hasContent } from '@/lib/visible';
import { iconFor } from '@/lib/icons';
import { fileSize, fileUrl } from '@/lib/media';
import FaqPanel from '@/components/FaqPanel';
import Pic from '@/components/Pic';
import PhotoWall from '@/components/PhotoWall';
import { SmartLink } from '@/components/RichText';
import { Heading, Reveal } from '@/components/Section';
import Countdown from './Countdown';
import PrizePool from './PrizePool';
import Timeline from './timeline/Timeline';

const paragraphs = (text) => text.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>);

function TextBlock({ block }) {
  const copy = <div className="space-y-4 text-pretty text-base leading-relaxed text-text-secondary sm:text-lg">{paragraphs(block.body)}</div>;
  if (!block.image) return <Reveal className="mx-auto max-w-3xl">{copy}</Reveal>;
  return (
    <Reveal className={`grid items-center gap-10 md:grid-cols-2 ${block.side === 'left' ? 'md:[&>*:first-child]:order-2' : ''}`}>
      {copy}
      <Pic image={block.image} alt={block.title} sizes="(min-width: 768px) 560px, 92vw" className="h-auto w-full rounded-2xl border border-white/10" />
    </Reveal>
  );
}

const StatsBlock = ({ block }) => (
  <dl className="flex flex-wrap justify-center gap-x-14 gap-y-10">
    {block.items.map((item, i) => (
      <Reveal key={item.id} delay={i * 0.07} className="flex min-w-32 flex-col-reverse items-center text-center">
        <dt className="mt-2 text-text-secondary">{item.label}</dt>
        <dd className="text-4xl font-bold text-primary sm:text-6xl">{item.value}</dd>
      </Reveal>
    ))}
  </dl>
);

const TracksBlock = ({ block }) => (
  <ul className="flex flex-wrap justify-center gap-5">
    {block.items.map((track, i) => {
      const Icon = iconFor(track.icon);
      return (
        <li key={track.id} className="w-full sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.84rem)]">
          <Reveal delay={(i % 3) * 0.06} className="h-full">
            <div className="edge h-full rounded-2xl">
              <div className="group flex h-full items-center gap-5 rounded-2xl border border-white/10 bg-surface p-6">
                <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-[var(--ink,#02093d)]"><Icon size={26} /></span>
                <div>
                  <h4 className="font-bold leading-snug text-white">{track.title}</h4>
                  {track.prize && <p className="mt-1 font-bold text-yellow">{track.prize}</p>}
                  {track.description && <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{track.description}</p>}
                </div>
              </div>
            </div>
          </Reveal>
        </li>
      );
    })}
  </ul>
);

const small = 'btn btn-ghost min-h-10 px-3.5 py-2 text-[13px]';

function ProjectCard({ project, first }) {
  const slides = project.slides ? fileUrl(project.slides) : project.slidesUrl;
  const picture = project.image && (
    <Pic image={project.image} alt={`${project.title} screenshot`} sizes={first ? '(min-width: 768px) 640px, 92vw' : '(min-width: 768px) 560px, 92vw'} className="h-auto w-full rounded-xl border border-white/10" />
  );
  return (
    <article className={`edge h-full rounded-3xl ${first ? 'md:col-span-2' : ''}`}>
      <div className={`h-full rounded-3xl border bg-surface p-5 sm:p-7 ${first ? 'border-yellow/40' : 'border-white/10'} ${first && picture ? 'grid items-center gap-8 md:grid-cols-[1.15fr_1fr]' : 'flex flex-col gap-6'}`}>
        {picture}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {project.rank && <span className="chip border-yellow/40 bg-yellow/10 text-yellow"><Trophy size={13} /> {project.rank}</span>}
            {project.track && <span className="chip">{project.track}</span>}
          </div>
          <h4 className={`mt-4 text-balance font-bold leading-tight text-white ${first ? 'text-3xl sm:text-4xl' : 'text-2xl'}`}>{project.title}</h4>
          {project.team && <p className="mt-1.5 font-semibold text-primary">{project.team}</p>}
          {project.members && <p className="mt-1 text-sm text-text-secondary">{project.members}</p>}
          {project.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-text-secondary">{project.description}</p>}
          <div className="mt-6 flex flex-wrap gap-2">
            {project.github && <a className={small} href={project.github} target="_blank" rel="noopener noreferrer"><Github size={16} /> Code</a>}
            {project.demo && <a className={small} href={project.demo} target="_blank" rel="noopener noreferrer"><MonitorPlay size={16} /> Live demo</a>}
            {project.video && <a className={small} href={project.video} target="_blank" rel="noopener noreferrer"><Play size={16} /> Video</a>}
            {slides && <a className={small} href={slides} target="_blank" rel="noopener noreferrer"><FileText size={16} /> Slides</a>}
          </div>
        </div>
      </div>
    </article>
  );
}

const ProjectsBlock = ({ block }) => (
  <div className="grid gap-6 md:grid-cols-2">
    {block.items.map((project, i) => (
      <Reveal key={project.id} delay={(i % 2) * 0.08} className={i === 0 ? 'md:col-span-2' : ''}>
        <ProjectCard project={project} first={i === 0} />
      </Reveal>
    ))}
  </div>
);

function PhotosBlock({ block }) {
  const { gallery } = useContent();
  const album = gallery.find((s) => s.id === block.sectionId);
  const photos = [...block.items, ...(album?.photos ?? [])];
  return (
    <>
      <PhotoWall photos={photos.slice(0, 24)} title={block.title || undefined} />
      {album && <p className="mt-8 text-center"><Link to={`/gallery/${album.slug}`} className="btn btn-ghost">Open the full album <ArrowUpRight size={17} /></Link></p>}
    </>
  );
}

const PeopleBlock = ({ block }) => (
  <ul className="flex flex-wrap justify-center gap-6">
    {block.items.map((person, i) => {
      const card = (
        <>
          <span className="block aspect-[4/5] overflow-hidden rounded-t-2xl bg-surface-2">
            {person.photo ? <Pic image={person.photo} alt={person.name} sizes="200px" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-white/25"><UserRound size={40} strokeWidth={1.4} /></span>}
          </span>
          <span className="block p-4">
            <b className="block text-white">{person.name}</b>
            <span className="mt-0.5 block text-sm text-primary">{person.role}</span>
          </span>
        </>
      );
      return (
        <li key={person.id} className="w-[calc(50%-0.75rem)] max-w-[200px]">
          <Reveal delay={(i % 5) * 0.06} className="edge rounded-2xl">
            {person.url
              ? <a href={person.url} target="_blank" rel="noopener noreferrer" className="block rounded-2xl border border-white/10 bg-surface">{card}</a>
              : <div className="rounded-2xl border border-white/10 bg-surface">{card}</div>}
          </Reveal>
        </li>
      );
    })}
  </ul>
);

const SponsorsBlock = ({ block }) => (
  <ul className="flex flex-wrap items-center justify-center gap-5">
    {block.items.map((s, i) => {
      const inner = s.logo
        ? <Pic image={s.logo} alt={s.name} sizes="220px" className="max-h-16 w-auto max-w-[190px] !bg-transparent object-contain" />
        : <b className="text-lg text-white">{s.name}</b>;
      const box = 'grid min-h-28 min-w-44 place-items-center rounded-2xl border border-white/10 bg-surface px-7 py-5 transition-colors hover:border-primary/60';
      return (
        <li key={s.id}><Reveal delay={i * 0.05}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className={box}>{inner}</a> : <div className={box}>{inner}</div>}</Reveal></li>
      );
    })}
  </ul>
);

const FilesBlock = ({ block }) => (
  <ul className="mx-auto max-w-2xl space-y-3">
    {block.items.map((f) => (
      <li key={f.id}>
        <a href={f.file ? fileUrl(f.file) : f.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-16 items-center gap-4 rounded-xl border border-white/10 bg-surface px-5 py-3 transition-colors hover:border-primary/60">
          <FileText className="shrink-0 text-primary" />
          <span className="flex-1 font-semibold text-white">{f.label || f.file?.name || 'Open link'}</span>
          {f.file && <span className="text-sm text-text-secondary">{f.file.ext.toUpperCase()}, {fileSize(f.file.size)}</span>}
          {f.file ? <Download size={18} className="text-text-secondary group-hover:text-primary" /> : <ArrowUpRight size={18} className="text-text-secondary group-hover:text-primary" />}
        </a>
      </li>
    ))}
  </ul>
);

const CtaBlock = ({ block }) => (
  <Reveal className="mx-auto max-w-3xl text-center">
    {block.body && <p className="text-pretty text-lg leading-relaxed text-text-secondary">{block.body}</p>}
    {block.url && <SmartLink url={block.url} className="btn btn-primary mt-8 px-8">{block.label || 'Learn more'} <ArrowUpRight size={18} /></SmartLink>}
  </Reveal>
);

const VIEWS = {
  text: TextBlock, stats: StatsBlock, timeline: Timeline, prizes: PrizePool, tracks: TracksBlock, projects: ProjectsBlock,
  photos: PhotosBlock, people: PeopleBlock, sponsors: SponsorsBlock, files: FilesBlock, cta: CtaBlock,
  faqs: ({ block }) => <FaqPanel items={block.items} />,
  countdown: ({ block, event }) => (
    <Reveal className="flex flex-col items-center gap-5 text-center">
      <Countdown event={event} titled={!block.title} className="w-full justify-center" />
      {block.note && <p className="text-text-secondary">{block.note}</p>}
    </Reveal>
  ),
};

export default function EventBlocks({ event, blocks }) {
  const { gallery } = useContent();
  return blocks.filter((b) => hasContent(b, event, gallery)).map((block) => {
    const View = VIEWS[block.type];
    return (
      <section key={block.id} id={block.id} className="shell scroll-mt-24 py-14 md:py-20">
        {block.title && <Heading title={block.title} intro={block.intro} />}
        <View block={block} event={event} />
      </section>
    );
  });
}
