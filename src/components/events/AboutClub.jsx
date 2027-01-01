import { Link } from 'react-router-dom';
import { ArrowRight, Calendar } from 'lucide-react';
import { useContent } from '@/lib/content';
import { siteSocials } from '@/components/SocialLinks';
import { Reveal } from '@/components/Section';

/** Who runs this event. Many visitors open an event from a shared link and have never seen the rest of the site. */
export default function AboutClub() {
  const { settings } = useContent();
  const { title, text } = settings.eventNote ?? {};
  return (
    <section id="about-nexora" className="shell scroll-mt-24 pb-24 pt-14 md:pt-20">
      <Reveal className="edge mx-auto max-w-5xl rounded-[2rem]">
        <div className="grid items-center gap-8 rounded-[2rem] border border-white/10 bg-surface p-7 sm:p-10 md:grid-cols-[210px_1fr] md:gap-12">
          <Link to="/" aria-label="Nexora home page" className="group mx-auto w-36 md:w-full">
            <img src="/assets/logo.png" alt="" width="210" height="210" loading="lazy" className="h-auto w-full scale-[1.65] drop-shadow-[0_0_20px_rgba(250,204,21,0.25)] transition-transform duration-500 group-hover:rotate-3 group-hover:scale-[1.75]" />
          </Link>
          <div className="max-md:text-center">
            <h2 className="text-balance text-3xl font-bold leading-tight text-white sm:text-4xl">{title || <>New to <span className="text-primary">Nexora?</span></>}</h2>
            <p className="mt-4 whitespace-pre-line text-pretty leading-relaxed text-text-secondary sm:text-lg">{text || settings.about}</p>
            <div className="mt-7 flex flex-wrap items-center gap-3 max-md:justify-center">
              <Link to="/" className="btn btn-primary">Visit the Nexora website <ArrowRight size={17} /></Link>
              <Link to="/events" className="btn btn-ghost"><Calendar size={17} /> All events</Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-2 max-md:justify-center">
              {settings.socials.map((s) => {
                const [name, Icon] = siteSocials[s.kind];
                return <li key={s.id}><a href={s.url} target={s.kind === 'email' ? undefined : '_blank'} rel="noopener noreferrer" aria-label={`Nexora: ${name}`} title={name} className="grid size-11 place-items-center rounded-xl border border-white/10 text-text-secondary transition-colors hover:border-primary hover:text-primary"><Icon size={18} /></a></li>;
              })}
            </ul>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
