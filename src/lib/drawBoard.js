import { chips, symbols, things } from './boardArt';

export const FONT = '600 19px "JetBrains Mono Variable", ui-monospace, monospace';

/**
 * Draws the circuit board. Lines run straight, turn by 45 degrees and never cross. The top continues
 * at the bottom, so the board can move along with the page for ever.
 *
 * There are two pictures. In the first, red is the line itself, green is how far along its line a spot
 * is, and blue tells the lines apart. The second has the logos, things and symbols in their colours.
 */
export function drawBoard(width, height, scale) {
  const [lines, art] = [0, 1].map(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / width, canvas.height / height);
    ctx.lineCap = ctx.lineJoin = 'round';
    return ctx;
  });
  lines.fillStyle = '#000';
  lines.fillRect(0, 0, width, height);
  // Always the same board for the same screen.
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  const rows = Math.round(height / 17);
  const cell = height / rows;
  const columns = Math.ceil(width / cell) + 2;
  const taken = new Uint8Array(rows * columns);
  const spot = (x, y) => ((y % rows) + rows) % rows * columns + x;
  const turns = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const free = (x, y) => x >= 0 && x < columns && !taken[spot(x, y)];
  /** Which line it is: one of 32 kinds, each with its own colour and pace. */
  const kindOf = () => Math.floor(random() * 32) / 32;
  const ink = (along, own) => `rgb(255 ${Math.round(along * 255)} ${Math.round(own * 255)})`;
  // Everything near the top or bottom edge is drawn on the other side too.
  const twice = (ctx, draw) => { for (const shift of [-height, 0, height]) { ctx.save(); ctx.translate(-cell / 2, shift); draw(); ctx.restore(); } };

  /** A line that finds its own way. With a pin it starts at the edge of a chip. */
  const trace = (x, y, heading, longest, pin) => {
    const points = [[x, y]];
    taken[spot(x, y)] = 1;
    for (let i = 0; i < longest; i++) {
      const wish = i > 2 && random() < 0.16 ? [heading + (random() < 0.5 ? 1 : 7), heading] : [heading, heading + 1, heading + 7];
      const next = wish.map((t) => t % 8).find((t) => {
        const [dx, dy] = turns[t];
        // Between two taken neighbours a slanted line would cross theirs.
        return free(x + dx, y + dy) && !(dx && dy && taken[spot(x + dx, y)] && taken[spot(x, y + dy)]);
      });
      if (next === undefined) break;
      heading = next;
      x += turns[next][0];
      y += turns[next][1];
      taken[spot(x, y)] = 1;
      points.push([x, y]);
    }
    if (points.length < 4 && !pin) return;
    if (pin) points.unshift(pin);
    const own = kindOf();
    twice(lines, () => {
      lines.lineWidth = 1.25;
      for (let i = 1; i < points.length; i++) {
        lines.strokeStyle = ink(Math.min(1, i / 60), own);
        lines.beginPath();
        lines.moveTo(points[i - 1][0] * cell, points[i - 1][1] * cell);
        lines.lineTo(points[i][0] * cell, points[i][1] * cell);
        lines.stroke();
      }
      for (const [end, along] of [...(pin ? [] : [[points[0], 0]]), [points.at(-1), Math.min(1, points.length / 60)]]) {
        lines.fillStyle = '#000';
        lines.strokeStyle = ink(along, own);
        lines.lineWidth = 1.5;
        lines.beginPath();
        lines.arc(end[0] * cell, end[1] * cell, 3.4, 0, Math.PI * 2);
        lines.fill();
        lines.stroke();
      }
    });
  };

  // Places for the art first, well apart, so the lines go round them.
  const apart = (width < 768 ? 118 : 138) / cell;
  const places = [];
  for (let n = 0; n < 4000; n++) {
    const [x, y] = [2 + Math.floor(random() * (columns - 5)), Math.floor(random() * rows)];
    const lonely = places.every((p) => { const dy = Math.abs(p.y - y); return Math.hypot(p.x - x, Math.min(dy, rows - dy)) > apart; });
    if (lonely) places.push({ x, y });
  }
  places.forEach(({ x, y }, n) => {
    // Every second place is a chip. The others take turns between symbols and things.
    const kind = n % 2 === 0 ? 'chip' : n % 4 === 1 ? 'symbol' : 'thing';
    const turn = Math.floor(n / (kind === 'chip' ? 2 : 4));
    const reach = kind === 'symbol' ? 2 : 1;
    for (let dx = -reach; dx <= reach; dx++) for (let dy = -1; dy <= 1; dy++) if (x + dx >= 0 && x + dx < columns) taken[spot(x + dx, y + dy)] = 1;
    const [cx, cy] = [x * cell, y * cell];
    if (kind === 'symbol') {
      twice(art, () => {
        art.font = FONT;
        art.textAlign = 'center';
        art.textBaseline = 'middle';
        art.fillStyle = ['#00f0ff', '#facc15', '#a78bfa'][turn % 3];
        art.fillText(symbols[turn % symbols.length], cx, cy);
      });
      return;
    }
    const icon = kind === 'chip' ? chips[turn % chips.length] : { size: 24, path: things[turn % things.length] };
    const size = kind === 'chip' ? 23 : 26;
    twice(art, () => {
      art.translate(cx - size / 2, cy - size / 2);
      art.scale(size / icon.size, size / icon.size);
      if (kind === 'chip') {
        art.fillStyle = icon.color;
        art.fill(new Path2D(icon.path), 'evenodd');
      } else {
        art.strokeStyle = '#9fd8ff';
        art.lineWidth = 1.7;
        art.stroke(new Path2D(icon.path));
      }
    });
    if (kind === 'thing') return;
    const own = kindOf();
    const half = 21;
    twice(lines, () => {
      lines.strokeStyle = ink(0.02, own);
      lines.lineWidth = 1.4;
      lines.beginPath();
      lines.roundRect(cx - half, cy - half, half * 2, half * 2, 7);
      lines.stroke();
    });
    for (const heading of [0, 2, 4, 6]) {
      const [dx, dy] = turns[heading];
      for (const side of [-0.62, 0.62]) {
        const [px, py] = [x + dx * 2 + Math.round(side) * Math.abs(dy), y + dy * 2 + Math.round(side) * Math.abs(dx)];
        if (random() < 0.72 && free(px, py)) trace(px, py, heading, 5 + Math.floor(random() * 26), [px - dx * (2 - half / cell), py - dy * (2 - half / cell)]);
      }
    }
  });

  // Then bundles of lines side by side, as on a real board, and single ones in the space that is left.
  const area = rows * columns;
  for (let n = 0; n < area / 260; n++) {
    const [x, y, heading] = [Math.floor(random() * columns), Math.floor(random() * rows), Math.floor(random() * 4) * 2];
    const [sx, sy] = turns[(heading + 2) % 8];
    const longest = 14 + Math.floor(random() * 34);
    for (let k = 0; k < 3 + random() * 3; k++) if (free(x + sx * k, y + sy * k)) trace(x + sx * k, y + sy * k, heading, longest - k * 2);
  }
  for (let n = 0; n < area / 22; n++) {
    const [x, y] = [Math.floor(random() * columns), Math.floor(random() * rows)];
    if (free(x, y)) trace(x, y, Math.floor(random() * 8), 6 + Math.floor(random() * 20));
  }
  return [lines.canvas, art.canvas];
}
