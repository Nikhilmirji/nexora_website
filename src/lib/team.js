export function memberTitle(member, position, domain) {
  if (member.title) return member.title;
  if (!position) return domain?.name || 'Member';
  return position.scope === 'domain' && domain ? `${domain.name} ${position.title}` : position.title;
}

/** The part of the tree above the domains: leadership and club mentors. No domain can have this id. */
export const MAIN = '*';

/** Two letters for every name, never the same two twice: Tech is TE, Social Media is SM. */
export function shortNames(names) {
  const used = new Set();
  return names.map((name) => {
    const words = name.toUpperCase().match(/[\p{L}\p{N}]+/gu) ?? ['?'];
    const [first, ...rest] = words.join('');
    const initials = words.length > 1 && (words[0].length === 2 ? words[0] : words[0][0] + words[1][0]);
    const options = [initials, ...rest.map((letter) => first + letter), first].filter(Boolean);
    const short = options.find((option) => !used.has(option)) ?? options[0];
    used.add(short);
    return short;
  });
}

/** Turns a flat list of members into the tree: leadership, club mentors, then domain branches. */
export function arrangeTeam(members, structure) {
  const positions = new Map(structure.positions.map((p) => [p.id, p]));
  const domains = new Map(structure.domains.map((d) => [d.id, d]));
  const rows = new Map();
  const branches = new Map();
  const mentors = [];

  for (const member of members) {
    const position = positions.get(member.positionId);
    const domain = domains.get(member.domainId);
    const node = {
      ...member,
      level: position?.level || 9,
      label: memberTitle(member, position, position?.scope === 'leadership' ? null : domain),
    };
    if (position?.scope === 'leadership') {
      if (!rows.has(node.level)) rows.set(node.level, []);
      rows.get(node.level).push(node);
    } else if (domain && position?.scope !== 'support') {
      if (!branches.has(domain.id)) branches.set(domain.id, []);
      branches.get(domain.id).push(node);
    } else {
      mentors.push(node);
    }
  }

  // The top level stands alone. Everyone else in leadership shares the row below, highest first,
  // so three leaders make a triangle instead of a long single-file column.
  const [top, ...others] = [...rows.entries()].sort(([a], [b]) => a - b).map(([, people]) => people);

  return {
    rows: [top, others.flat()].filter((row) => row?.length),
    domains: structure.domains
      .filter((d) => branches.has(d.id))
      .map((d) => ({ ...d, people: branches.get(d.id).sort((a, b) => a.level - b.level) })),
    mentors: mentors.sort((a, b) => a.level - b.level),
  };
}
