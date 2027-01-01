import { useContent } from '@/lib/content';
import { useHeld } from '@/lib/touch';
import Pic from './Pic';
import Pixels from './Pixels';
import SocialLinks from './SocialLinks';
import { Heading, Reveal } from './Section';

/**
 * The card pops up under the cursor, two lights travel round its border and its background fills with
 * small lights, as on the team cards. On a touch screen a long press does it.
 */
function PersonCard({ person, delay }) {
  const [held, events] = useHeld();

  return (
    <Reveal delay={delay} className="pop w-full max-w-[320px]" data-up={held ? '' : undefined} {...events}>
      <article className="pop-card relative flex h-full flex-col items-center rounded-2xl border-2 border-primary/30 bg-surface p-6 text-center sm:p-8">
        <Pixels awake={held} />
        <div className="relative mb-5 size-36 overflow-hidden rounded-2xl border-2 border-yellow/40 bg-white/5 shadow-lg shadow-black/30 md:size-44">
          {person.photo && <Pic image={person.photo} alt={person.name} sizes="176px" className="size-full object-cover object-top" />}
        </div>
        <h3 className="relative mb-1.5 font-semibold text-white">{person.name}</h3>
        <p className="relative text-sm leading-relaxed text-yellow">{person.role}</p>
        <SocialLinks links={person.links} name={person.name} className="relative mt-4 justify-center" />
        <span aria-hidden="true" className="live-ring runs" />
      </article>
    </Reveal>
  );
}

export default function Faculty() {
  const { people } = useContent();
  return (
    <>
      {people.founding.length > 0 && (
        <section className="shell py-16">
          <Heading title={people.founding.length > 1 ? 'Founding Members' : 'Founding Member'} />
          <div className="flex flex-wrap justify-center gap-6 sm:gap-8">
            {people.founding.map((p, i) => <PersonCard key={p.id} person={p} delay={i * 0.1} />)}
          </div>
        </section>
      )}
      {people.advisors.length > 0 && (
        <section className="shell py-16">
          <Heading title={people.advisors.length > 1 ? 'Faculty Advisors' : 'Faculty Advisor'} />
          <div className="flex flex-wrap justify-center gap-6 sm:gap-8">
            {people.advisors.map((p, i) => <PersonCard key={p.id} person={p} delay={i * 0.1} />)}
          </div>
        </section>
      )}
    </>
  );
}
