import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, GraduationCap, Pencil, Plus, Send, Settings2, Trash2, UserRound } from 'lucide-react';
import { arrangeTeam, memberTitle } from '@/lib/team';
import { iconFor } from '@/lib/icons';
import { sized } from '@/lib/media';
import { newId } from '../api';
import { useAdmin } from '../store';
import { Empty, IconButton, IconPicker, ImageField, Input, LinkInput, ListEditor, Modal, PageHead, Panel, SafeLink, Select, move } from '../ui';

const LINKS = [['linkedin', 'LinkedIn', 'linkedin.com/in/...'], ['github', 'GitHub', 'github.com/...'], ['instagram', 'Instagram', 'instagram.com/...'], ['twitter', 'Twitter (X)', 'x.com/...'], ['portfolio', 'Website', 'yourname.dev']];
const SCOPES = { leadership: 'Top of the tree', domain: 'Inside a domain', support: 'Mentors, under leadership' };

function nextLabel(teams) {
  const years = teams.map((t) => Number(t.label.slice(0, 4))).filter(Boolean);
  const start = years.length ? Math.max(...years) + 1 : new Date().getFullYear();
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export function LinkFields({ links, onChange }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {LINKS.map(([key, label, hint]) => <LinkInput key={key} label={label} placeholder={hint} value={links?.[key]} onChange={(v) => onChange({ ...links, [key]: v })} />)}
    </div>
  );
}

function DomainDialog({ domain, onClose, onCreated }) {
  const { content, save } = useAdmin();
  const [draft, setDraft] = useState(domain ?? { name: '', icon: 'code' });
  const name = draft.name.trim();
  const taken = content.structure.domains.some((d) => d.id !== domain?.id && d.name.toLowerCase() === name.toLowerCase());
  const submit = async () => {
    const next = { id: domain?.id ?? newId(), name, icon: draft.icon };
    const saved = await save('structure', (s) => ({ ...s, domains: domain ? s.domains.map((d) => (d.id === next.id ? next : d)) : [...s.domains, next] }), domain ? `${name} saved` : `${name} added`);
    if (saved) onCreated?.(next.id);
  };
  return (
    <Modal narrow title={domain ? `Edit ${domain.name}` : 'Add a domain'} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!name || taken} onClick={submit}>{domain ? 'Save domain' : 'Add domain'}</button></>}>
      <div className="space-y-5">
        <Input label="Domain name" value={draft.name} onChange={(value) => setDraft({ ...draft, name: value })} maxLength={40} placeholder="Research" hint={taken ? 'You already have a domain with this name.' : domain ? 'The new name shows in every year.' : 'It becomes a new branch of the tree once it has a member.'} />
        <IconPicker value={draft.icon} onChange={(icon) => setDraft({ ...draft, icon })} />
      </div>
    </Modal>
  );
}

function MemberDialog({ member, team, structure, onSave, onClose }) {
  const [draft, setDraft] = useState(member);
  const [addingDomain, setAddingDomain] = useState(false);
  const set = (change) => setDraft((d) => ({ ...d, ...change }));
  const position = structure.positions.find((p) => p.id === draft.positionId);
  const needsDomain = position?.scope === 'domain';
  const domain = structure.domains.find((d) => d.id === draft.domainId);
  const ready = draft.name.trim() && position && (!needsDomain || domain);
  const isNew = !team.members.some((m) => m.id === member.id);
  const submit = (again) => ready && onSave({ ...draft, domainId: needsDomain ? draft.domainId : '' }, again);

  return (
    <Modal
      title={isNew ? `Add a member to ${team.label}` : `Edit ${member.name}`}
      onClose={onClose}
      footer={(
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          {isNew && <button type="button" className="btn btn-ghost" disabled={!ready} onClick={() => submit(true)}>Save and add another</button>}
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => submit(false)}>Save member</button>
        </>
      )}
    >
      <div className="space-y-6">
        <ImageField label="Photo" name={draft.name} folder="members" aspect={4 / 5} max={1200} value={draft.photo} onChange={(photo) => set({ photo })} hint="No photo? Leave this empty. The card shows a clean empty slot until you add one." />
        <Input label="Name" value={draft.name} onChange={(name) => set({ name })} maxLength={100} autoComplete="off" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Position" value={draft.positionId} onChange={(positionId) => set({ positionId })}>
            <option value="" disabled>Choose a position</option>
            {Object.entries(SCOPES).map(([scope, label]) => (
              <optgroup key={scope} label={label}>{structure.positions.filter((p) => p.scope === scope).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</optgroup>
            ))}
          </Select>
          {needsDomain && (
            <Select label="Domain" value={draft.domainId} onChange={(domainId) => (domainId === 'new' ? setAddingDomain(true) : set({ domainId }))}>
              <option value="" disabled>Choose a domain</option>
              {structure.domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              <option value="new">Add a new domain...</option>
            </Select>
          )}
        </div>
        <Input label="Title on the card (optional)" value={draft.title} onChange={(title) => set({ title })} placeholder={memberTitle({ title: '' }, position, needsDomain ? domain : null)} hint="Leave empty to use the position name." maxLength={80} />
        <div>
          <h3 className="mb-3 font-bold text-white">Links</h3>
          <LinkFields links={draft.links} onChange={(links) => set({ links })} />
          <p className="mt-3 text-[13px] text-text-secondary">Only the links you fill in get a button on the card.</p>
        </div>
      </div>
      {addingDomain && <DomainDialog onClose={() => setAddingDomain(false)} onCreated={(domainId) => { set({ domainId }); setAddingDomain(false); }} />}
    </Modal>
  );
}

function StructureDialog({ onClose }) {
  const { content, save, notify } = useAdmin();
  const [draft, setDraft] = useState(content.structure);
  const everyone = content.teams.flatMap((t) => t.members.map((m) => ({ ...m, year: t.label })));

  /** Domains and positions that people still hold cannot be removed, or they would fall out of the tree. */
  const change = (key, field, next) => {
    const gone = draft[key].filter((x) => !next.some((n) => n.id === x.id));
    const used = gone.map((x) => [x, everyone.find((m) => m[field] === x.id)]).find(([, m]) => m);
    if (used) return notify(`${used[0].name || used[0].title} is still used by ${used[1].name} (${used[1].year}). Move them first.`, true);
    setDraft({ ...draft, [key]: next });
  };
  const submit = async () => { if (await save('structure', draft)) onClose(); };

  return (
    <Modal wide title="Domains and positions" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" onClick={submit}>Save</button></>}>
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <h3 className="mb-1 font-bold text-white">Domains</h3>
          <p className="mb-4 text-sm text-text-secondary">The branches of the tree, left to right. A domain appears once it has a member.</p>
          <ListEditor items={draft.domains} onChange={(next) => change('domains', 'domainId', next)} create={() => ({ name: '', icon: 'code' })} addLabel="Add domain" render={(d, set) => (
            <details>
              <summary className="flex cursor-pointer list-none items-center gap-3">
                {(() => { const Icon = iconFor(d.icon); return <Icon size={19} className="shrink-0 text-primary" />; })()}
                <input aria-label="Domain name" value={d.name} placeholder="Domain name" maxLength={40} onClick={(e) => e.preventDefault()} onChange={(e) => set({ name: e.target.value })} className="h-11 w-full rounded-lg border border-white/15 bg-[#0d0f22] px-3 text-white focus:border-primary focus:outline-none" />
                <span className="shrink-0 text-sm text-primary">Icon</span>
              </summary>
              <div className="mt-3"><IconPicker value={d.icon} onChange={(icon) => set({ icon })} /></div>
            </details>
          )} />
        </div>
        <div>
          <h3 className="mb-1 font-bold text-white">Positions</h3>
          <p className="mb-4 text-sm text-text-secondary">Level 1 is the highest. In leadership, level 1 stands on top and everyone else shares the row below.</p>
          <ListEditor items={draft.positions} onChange={(next) => change('positions', 'positionId', next)} create={() => ({ title: '', scope: 'domain', level: 2 })} addLabel="Add position" render={(p, set) => (
            <div className="grid grid-cols-2 gap-3">
              <Input label="Name" value={p.title} onChange={(title) => set({ title })} maxLength={60} className="col-span-2" />
              <Select label="Place" value={p.scope} onChange={(scope) => set({ scope })} className="col-span-2">{Object.entries(SCOPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
              <Input label="Level" type="number" min="1" max="9" value={p.level} onChange={(level) => set({ level: Number(level) })} className="col-span-2" />
            </div>
          )} />
        </div>
      </div>
    </Modal>
  );
}

function YearDialog({ onClose, onCreated }) {
  const { content, save } = useAdmin();
  const [label, setLabel] = useState(nextLabel(content.teams));
  const [from, setFrom] = useState('');
  const taken = content.teams.some((t) => t.label === label.trim());
  const submit = async () => {
    const source = content.teams.find((t) => t.id === from);
    const team = { id: newId(), label: label.trim(), published: false, members: (source?.members ?? []).map((m) => ({ ...m, id: newId() })) };
    if (await save('teams', (teams) => [team, ...teams], `${team.label} created`)) onCreated(team.id);
  };
  return (
    <Modal narrow title="Start a new year" onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!label.trim() || taken} onClick={submit}>Create year</button></>}>
      <div className="space-y-5">
        <Input label="Year" value={label} onChange={setLabel} maxLength={20} hint={taken ? <span className="text-danger">You already have a team with this year.</span> : 'Visitors only see it after you publish it.'} />
        <Select label="Start with" value={from} onChange={setFrom}>
          <option value="">An empty team</option>
          {content.teams.filter((t) => t.members.length).map((t) => <option key={t.id} value={t.id}>A copy of {t.label} ({t.members.length} members)</option>)}
        </Select>
      </div>
    </Modal>
  );
}

function RenameDialog({ team, onClose }) {
  const { content, save } = useAdmin();
  const [label, setLabel] = useState(team.label);
  const name = label.trim();
  const taken = content.teams.some((t) => t.id !== team.id && t.label === name);
  const submit = async () => { if (await save('teams', (all) => all.map((t) => (t.id === team.id ? { ...t, label: name } : t)), `Renamed to ${name}`)) onClose(); };
  return (
    <Modal narrow title={`Rename ${team.label}`} onClose={onClose} footer={<><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary" disabled={!name || taken || name === team.label} onClick={submit}>Save year</button></>}>
      <Input label="Year" value={label} onChange={setLabel} maxLength={20} hint={taken ? <span className="text-danger">You already have a team with this year.</span> : 'The newest year is shown first on the site.'} />
    </Modal>
  );
}

function MemberTile({ member, siblings, onEdit, onRemove, onShift }) {
  const at = siblings.findIndex((m) => m.id === member.id);
  const has = Object.values(member.links).filter(Boolean).length;
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-2">
      <button type="button" onClick={onEdit} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left">
        <span className="grid h-[60px] w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface-2 text-white/30">{member.photo ? <img src={sized(member.photo, 160)} alt="" className="size-full object-cover" /> : <UserRound size={20} />}</span>
        <span className="min-w-0">
          <b className="block truncate text-sm text-white">{member.name}</b>
          <span className="block truncate text-[13px] text-primary">{member.label}</span>
          <span className="block text-xs text-text-secondary">{member.photo ? '' : 'No photo, '}{has} {has === 1 ? 'link' : 'links'}</span>
        </span>
      </button>
      <div className="flex shrink-0">
        {siblings.length > 1 && (
          <>
            <IconButton label="Move earlier" disabled={at === 0} onClick={() => onShift(siblings[at - 1].id)}><ArrowLeft size={16} /></IconButton>
            <IconButton label="Move later" disabled={at === siblings.length - 1} onClick={() => onShift(siblings[at + 1].id)}><ArrowRight size={16} /></IconButton>
          </>
        )}
        <IconButton label={`Edit ${member.name}`} onClick={onEdit}><Pencil size={16} /></IconButton>
        <IconButton label={`Remove ${member.name}`} danger onClick={onRemove}><Trash2 size={16} /></IconButton>
      </div>
    </li>
  );
}

export default function Team() {
  const { content, save, confirm, notify } = useAdmin();
  const { teams, structure } = content;
  const [params, setParams] = useSearchParams();
  const teamId = params.get('year');
  const setTeamId = (year) => setParams({ year }, { replace: true });
  const [editing, setEditing] = useState(null);
  const [dialog, setDialog] = useState('');
  const team = teams.find((t) => t.id === teamId) || teams[0];

  const update = (change, message) => save('teams', (all) => all.map((t) => (t.id === team.id ? change(t) : t)), message);
  const blank = (positionId = '', domainId = '') => ({ id: newId(), name: '', positionId, domainId, title: '', photo: null, links: {} });
  const saveMember = async (member, again) => {
    const isNew = !team.members.some((m) => m.id === member.id);
    const done = await update((t) => ({ ...t, members: isNew ? [...t.members, member] : t.members.map((m) => (m.id === member.id ? member : m)) }), `${member.name} saved`);
    if (done) setEditing(again ? blank(member.positionId, member.domainId) : null);
  };
  const remove = async (member) => {
    if (await confirm({ title: `Remove ${member.name}?`, body: `They will disappear from the ${team.label} team.`, action: 'Remove', danger: true })) {
      update((t) => ({ ...t, members: t.members.filter((m) => m.id !== member.id) }), `${member.name} removed`);
    }
  };
  const publish = async () => {
    if (!team.published && !team.members.length && !(await confirm({ title: `Publish ${team.label} without members?`, body: 'The newest year is what visitors see first. Until you add people, they will read that the team is announced soon.', action: 'Publish anyway' }))) return;
    update((t) => ({ ...t, published: !t.published }), team.published ? `${team.label} is hidden` : `${team.label} is live`);
  };
  const removeDomain = async (domain) => {
    const holder = teams.flatMap((t) => t.members.map((m) => ({ ...m, year: t.label }))).find((m) => m.domainId === domain.id);
    if (holder) return notify(`${domain.name} is still used by ${holder.name} (${holder.year}). Move or remove them first.`, true);
    if (await confirm({ title: `Delete ${domain.name}?`, body: 'The domain disappears from the tree of every year.', action: 'Delete domain', danger: true })) save('structure', (s) => ({ ...s, domains: s.domains.filter((d) => d.id !== domain.id) }), `${domain.name} deleted`);
  };
  const shift = (id, otherId) => update((t) => ({ ...t, members: move(t.members, t.members.findIndex((m) => m.id === id), t.members.findIndex((m) => m.id === otherId)) }), '');

  const group = (title, people, add, Icon, domain) => (
    <Panel key={domain?.id ?? title} title={<span className="flex items-center gap-2.5">{Icon && <Icon size={19} className="text-primary" />}{title}</span>} action={(
      <div className="flex items-center">
        {domain && <IconButton label={`Edit ${domain.name}`} onClick={() => setDialog({ domain })}><Pencil size={16} /></IconButton>}
        {domain && <IconButton label={`Delete ${domain.name}`} danger onClick={() => removeDomain(domain)}><Trash2 size={16} /></IconButton>}
        <button type="button" aria-label={`Add to ${title}`} onClick={() => setEditing(add())} className="btn btn-ghost ml-1.5 min-h-10 px-3.5 py-2 text-sm"><Plus size={16} /> Add</button>
      </div>
    )}>
      {people.length ? (
        <ul className="space-y-2">
          {people.map((m) => <MemberTile key={m.id} member={m} siblings={people.filter((x) => x.level === m.level)} onEdit={() => setEditing(team.members.find((x) => x.id === m.id))} onRemove={() => remove(m)} onShift={(other) => shift(m.id, other)} />)}
        </ul>
      ) : <p className="text-sm text-text-secondary">Nobody here yet.</p>}
    </Panel>
  );

  const tree = team && arrangeTeam(team.members, structure);
  const firstOf = (scope, title) => structure.positions.find((p) => p.scope === scope && (!title || p.title === title))?.id || structure.positions.find((p) => p.scope === scope)?.id || '';

  return (
    <>
      <PageHead title="Core team">
        <button type="button" className="btn btn-ghost" onClick={() => setDialog('domain')}><Plus size={17} /> Add domain</button>
        <button type="button" className="btn btn-ghost" onClick={() => setDialog('structure')}><Settings2 size={17} /> Domains and positions</button>
        <button type="button" className="btn btn-ghost" onClick={() => setDialog('year')}><Plus size={17} /> New year</button>
        {team && <button type="button" className="btn btn-primary" onClick={() => setEditing(blank())}><Plus size={17} /> Add member</button>}
      </PageHead>

      {!team ? <Empty title="No teams yet">Start a year, then add its members.</Empty> : (
        <>
          <div role="tablist" aria-label="Year" className="no-scrollbar mb-6 flex gap-2 overflow-x-auto">
            {teams.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={t.id === team.id} onClick={() => setTeamId(t.id)} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-5 font-bold tabular-nums transition-colors ${t.id === team.id ? 'border-primary bg-primary/12 text-primary' : 'border-white/10 text-text-secondary hover:text-white'}`}>
                {t.label}{!t.published && <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] font-semibold text-white">Draft</span>}
              </button>
            ))}
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface px-5 py-3.5">
            <p className="text-sm text-text-secondary">{team.published ? `Visitors can see this team (${team.members.length} members).` : `Only you can see this team. Publish it when it is ready (${team.members.length} added).`}</p>
            <div className="flex flex-wrap gap-2">
              <SafeLink to={`/team/${encodeURIComponent(team.label)}?preview=1#core-team`} className="btn btn-ghost min-h-10 px-4 py-2 text-sm"><Eye size={16} /> See the tree</SafeLink>
              <button type="button" onClick={() => setDialog('rename')} className="btn btn-ghost min-h-10 px-4 py-2 text-sm"><Pencil size={15} /> Rename</button>
              <button type="button" onClick={publish} className={`btn min-h-10 px-4 py-2 text-sm ${team.published ? 'btn-ghost' : 'btn-primary'}`}>{team.published ? <><EyeOff size={16} /> Unpublish</> : <><Send size={16} /> Publish</>}</button>
              <IconButton label={`Delete ${team.label}`} danger onClick={async () => {
                if (await confirm({ title: `Delete the ${team.label} team?`, body: `This removes the year and all ${team.members.length} of its members from the site.`, action: 'Delete year', danger: true })) save('teams', (all) => all.filter((t) => t.id !== team.id), `${team.label} deleted`);
              }}><Trash2 size={17} /></IconButton>
            </div>
          </div>

          <div className="space-y-5">
            {group('Leadership', tree.rows.flat(), () => blank(firstOf('leadership')))}
            {group('Club mentors', tree.mentors, () => blank(firstOf('support')), GraduationCap)}
            <div className="grid gap-5 md:grid-cols-2">
              {structure.domains.map((d) => {
                const people = tree.domains.find((x) => x.id === d.id)?.people || [];
                const hasLead = people.some((p) => p.level === 1);
                return group(d.name, people, () => blank(hasLead ? structure.positions.filter((p) => p.scope === 'domain').sort((a, b) => a.level - b.level)[1]?.id || firstOf('domain') : firstOf('domain'), d.id), iconFor(d.icon), d);
              })}
            </div>
          </div>
        </>
      )}

      {editing && <MemberDialog key={editing.id} member={editing} team={team} structure={structure} onSave={saveMember} onClose={() => setEditing(null)} />}
      {dialog === 'domain' && <DomainDialog onClose={() => setDialog('')} onCreated={() => setDialog('')} />}
      {dialog.domain && <DomainDialog domain={dialog.domain} onClose={() => setDialog('')} onCreated={() => setDialog('')} />}
      {dialog === 'rename' && <RenameDialog team={team} onClose={() => setDialog('')} />}
      {dialog === 'structure' && <StructureDialog onClose={() => setDialog('')} />}
      {dialog === 'year' && <YearDialog onClose={() => setDialog('')} onCreated={(id) => { setTeamId(id); setDialog(''); }} />}
    </>
  );
}
