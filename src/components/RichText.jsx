import { Link } from 'react-router-dom';
import { toHref } from '@/lib/links';

/** Opens pages of this site in place and everything else in a new tab. */
export function SmartLink({ url, children, ...rest }) {
  if (url.startsWith('/') && !url.startsWith('/files/')) return <Link to={url} {...rest}>{children}</Link>;
  if (/^(#|mailto:|tel:)/.test(url)) return <a href={url} {...rest}>{children}</a>;
  return <a href={url} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
}

// [text](address), **bold**, *italic*, `code`, and addresses typed as they are.
const INLINE = /\[([^\]\n]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*\*(.+?)\*\*|\*([^*\s](?:[^*\n]*[^*\s])?)\*|`([^`\n]+)`|(https?:\/\/[^\s<>]*[^\s<>.,;:!?'")\]])/g;
const linkStyle = 'font-semibold text-primary underline decoration-primary/40 underline-offset-4 transition-colors hover:decoration-primary';

function inline(text, key = '') {
  const out = [];
  let from = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, label, address, bold, italic, code, bare] = match;
    const id = `${key}${match.index}`;
    if (match.index > from) out.push(text.slice(from, match.index));
    from = match.index + whole.length;
    if (label) {
      const href = toHref(address);
      out.push(href ? <SmartLink key={id} url={href} className={linkStyle}>{inline(label, `${id}-`)}</SmartLink> : whole);
    } else if (bold) out.push(<strong key={id} className="font-bold text-white">{inline(bold, `${id}-`)}</strong>);
    else if (italic) out.push(<em key={id}>{inline(italic, `${id}-`)}</em>);
    else if (code) out.push(<code key={id} className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.88em] text-white">{code}</code>);
    else out.push(<a key={id} href={bare} target="_blank" rel="noopener noreferrer" className={`${linkStyle} break-words`}>{bare}</a>);
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}

/** Groups lines into headings, lists and paragraphs. */
function parse(text) {
  const parts = [];
  for (const line of text.split('\n')) {
    const heading = /^(#{1,3})\s+(.+)/.exec(line);
    const bullet = /^\s*[-*]\s+(.+)/.exec(line);
    const number = /^\s*\d+[.)]\s+(.+)/.exec(line);
    const last = parts.at(-1);
    if (heading) parts.push({ type: heading[1].length > 2 ? 'h3' : 'h2', lines: [heading[2]] });
    else if (bullet || number) {
      const type = bullet ? 'ul' : 'ol';
      if (last?.type === type) last.lines.push((bullet || number)[1]);
      else parts.push({ type, lines: [(bullet || number)[1]] });
    } else if (!line.trim()) parts.push({ type: 'gap', lines: [] });
    else if (last?.type === 'p') last.lines.push(line);
    else parts.push({ type: 'p', lines: [line] });
  }
  return parts.filter((p) => p.type !== 'gap');
}

/** Text with links, bold, headings and lists. Built from React elements, so typed HTML stays plain text. */
export default function RichText({ text, className = '' }) {
  return (
    <div className={`space-y-5 text-pretty break-words leading-relaxed ${className}`}>
      {parse(text).map(({ type, lines }, i) => {
        if (type === 'h2') return <h2 key={i} className="!mt-10 text-balance text-2xl font-bold leading-tight text-white first:!mt-0 sm:text-3xl">{inline(lines[0])}</h2>;
        if (type === 'h3') return <h3 key={i} className="!mt-8 text-xl font-bold leading-snug text-white first:!mt-0">{inline(lines[0])}</h3>;
        if (type === 'p') return <p key={i} className="whitespace-pre-line">{inline(lines.join('\n'))}</p>;
        const List = type;
        return <List key={i} className={`space-y-2 pl-6 marker:text-primary ${type === 'ul' ? 'list-disc' : 'list-decimal'}`}>{lines.map((line, n) => <li key={n} className="pl-1">{inline(line)}</li>)}</List>;
      })}
    </div>
  );
}
