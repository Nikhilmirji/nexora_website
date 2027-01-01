import { Check } from 'lucide-react';
import { useContent } from '@/lib/content';
import { Heading, Reveal } from '@/components/Section';
import { SponsorWall } from '@/components/Sponsors';
import SponsorButton, { SponsorIntro } from '@/components/SponsorContacts';
import Brochures from '@/components/brochure/Brochure';
import Footer from '@/components/Footer';

export default function SponsorsPage() {
  const { sponsors } = useContent();
  return (
    <>
      <div className="shell min-h-svh pb-24 pt-36">
        <Heading as="h1" title="Sponsor Nexora" />
        <SponsorIntro className="-mt-4 mb-8" />
        <p className="mb-16 text-center empty:hidden"><SponsorButton /></p>
        {sponsors.list.length > 0 && <SponsorWall large />}
        {sponsors.tiers.length > 0 && (
          <section className={sponsors.list.length ? 'mt-24' : ''}>
            <Heading title="Sponsorship Options" />
            <div className="flex flex-wrap items-stretch justify-center gap-6">
              {sponsors.tiers.map((tier, i) => (
                <Reveal key={tier.id} delay={i * 0.08} className="w-full sm:w-[340px]">
                  <article className={`edge h-full rounded-3xl ${tier.highlight ? 'shadow-[0_0_50px_-12px_var(--color-yellow)]' : ''}`}>
                    <div className={`flex h-full flex-col rounded-3xl border bg-surface p-8 ${tier.highlight ? 'border-yellow/60' : 'border-white/10'}`}>
                      <h3 className={`text-2xl font-bold ${tier.highlight ? 'text-yellow' : 'text-white'}`}>{tier.name}</h3>
                      {tier.price && <p className="mt-2 text-4xl font-black tracking-tight text-white">{tier.price}</p>}
                      {tier.slots && <p className="mt-2 text-sm text-primary">{tier.slots}</p>}
                      {tier.description && <p className="mt-3 leading-relaxed text-text-secondary">{tier.description}</p>}
                      {tier.perks.length > 0 && (
                        <ul className="mt-6 space-y-3">
                          {tier.perks.map((perk, n) => <li key={n} className="flex gap-3 text-[15px] leading-snug text-white"><Check size={18} className="mt-0.5 shrink-0 text-primary" /> {perk}</li>)}
                        </ul>
                      )}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </section>
        )}
        {sponsors.documents.length > 0 && (
          <section className="mt-24">
            <Heading title="Brochures & Documents" />
            <Brochures documents={sponsors.documents} />
          </section>
        )}
      </div>
      <Footer />
    </>
  );
}
