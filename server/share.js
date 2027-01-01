import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from './config.js';
import { dateLabel } from '../src/lib/events.js';

/** Draws the picture that a shared link to an event shows when the event has no banner. */

const [WIDTH, HEIGHT] = [1200, 630];
const FONT = 'PP Mori';
const FONT_FILE = path.join(ROOT, 'public/fonts/PPMori-Regular.otf');
/** The fonts of the computer are slow to load, so they are only used for other scripts, such as Kannada. */
let Resvg;
const open = (svg) => new Resvg(svg, { font: { fontFiles: [FONT_FILE], loadSystemFonts: /[^\s!-\u024f\u2000-\u20bf]/.test(svg), defaultFontFamily: FONT }, logLevel: 'off' });

const escape = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const text = (value, size, more = '') => `<text font-family="${FONT}" font-size="${size}" ${more}>${escape(value)}</text>`;
/** The font has one weight. An outline in the same colour makes it bold, as browsers do. */
const bold = (value, size, fill, more = '') => text(value, size, `fill="${fill}" stroke="${fill}" stroke-width="${size * 0.035}" stroke-linejoin="round" ${more}`);
const widthOf = (value, size) => open(`<svg xmlns="http://www.w3.org/2000/svg" width="6000" height="400">${text(value, size, 'x="20" y="250"')}</svg>`).getBBox()?.width ?? 0;

/** The largest type in which a name fits, on at most three lines. */
function fit(name, room, sizes) {
  const words = name.split(/\s+/);
  const widths = words.map((word) => widthOf(word, 100) / 100);
  for (const size of sizes) {
    const lines = [];
    let used = Infinity;
    words.forEach((word, i) => {
      const width = widths[i] * size;
      if (used + width + size * 0.28 > room) { lines.push([]); used = -size * 0.28; }
      lines.at(-1).push(word);
      used += width + size * 0.28;
    });
    const wide = Math.max(...widths) * size > room;
    if (!wide && lines.length <= 3 && lines.length * size * 1.08 <= 290) return { size, lines: lines.map((l) => l.join(' ')) };
  }
  const size = sizes.at(-1);
  return { size, lines: [`${name.slice(0, 34).trim()}${name.length > 34 ? '...' : ''}`] };
}

const TRACES = [
  'M0 96H62l30 30V214', 'M0 176H18l34 34V336l-26 26', 'M0 402H40l34 34H112', 'M0 516H52l34 34H150', 'M178 630V618l-24-24H104', 'M150 0V48l30 30H262', 'M44 0V40l-20 20',
  'M1200 82H1096l-34 34H980', 'M1200 214H1174l-32 32V350', 'M1200 400H1160l-34 34H1090', 'M1200 520H1124l-34 34H1050', 'M1020 630V612l24-24H1096', 'M1062 0V34l-28 28H940', 'M1160 630V590',
  'M330 0V22l14 14H420', 'M870 0V22l-14 14H780', 'M300 630V614l14-14H380', 'M900 630V614l-14-14H820',
];
const ends = TRACES.map((d) => {
  let [x, y] = [0, 0];
  for (const [, letter, a, b] of d.matchAll(/([MHVl])(-?\d+)?[ ]?(-?\d+)?/g)) {
    if (letter === 'M') [x, y] = [Number(a), Number(b)];
    if (letter === 'H') x = Number(a);
    if (letter === 'V') y = Number(a);
    if (letter === 'l') [x, y] = [x + Number(a), y + Number(b)];
  }
  return [x, y];
});

/** The dark board with its traces, shared by all pictures. */
export const board = (accent, second) => `
  <defs>
    <radialGradient id="a" cx="0.5" cy="0.42" r="0.62"><stop offset="0" stop-color="${accent}" stop-opacity="0.2"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    <linearGradient id="bar"><stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="${second}"/></linearGradient>
    <filter id="glow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#050510"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#a)"/>
  ${TRACES.map((d, i) => { const color = i % 3 === 1 ? second : accent; const [x, y] = ends[i]; return `<path d="${d}" fill="none" stroke="${color}" stroke-opacity="0.5" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="#050510" stroke="${color}" stroke-width="2.5"/>`; }).join('')}`;

let logo = null;
export const logoData = async () => (logo ??= `data:image/png;base64,${(await fs.readFile(path.join(ROOT, 'public/assets/logo.png'))).toString('base64')}`);

export const draw = (inside) => open(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${inside}</svg>`).render().asPng();
/** The name of the club as on the website, with its yellow X. */
export const clubName = (size, x, y) => bold('NEXORA NMIT', size, '#ffffff', `x="${x}" y="${y}"`).replace('NEXORA', 'NE<tspan fill="#facc15" stroke="#facc15">X</tspan>ORA');
export { text, widthOf };

const facts = (event) => [event.name, [dateLabel(event), event.venue].filter(Boolean).join('  |  '), event.theme.accent, event.theme.second];

/** Changes when something on the picture does. As a part of its address, it makes apps fetch the new one. */
export const versionOf = (event) => crypto.createHash('sha1').update(JSON.stringify(facts(event))).digest('hex').slice(0, 10);

const kept = new Map();

export async function drawEvent(event) {
  const version = versionOf(event);
  if (kept.has(version)) return kept.get(version);
  // Loaded for the first picture, so that no page has to wait for it.
  ({ Resvg } = await import('@resvg/resvg-js'));
  const [name, line, accent, second] = facts(event);
  const { size, lines } = fit(name, 1000, [128, 112, 98, 86, 74, 62, 52]);
  const gap = size * 1.08;
  const first = 338 - ((lines.length - 1) * gap) / 2 + size * 0.35;
  const under = first + (lines.length - 1) * gap + size * 0.42;
  const small = [36, 32, 28, 24, 20].find((s) => widthOf(line, s) <= 1040) ?? 18;
  const half = widthOf('NEXORA NMIT', 38) / 2;
  const title = (fill, more) => lines.map((l, i) => bold(l, size, fill, `x="600" y="${first + i * gap}" text-anchor="middle" ${more}`)).join('');
  const png = draw(`${board(accent, second)}
    <image href="${await logoData()}" x="${600 - half - 48}" y="52" width="84" height="84"/>
    ${clubName(38, 600 - half + 40, 108)}
    ${title(accent, 'opacity="0.55" filter="url(#glow)"')}
    ${title('#ffffff', '')}
    <rect x="540" y="${under}" width="120" height="6" rx="3" fill="url(#bar)"/>
    ${text(line, small, `x="600" y="${Math.min(596, under + 62)}" text-anchor="middle" fill="${accent}"`)}`);
  if (kept.size > 60) kept.clear();
  kept.set(version, png);
  return png;
}
