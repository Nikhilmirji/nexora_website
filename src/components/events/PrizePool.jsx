import { motion } from 'framer-motion';
import { Award, HandCoins, Trophy } from 'lucide-react';
import { costOf, sharesOf } from '@/lib/prizes';
import { Reveal } from '@/components/Section';

const TONES = {
  gold: ['text-yellow-400', 'border-yellow-400/50', 'from-yellow-400/20', '#facc15'],
  silver: ['text-slate-300', 'border-slate-300/50', 'from-slate-300/20', '#cbd5e1'],
  bronze: ['text-amber-500', 'border-amber-600/50', 'from-amber-600/20', '#d97706'],
  cyan: ['text-cyan-300', 'border-cyan-300/50', 'from-cyan-300/20', '#67e8f9'],
  violet: ['text-violet-300', 'border-violet-400/50', 'from-violet-400/20', '#a78bfa'],
};

const percent = (part) => `${Math.round(part * 100) || '<1'}%`;

/** What can be won: the whole pool, how it is shared out, and each prize. */
export default function PrizePool({ block }) {
  const { items, total, terms } = block;
  const paid = items.filter((prize) => costOf(prize) > 0).length;
  const shares = block.share !== false && paid > 1 ? sharesOf(block) : null;
  const other = shares && shares.rest > 0.005;

  return (
    <div>
      {total && (
        <Reveal className="mb-10 text-center">
          <p className="text-text-secondary">Total prize pool</p>
          <p className="mt-1 break-words text-5xl font-black tracking-tight text-yellow [text-shadow:0_0_38px_color-mix(in_srgb,var(--color-yellow)_45%,transparent)] sm:text-7xl">{total}</p>
        </Reveal>
      )}
      <ul className="flex flex-wrap items-stretch justify-center gap-6">
        {items.map((prize, i) => {
          const [text, border, from] = TONES[prize.tone] ?? TONES.cyan;
          const Icon = i === 0 ? Trophy : Award;
          return (
            <li key={prize.id} className="w-full sm:w-[300px]">
              <Reveal delay={Math.min(i, 5) * 0.08} className="h-full">
                <div className={`group flex h-full flex-col items-center rounded-3xl border-2 bg-surface bg-gradient-to-b to-transparent p-8 text-center transition-transform duration-300 hover:-translate-y-2 ${border} ${from}`}>
                  <Icon className={`size-12 transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110 ${text}`} />
                  <h4 className={`mt-5 text-xl font-bold ${text}`}>{prize.place}</h4>
                  <p className="mt-2 max-w-full break-words text-4xl font-black tracking-tight text-white md:text-5xl">{prize.amount}</p>
                  {prize.winners > 1 && <p className="mt-2 font-semibold text-white">{prize.winners} winners{prize.amount && ', each'}</p>}
                  {prize.note && <p className="mt-2 text-sm text-text-secondary">{prize.note}</p>}
                  {shares?.parts[i] > 0 && <p className={`mt-auto pt-4 font-mono text-sm font-semibold ${text}`}>{percent(shares.parts[i])} of the pool</p>}
                </div>
              </Reveal>
            </li>
          );
        })}
      </ul>
      {shares && (
        <Reveal className="mx-auto mt-10 max-w-3xl">
          {/* The same percentages are written on the prizes above. */}
          <div aria-hidden="true" className="flex h-5 gap-1 overflow-hidden rounded-full">
            {items.map((prize, i) => shares.parts[i] > 0 && (
              <motion.span
                key={prize.id}
                title={`${prize.place}: ${percent(shares.parts[i])}`}
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: 0.15 + i * 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="min-w-1.5 origin-left rounded-[5px]"
                style={{ flexGrow: shares.parts[i], flexBasis: 0, background: TONES[prize.tone]?.[3] }}
              />
            ))}
            {other && <span className="origin-left rounded-[5px] bg-white/15" style={{ flexGrow: shares.rest, flexBasis: 0 }} />}
          </div>
          {other && <p className="mt-3 text-center text-sm text-text-secondary">The other {percent(shares.rest)} goes to track prizes and special awards.</p>}
        </Reveal>
      )}
      {terms && (
        <Reveal className="mx-auto mt-10 flex max-w-3xl items-start gap-4 rounded-2xl border border-white/10 bg-surface p-5 sm:p-6">
          <HandCoins size={24} className="mt-0.5 shrink-0 text-yellow" />
          <div><h4 className="font-bold text-white">How the prizes are given out</h4><p className="mt-1.5 whitespace-pre-line leading-relaxed text-text-secondary">{terms}</p></div>
        </Reveal>
      )}
    </div>
  );
}
