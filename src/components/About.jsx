import { useContent } from '@/lib/content';
import { Heading, Reveal } from './Section';

export default function About() {
  const { settings } = useContent();
  if (!settings.about) return null;
  const [before, ...after] = settings.about.split('Nexora');
  return (
    <section id="about" className="shell py-16">
      <Heading title="About Us" />
      <Reveal className="mx-auto max-w-3xl">
        <div className="glass rounded-2xl p-7 sm:p-10 lg:p-12">
          <p className="whitespace-pre-line text-pretty text-center text-lg leading-relaxed text-[#c3cbda] sm:text-xl">
            {before}{after.length > 0 && <><span className="font-semibold text-primary">Nexora</span>{after.join('Nexora')}</>}
          </p>
        </div>
      </Reveal>
    </section>
  );
}
