import { motion } from 'framer-motion';
import { UserRound } from 'lucide-react';
import LiveCard, { Decode } from '@/components/LiveCard';
import Pic from '@/components/Pic';
import Pixels from '@/components/Pixels';
import SocialLinks from '@/components/SocialLinks';

/** Shown when a member has no photo yet: clearly an empty slot, not a broken image. */
function NoPhoto() {
  return (
    <div
      role="img"
      aria-label="No photo yet"
      className="relative grid size-full place-items-center overflow-hidden bg-white/[0.045] text-white/25"
      style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 9px)' }}
    >
      <div className="flex flex-col items-center gap-2">
        <UserRound className="size-10" strokeWidth={1.4} />
        <span className="text-[11px] text-white/45">No photo yet</span>
      </div>
    </div>
  );
}

/** Very long single names get smaller type instead of breaking mid-word. */
const longName = (name) => name.split(/\s+/).some((word) => word.length > 16);

/** From tablets up all five links fit side by side. Phones keep large buttons and may use two rows. */
const ONE_ROW = 'md:flex-nowrap md:gap-1 md:[&>a]:size-auto md:[&>a]:max-w-8 md:[&>a]:flex-1 md:[&>a]:aspect-square';

/**
 * One size for everybody. The tree sets the width of all cards, and --body, the height of the
 * tallest text, so a long name or a second row of links never makes one card longer than the rest.
 */
export default function MemberCard({ member, gold = false, delay = 0 }) {
  const { name, photo, links } = member;
  // Keeps words like Co-Lead in one piece when the title wraps.
  const label = member.label.split(' ').map((word, i) => <span key={i} className="whitespace-nowrap">{i > 0 && ' '}{word}</span>);
  return (
    <motion.div
      data-node
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] }}
      className="w-full [container-type:inline-size]"
    >
      <LiveCard className="rounded-2xl">
        {(awake) => (
          <article className={`live-3d relative rounded-2xl border bg-surface ${gold ? 'border-yellow/35' : 'border-white/10'}`}>
            <Pixels awake={awake} />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[15px]">
              {photo ? <Pic image={photo} alt={name} sizes="190px" className="size-full object-cover" /> : <NoPhoto />}
            </div>
            <div data-body className="live-3d relative flex flex-col p-2.5 [min-height:var(--body)] sm:p-3.5">
              <h4 className={`rise text-balance break-words font-bold leading-snug text-white ${longName(name) ? 'text-[clamp(8.5px,6.3cqw,11.5px)]' : 'text-[15px]'}`}><Decode text={name} active={awake} /></h4>
              <p className={`rise mt-0.5 text-[13px] [--z:18px] ${gold ? 'text-yellow' : 'text-primary'}`}>{label}</p>
              <div className="rise mt-auto pt-2.5 [--z:32px]"><SocialLinks links={links} name={name} className={ONE_ROW} /></div>
            </div>
          </article>
        )}
      </LiveCard>
    </motion.div>
  );
}
