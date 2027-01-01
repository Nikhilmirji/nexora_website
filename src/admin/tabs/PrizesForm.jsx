import { Plus } from 'lucide-react';
import { amountOf, money, sumOf } from '@/lib/prizes';
import { newId } from '../api';
import { Input, ListEditor, Select, Textarea, Toggle } from '../ui';

const PLACES = [['1st Place', 'gold'], ['2nd Place', 'silver'], ['3rd Place', 'bronze']];
const AWARDS = [['Runner-up', 'silver'], ['Special mention', 'violet'], ['Best design', 'cyan'], ['Best first-year team', 'cyan'], ['For every participant', 'violet']];
const prize = ([place, tone]) => ({ id: newId(), place, amount: '', winners: 1, note: '', tone });

/** What can be won: the whole pool, each prize in it, and how the money reaches the winners. */
export default function PrizesForm({ block, set, event }) {
  const listed = sumOf(block.items);
  const tracks = (event?.blocks ?? []).filter((b) => b.type === 'tracks').flatMap((b) => b.items).reduce((sum, t) => sum + amountOf(t.prize), 0);
  const sums = [[listed, 'These prizes add up to'], [tracks > 0 && listed + tracks, 'With the track prizes it is']].filter(([sum]) => sum && sum !== amountOf(block.total));
  const missing = PLACES.filter(([place]) => !block.items.some((p) => p.place.toLowerCase() === place.toLowerCase()));
  const quick = [...missing, ...AWARDS.filter(([place]) => !block.items.some((p) => p.place === place))];
  const add = (...kinds) => set((b) => ({ items: [...b.items, ...kinds.map(prize)] }));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-yellow/30 bg-yellow/[0.03] p-4 sm:p-5">
        <Input label="Total prize pool (optional)" value={block.total} onChange={(total) => set({ total })} placeholder="₹1,00,000" maxLength={60} hint="Shown in large type above the prizes." />
        {sums.length > 0 && (
          <ul className="mt-2 text-[13px] text-text-secondary">
            {sums.map(([sum, words]) => <li key={words} className="flex flex-wrap items-center gap-x-2.5">{words} {money(sum)}. <button type="button" onClick={() => set({ total: money(sum) })} className="min-h-9 font-semibold text-primary hover:underline">Use {money(sum)}</button></li>)}
          </ul>
        )}
      </div>

      <div>
        <span className="mb-2 block text-sm font-semibold text-white">Prizes</span>
        <ListEditor items={block.items} onChange={(items) => set({ items })} create={() => prize(['', 'cyan'])} addLabel="Add another prize" empty="No prizes yet." render={(x, edit) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Place or award" value={x.place} onChange={(place) => edit({ place })} placeholder="1st Place" maxLength={160} />
            <Input label="Prize" value={x.amount} onChange={(amount) => edit({ amount })} placeholder="₹10,000" maxLength={160} />
            <Input label="How many winners" type="number" min={1} max={99} value={x.winners ?? 1} onChange={(winners) => edit({ winners: winners === '' ? '' : Number(winners) })} hint={x.winners > 1 && amountOf(x.amount) ? `${money(amountOf(x.amount) * x.winners)} in all` : undefined} />
            <Input label="Also includes (optional)" value={x.note} onChange={(note) => edit({ note })} placeholder="Certificates and goodies" maxLength={160} className="lg:col-span-2" />
            <Select label="Colour" value={x.tone} onChange={(tone) => edit({ tone })}><option value="gold">Gold</option><option value="silver">Silver</option><option value="bronze">Bronze</option><option value="cyan">Cyan</option><option value="violet">Violet</option></Select>
          </div>
        )} />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] text-text-secondary">Quick add:</span>
          {missing.length > 1 && <button type="button" onClick={() => add(...missing)} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-yellow/40 px-3 text-[13px] font-semibold text-yellow hover:border-yellow"><Plus size={14} /> {missing.length === 3 ? '1st, 2nd and 3rd place' : missing.map(([p]) => p).join(' and ')}</button>}
          {quick.map((kind) => <button key={kind[0]} type="button" onClick={() => add(kind)} className="flex min-h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-[13px] font-semibold text-text-secondary hover:border-primary hover:text-primary"><Plus size={14} /> {kind[0]}</button>)}
        </div>
      </div>

      <Toggle label="Show how the pool is shared" hint="A bar and percentages that show which part of the money goes to each prize. Needs at least two prizes in rupees." checked={block.share !== false} onChange={(share) => set({ share })} />
      <Textarea label="How the prizes are given out (optional)" rows={3} value={block.terms} onChange={(terms) => set({ terms })} maxLength={1200} placeholder="Prizes are handed over at the closing ceremony. The amount is paid to the team leader within two weeks." />
    </div>
  );
}
