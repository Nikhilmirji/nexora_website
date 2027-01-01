import { useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { useContent } from '@/lib/content';
import Pic from './Pic';
import Pixels from './Pixels';
import SocialLinks from './SocialLinks';
import { Heading, Reveal } from './Section';

/**
 * The card pops up under the cursor, two lights travel round its border and its background fills with
 * small lights, as on the team cards. On a touch screen it does so in the middle of the screen.
 */
function PersonCard({ person, delay }) {
  const spot = useRef(null);
  const [touch] = useState(() => window.matchMedia('(hover: none)').matches);
  const centred = useInView(spot, { margin: '-44% 0px -44% 0px' });
  const [held, setHeld] = useState(false);
  const up = touch && centred;
  const events = {
    onPointerEnter: (e) => e.pointerType === 'mouse' && setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: (e) => e.target.matches(':focus-visible') && setHeld(true),
    onBlur: (e) => !e.currentTarget.matches(':hover') && setHeld(false),
  };

  return (
    <Reveal ref={spot} delay={delay} className="pop w-full max-w-[320px]" data-up={up ? '' : undefined} {...events}>
      <article className="pop-card relative flex h-full flex-col items-center rounded-2xl border-2 border-primary/30 bg-surface p-6 text-center sm:p-8">
        <Pixels awake={held || up} />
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
