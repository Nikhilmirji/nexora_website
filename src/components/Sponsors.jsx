import { Link } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import { useContent } from '@/lib/content';
import Pic from './Pic';
import SponsorButton, { SponsorIntro } from './SponsorContacts';
import Brochures from './brochure/Brochure';
import { Heading, Reveal } from './Section';

/** Logos grouped by sponsor category, in the order the admin set. */
export function SponsorWall({ large }) {
  const { sponsors } = useContent();
  const known = new Set(sponsors.tiers.map((t) => t.id));
  const groups = [
    ...sponsors.tiers.map((t) => ({ id: t.id, name: t.name, items: sponsors.list.filter((s) => s.tierId === t.id) })),
    { id: 'other', name: '', items: sponsors.list.filter((s) => !known.has(s.tierId)) },
  ].filter((g) => g.items.length);

  return (
    <div className="space-y-12">
      {groups.map((group) => (
        <div key={group.id}>
          {group.name && <h3 className="mb-6 text-center text-lg font-bold text-yellow">{group.name}</h3>}
          <ul className="flex flex-wrap justify-center gap-5">
            {group.items.map((s, i) => {
              const body = (
                <span className="flex h-full min-h-32 flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-surface px-8 py-6 text-center">
                  {s.logo ? <Pic image={s.logo} alt={s.name} sizes="220px" className="h-auto max-h-20 w-auto max-w-[200px] !bg-transparent object-contain" /> : <b className="text-xl text-white">{s.name}</b>}
                  {large && s.about && <span className="max-w-60 text-sm text-text-secondary">{s.about}</span>}
                </span>
              );
              return (
                <li key={s.id} className="min-w-48">
                  <Reveal delay={i * 0.06} className="edge h-full rounded-2xl">
                    {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="block h-full">{body}</a> : body}
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function Sponsors() {
  const { sponsors } = useContent();
  const has = sponsors.list.length > 0;
  const brochures = sponsors.documents.filter((d) => d.onHome);
  return (
    <section id="sponsors" className="shell py-16">
      <Heading title="Our Sponsors" />
      {has ? <SponsorWall /> : (
        <Reveal className="mx-auto w-fit max-w-full rounded-2xl border border-white/10 bg-surface/90 px-10 py-8 text-center">
          <p className="bg-gradient-to-r from-white via-primary to-white bg-clip-text text-3xl font-bold text-transparent sm:text-4xl">Coming soon!</p>
        </Reveal>
      )}
      <SponsorIntro className="mt-14" />
      {brochures.length > 0 && <div className="mt-8"><Brochures documents={brochures} /></div>}
      <div className={`flex flex-wrap justify-center gap-3 ${brochures.length ? 'mt-10' : 'mt-7'}`}>
        <SponsorButton />
        {(sponsors.tiers.length > 0 || sponsors.documents.length > 0) && <Link to="/sponsors" className="btn btn-ghost"><FileText size={17} /> See sponsorship options <ArrowRight size={17} /></Link>}
      </div>
    </section>
  );
}
