import { Box, Camera, Geometry, Mesh, Program, Renderer, Texture, Triangle, Vec3 } from 'ogl';
import { FONT, drawBoard } from '@/lib/drawBoard';
import { symbols } from '@/lib/boardArt';
import { takeStage } from '@/lib/stage';
import { blocks, floor, print, sky, spark, track } from './runShaders';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** How far the line moves sideways before each stop, by turns to the right and to the left. */
const SHIFTS = [6, -7, 5, -5, 7, -6];
const GAP = 19;
/** From the stop on the line to the chip its card stands on, straight ahead. */
const AHEAD = 4.8;
/** How far the eye is behind the signal, and about how far a card is from the eye when it is read. */
const BEHIND = 8.6;
const READ = BEHIND + AHEAD;
/** How long it takes to rise above the board and fade out, in seconds. */
const LEAVE = 1.25;
/** The room goes on for this many screens after the last stop, so that a fast scroll does not shoot past the end. */
export const TAIL = 1.2;

/**
 * Lays the line: straight ahead (towards -z) with turns of 45 degrees, softly rounded, as on a board.
 * Gives the points of the line, how far along each is, and where on it the stops and the core are.
 */
function layLine(count) {
  const corners = [[0, 34], [0, 2]];
  const wanted = [];
  let x = 0, z = 0;
  for (let i = 0; i < count; i++) {
    const shift = i ? SHIFTS[(i - 1) % SHIFTS.length] : 0;
    if (shift) {
      z -= 3;
      corners.push([x, z]);
      x += shift;
      z -= Math.abs(shift);
      corners.push([x, z]);
    }
    wanted.push([x, z - 2.5]);
    z -= GAP - 3 - Math.abs(shift);
  }
  const core = [x, z - 22];
  corners.push(core);

  const points = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, c] = [corners[i - 1], corners[i], corners[i + 1]];
    const toward = (to) => { const d = Math.hypot(to[0] - b[0], to[1] - b[1]); return [b[0] + ((to[0] - b[0]) / d) * 1.4, b[1] + ((to[1] - b[1]) / d) * 1.4]; };
    const [from, to] = [toward(a), toward(c)];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      points.push([0, 1].map((n) => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * b[n] + t * t * to[n]));
    }
  }
  points.push(core);
  const along = [0];
  for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));

  /** The spot a distance along the line, and the direction there. */
  const at = (s) => {
    let low = 0, high = along.length - 1;
    while (high - low > 1) { const half = (low + high) >> 1; if (along[half] <= s) low = half; else high = half; }
    const [a, b] = [points[low], points[high]];
    const length = along[high] - along[low];
    const t = (s - along[low]) / length;
    return [mix(a[0], b[0], t), mix(a[1], b[1], t), (b[0] - a[0]) / length, (b[1] - a[1]) / length];
  };
  // The line only ever moves forward, so a stop is found by how far forward it is.
  const find = (wantedZ) => { let low = 0, high = along.at(-1); for (let i = 0; i < 40; i++) { const half = (low + high) / 2; if (at(half)[1] > wantedZ) low = half; else high = half; } return low; };
  return { points, along, at, core, end: along.at(-1), stops: wanted.map(([, wz]) => find(wz)) };
}

/** One long flat strip for the line, and one for the branch to each chip. */
function trackGeometry(gl, line, sides, reach) {
  const position = [], data = [], index = [];
  const strip = (points, along, half, branch) => {
    points.forEach(([x, z], i) => {
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, nz] = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
      const first = position.length / 3;
      for (const side of [-1, 1]) {
        position.push(x + nx * half * side, branch ? 0.035 : 0.02, z + nz * half * side);
        data.push(half * side, along[i], branch);
      }
      if (i) index.push(first - 2, first - 1, first, first, first - 1, first + 1);
    });
  };
  strip(line.points, line.along, 1.4, 0);
  line.stops.forEach((s, i) => {
    const [x, z] = line.at(s);
    const points = [[x, z], [x + sides[i] * reach, z - reach], [x + sides[i] * reach, z - AHEAD]];
    strip(reach < AHEAD ? points : points.slice(0, 2), [s, s + reach * 1.4, s + reach * 0.4 + AHEAD], 0.32, 1);
  });
  return new Geometry(gl, { position: { size: 3, data: new Float32Array(position) }, data: { size: 3, data: new Float32Array(data) }, index: { data: new Uint16Array(index) } });
}

/** The city: chips on either side of the line, low beside it and higher further out. Always the same. */
function cityGeometry(gl, line, spots, free, amount) {
  const place = [], size = [], kind = [];
  const put = (x, y, z, w, h, d, ...more) => { place.push(x, y + h / 2, z); size.push(w, h, d); kind.push(...more); };
  for (const { x, z, s, width } of spots) {
    put(x, 0, z, width, 0.34, 2, s, 0.1, 1);
    for (let k = 0; k < 6; k++) for (const side of [-1, 1]) put(x + ((k + 0.5) / 6 - 0.5) * width * 0.86, 0, z + side * 1.18, 0.2, 0.13, 0.36, s, 0.1, 1);
  }
  put(line.core[0], 0, line.core[1] - 6, 13, 0.9, 11, line.end, 0.1, 1);

  let seed = 11;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const clear = [];
  for (let s = 0; s < line.end; s += 1.5) clear.push(line.at(s));
  const taken = spots.map(({ x, z, width }) => [x, z, width / 2 + 0.8, 3.2]);
  taken.push([line.core[0], line.core[1] - 6, 9, 8], ...free);
  for (let n = 0, tries = 0; n < amount && tries < amount * 8; tries++) {
    const s = random() * (line.end + 26);
    const near = line.at(Math.min(s, line.end - 0.1));
    const out = 3 + random() ** 1.7 * 38;
    const [w, d] = [0.9 + random() * 2.6, 0.9 + random() * 2.6];
    const x = near[0] + (random() < 0.5 ? -1 : 1) * (out + w / 2);
    const z = near[1] - Math.max(0, s - line.end);
    const room = 2.1 + Math.max(w, d) * 0.6;
    if (clear.some((p) => Math.abs(p[1] - z) < room && Math.hypot(p[0] - x, p[1] - z) < room)) continue;
    if (taken.some((t) => Math.abs(t[0] - x) < t[2] + w / 2 && Math.abs(t[1] - z) < t[3] + d / 2)) continue;
    taken.push([x, z, w / 2 + 0.25, d / 2 + 0.25]);
    put(x, 0, z, w, 0.25 + random() * 0.5 + random() ** 3 * Math.min(7, out * 0.32), d, Math.min(s, line.end), random(), 0);
    n++;
  }
  const cube = new Box(gl);
  const { position, normal, uv, index } = cube.attributes;
  return new Geometry(gl, {
    position, normal, uv, index,
    iPlace: { instanced: 1, size: 3, data: new Float32Array(place) },
    iSize: { instanced: 1, size: 3, data: new Float32Array(size) },
    iKind: { instanced: 1, size: 3, data: new Float32Array(kind) },
  });
}

/** Four corners as two triangles: near left, near right, far left, far right. */
const quad = (gl, size, corners, more = {}) => new Geometry(gl, { position: { size, data: new Float32Array(corners) }, ...more, index: { data: new Uint16Array([0, 1, 2, 2, 1, 3]) } });

/** A day's name as a picture. */
function printed(gl, text) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [1024, 256];
  const ctx = canvas.getContext('2d');
  ctx.font = '800 190px "JetBrains Mono Variable", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(text.toUpperCase(), 512, 138, 1000);
  return new Texture(gl, { image: canvas, anisotropy: 8, premultiplyAlpha: true });
}

/**
 * Live Run: the visitor follows a signal along the line of a circuit through a city of chips. The
 * cards are ordinary HTML, placed into the 3D picture with a matrix each, so their text stays sharp.
 *
 * `room` is the tall box that is scrolled through, `view` the part that stays on the screen. Throws if
 * the device cannot draw it.
 */
export function startRun({ room, view, cards, slots, colors, onStop, onEnd, onTime, onLost }) {
  const small = window.matchMedia('(hover: none), (max-width: 767px)').matches;
  let best = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 1.5);
  const renderer = new Renderer({ alpha: false, antialias: true, dpr: best, powerPreference: 'high-performance' });
  const { gl } = renderer;
  if (!gl || !renderer.isWebgl2) throw new Error('No 3D graphics');
  const { canvas } = gl;

  const line = layLine(slots.length);
  const sides = slots.map((_, i) => -Math.sign(SHIFTS[i % SHIFTS.length]));
  const [cool, warm] = [rgb(colors.cool), rgb(colors.warm)];
  const third = rgb('#8b5cf6');

  // The keys of the ride: where the signal is, and what time it is, when each stop is reached.
  const timed = slots.every((s) => s.start !== null);
  const first = timed ? slots[0].start : 540;
  const last = timed ? Math.max(...slots.map((s) => s.end)) : first + 1440;
  const keys = [
    { s: line.stops[0] - 15, time: first - 20 },
    ...slots.map((slot, i) => ({ s: line.stops[i], time: timed ? slot.start : mix(first, last, i / slots.length) })),
    { s: line.end - 3, time: last },
  ];

  const uniforms = {
    uCool: { value: cool }, uWarm: { value: warm }, uThird: { value: third }, uHaze: { value: [0, 0, 0] },
    uTime: { value: 0 }, uAt: { value: 0 }, uNight: { value: 0 }, uDay: { value: 0 }, uDisc: { value: 0 }, uWave: { value: 0 },
    uSignal: { value: new Vec3() }, uEye: { value: new Vec3() }, uCore: { value: [line.core[0], line.core[1] - 6] },
    uSun: { value: [0, 0] }, uRight: { value: new Vec3() }, uUp: { value: new Vec3() }, uForward: { value: new Vec3() }, uLens: { value: [1, 1] }, uArc: { value: [0.6, 0.16] },
    uSpan: { value: 2.6 }, uSize: { value: 2048 },
  };
  const picture = () => new Texture(gl, { premultiplyAlpha: true, anisotropy: 8, wrapS: gl.REPEAT, wrapT: gl.REPEAT, minFilter: gl.LINEAR_MIPMAP_LINEAR });
  const [board, art] = [picture(), picture()];
  const drawFloor = () => {
    const sharp = small ? 1440 : 2048;
    const pictures = drawBoard(1088, 1088, sharp / 1088);
    [board, art].forEach((texture, i) => { texture.image = pictures[i]; texture.needsUpdate = true; });
    uniforms.uSize.value = sharp;
  };
  drawFloor();
  uniforms.uBoard = { value: board };
  uniforms.uArt = { value: art };

  const program = (source, options = {}, more = {}) => {
    const made = new Program(gl, { ...source, uniforms: { ...uniforms, ...more }, cullFace: false, ...options });
    if (!gl.getProgramParameter(made.program, gl.LINK_STATUS)) throw new Error('This graphics driver cannot draw the run');
    return made;
  };
  const over = (source, options, more) => {
    const made = program(source, { transparent: true, depthWrite: false, ...options }, more);
    made.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return made;
  };
  const add = (made, geometry) => Object.assign(new Mesh(gl, { geometry: geometry ?? new Triangle(gl), program: made }), { frustumCulled: false });
  // From back to front. Those without a shape here get theirs from layout().
  const skyLayer = add(program(sky, { depthTest: false, depthWrite: false }));
  const city = add(program(blocks));
  const tracks = add(over(track));
  const days = slots.flatMap((slot, i) => (slot.newDay ? [{ i, layer: add(over(print, {}, { uText: { value: printed(gl, slot.day) }, uStart: { value: line.stops[i] } })) }] : []));
  const layers = [
    add(program(floor), quad(gl, 3, [-130, 0, 130, 130, 0, 130, -130, 0, -130, 130, 0, -130])),
    city, tracks, ...days.map((d) => d.layer),
    add(over(spark, { depthTest: false }), quad(gl, 2, [-1, -1, 1, -1, -1, 1, 1, 1])),
  ];
  const reshape = (layer, geometry) => { layer.geometry.remove(); layer.geometry = geometry; };

  const camera = new Camera(gl, { near: 0.1, far: 240 });
  let fit = {}, spots = [], tall = [], width = 0, height = 0;

  /** Everything that depends on the shape of the screen: how wide the cards are and how far out they stand. */
  const layout = () => {
    width = view.clientWidth;
    height = view.clientHeight;
    const aspect = width / height;
    const fov = mix(64, 48, step(0.5, 1.5, aspect));
    const lens = Math.tan((fov * Math.PI) / 360);
    // Where a card is read, about this far from the eye, this much fits on the screen to either side.
    const half = READ * lens * aspect;
    const wide = Math.min(half * 1.66, aspect < 1 ? 6 : 6.5);
    const out = clamp(half - wide / 2 - 0.4, 2.6, 5);
    fit = { fov, lens, aspect, half, wide, out, lean: aspect < 1 ? 0.12 : 0.3, pan: Math.max(0.7, out + wide / 2 + 0.3 - half), pixels: Math.round(clamp((wide / (2 * half)) * width, 250, 440)) };
    renderer.setSize(width, height);
    camera.perspective({ fov, aspect });
    uniforms.uLens.value = [lens * aspect, lens];
    // The arc of the sun, small enough to fit between the menu and the horizon.
    uniforms.uArc.value = [Math.min(0.62, lens * aspect * 0.82), aspect < 1 ? 0.2 : 0.1];

    spots = line.stops.map((s, i) => {
      const [x, z] = line.at(s);
      return { x: x + sides[i] * out, z: z - AHEAD - 1, s, side: sides[i], width: wide * 0.94 };
    });
    // The names of the days are on the board, on the other side of the line from the card.
    const names = days.map(({ i }) => {
      const { x, z, side } = spots[i];
      const w = Math.min(out, 3.7) * 0.95;
      return [x - side * (out + w + 1.6), z + 1.4, w, 2];
    });
    reshape(city, cityGeometry(gl, line, spots, names, small ? 420 : 760));
    reshape(tracks, trackGeometry(gl, line, sides, out));
    for (const [n, { layer }] of days.entries()) {
      const [middle, center, w, d] = names[n];
      reshape(layer, quad(gl, 3, [middle - w, 0.03, center + d, middle + w, 0.03, center + d, middle - w, 0.03, center - d, middle + w, 0.03, center - d], { uv: { size: 2, data: new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]) } }));
    }
    cards.forEach((card) => { card.style.width = `${fit.pixels}px`; });
    tall = cards.map((card) => card.offsetHeight);
  };


  let frame = 0, before = 0, goal = 0, progress = null, intro = 0, wave = 0, stop = null, minute = null, seen = false, gone = false, leaving = -1, onLeft = null, slow = 0, beats = 0;
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  const [eye, target, up] = [new Vec3(), new Vec3(), new Vec3(0, 1, 0)];

  /** The average spot over a stretch of the line. It takes the sharpness out of the turns for the eye. */
  const around = (s, reach) => {
    let x = 0, z = 0;
    for (let k = -4; k <= 4; k++) { const p = line.at(clamp(s + (k / 4) * reach, 0, line.end)); x += p[0]; z += p[1]; }
    return [x / 9, z / 9];
  };

  /** Puts a card into the 3D picture: hinged at its chip, lying on the board until the signal comes near. */
  const placeCard = (i, s, m) => {
    const card = cards[i];
    const { x, z, side } = spots[i];
    const ahead = eye.z - z;
    const show = step(58, 40, ahead) * step(4.2, 7.5, ahead) * (1 - step(0.02, 0.3, wave)) * (1 - step(0, 0.22, leaving));
    if (show < 0.01) {
      if (card.style.visibility !== 'hidden') card.style.visibility = 'hidden';
      return;
    }
    const near = step(line.stops[i] - 11, line.stops[i] - 2.5, s);
    // A little past upright and back, like a lid that snaps open.
    const angle = (near * 1.0 + Math.sin(near * Math.PI) * 0.09) * 1.5;
    const k = fit.wide / fit.pixels;
    const [c, n] = [Math.cos(fit.lean), Math.sin(fit.lean) * side];
    const [rx, rz] = [c * k, n * k];
    const [dx, dy, dz] = [-n * Math.cos(angle) * -k, Math.sin(angle) * k, -c * Math.cos(angle) * k];
    const [w, h] = [fit.pixels, tall[i]];
    // Columns: one pixel to the right, one pixel down, and the top left corner.
    const cols = [[rx, 0, rz, 0], [-dx, -dy, -dz, 0], [x - (rx * w) / 2 + dx * h, 0.4 + dy * h, z - (rz * w) / 2 + dz * h, 1]].map(([a, b, e, f]) => {
      const clip = [0, 1, 3].map((r) => m[r] * a + m[4 + r] * b + m[8 + r] * e + m[12 + r] * f);
      return [(clip[0] + clip[2]) * 0.5 * width, (clip[2] - clip[1]) * 0.5 * height, clip[2]];
    });
    const [a, b, o] = cols;
    card.style.transform = `matrix3d(${a[0]},${a[1]},0,${a[2]},${b[0]},${b[1]},0,${b[2]},0,0,1,0,${o[0]},${o[1]},0,${o[2]})`;
    card.style.opacity = show;
    card.style.zIndex = 200 - Math.round(ahead);
    card.style.visibility = 'visible';
    card.toggleAttribute('data-on', near > 0.35);
  };

  const draw = (now) => {
    frame = requestAnimationFrame(draw);
    const passed = Math.min(0.1, (now - before) / 1000 || 0);
    before = now;
    if (leaving < 0) {
      const box = room.getBoundingClientRect();
      seen = box.top < height && box.bottom > 0;
      takeStage(box.top <= 1 && box.bottom >= height - 1);
      if (!seen) return;
      goal = clamp(-box.top / Math.max(1, box.height - height * (1 + TAIL)));
    } else {
      leaving = Math.min(1, leaving + passed / LEAVE);
      takeStage(leaving < 0.6);
      view.style.opacity = 1 - step(0.56, 1, leaving);
      if (leaving === 1) { cancelAnimationFrame(frame); onLeft(); return; }
    }

    // On a slow device a coarser picture keeps it smooth.
    slow += passed;
    if (++beats === 45) {
      if (slow / beats > 0.025 && best > 0.8) { best = Math.max(0.8, best * 0.78); renderer.dpr = best; renderer.setSize(width, height); }
      slow = beats = 0;
    }

    progress = progress === null ? goal : mix(progress, goal, 1 - Math.exp(-passed * 9));
    const place = progress * (keys.length - 1);
    const i = Math.min(keys.length - 2, Math.floor(place));
    const part = place - i;
    // The ride slows down at each stop, and is quick in between.
    const eased = part - (0.72 * Math.sin(part * 2 * Math.PI)) / (2 * Math.PI);
    const s = mix(keys[i].s, keys[i + 1].s, eased);
    const time = mix(keys[i].time, keys[i + 1].time, part);
    const nearest = Math.round(place) - 1;
    if (nearest !== stop) onStop(stop = nearest);
    const shownMinute = Math.round(time / 5) * 5;
    if (timed && shownMinute !== minute) onTime(minute = shownMinute);

    intro = Math.min(1, intro + passed / 2.1);
    // The ride begins with a dive from straight above the line, and ends by rising back up there.
    const lift = step(0, 0.72, leaving);
    const down = (1 - (1 - intro) ** 3) * (1 - lift);
    const arrived = place > keys.length - 1.16;
    if (arrived && leaving < 0) onEnd();
    wave = arrived ? Math.min(1, wave + passed / 2.4) : Math.max(0, wave - passed * 2);
    look.x = mix(look.x, look.toX, 1 - Math.exp(-passed * 4));
    look.y = mix(look.y, look.toY, 1 - Math.exp(-passed * 4));

    const [px, pz] = line.at(s);
    uniforms.uSignal.value.set(px, 0.22, pz);
    uniforms.uAt.value = s;
    uniforms.uTime.value += passed;
    uniforms.uWave.value = wave;

    // The eye follows behind and above. While a card is read, it turns a little towards it.
    const [ex, ez] = around(s - BEHIND, 4.5);
    const [tx, tz] = around(s + 6, 5.5);
    const turn = slots.reduce((sum, _, n) => { const d = Math.abs(s - line.stops[n]); return d < 8 ? sum + sides[n] * step(8, 1, d) : sum; }, 0) * fit.pan;
    const high = mix(3.7, 7.5, step(0, 0.7, wave));
    eye.set(mix(px, ex, down) + look.x * 0.9 * (1 - lift), mix(34 + lift * 10, high, down) + look.y * 0.5 * (1 - lift), mix(pz + 4, ez, down));
    target.set(mix(px, tx + turn, down) + look.x * 0.3, mix(0, 2.05, down), mix(pz - 1, tz, down));
    up.set(0, down, -(1 - down)).normalize();
    camera.position.copy(eye);
    camera.up.copy(up);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    const w = camera.worldMatrix;
    uniforms.uEye.value.copy(eye);
    uniforms.uRight.value.set(w[0], w[1], w[2]);
    uniforms.uUp.value.set(w[4], w[5], w[6]);
    uniforms.uForward.value.set(-w[8], -w[9], -w[10]);

    // Six in the morning to six in the evening is day. Each half of the clock crosses the sky once.
    const hour = (((time / 60) % 24) + 24) % 24;
    const height24 = Math.sin(((hour - 6) / 12) * Math.PI);
    const night = step(0.12, -0.22, height24);
    const day = step(0.02, 0.5, height24);
    const dusk = clamp(1 - night * 0.9 - day * 0.85);
    const across = ((hour + 18) % 12) / 6 - 1;
    const [arcWide, arcHigh] = uniforms.uArc.value;
    const sx = across * arcWide * 0.985;
    uniforms.uSun.value = [sx, 0.03 + arcHigh * Math.sqrt(Math.max(0, 1 - (sx / arcWide) ** 2))];
    uniforms.uNight.value = night;
    uniforms.uDay.value = 1 - night;
    // The sun is up in one half of the clock, the moon in the other. Both fade where the arc meets the city.
    uniforms.uDisc.value = (hour >= 6 && hour < 18 ? 1 : -1) * step(1, 0.86, Math.abs(across));
    const evening = [0.62, 0.24, 0.16];
    uniforms.uHaze.value = [0, 1, 2].map((n) => cool[n] * 0.2 * day + evening[n] * 0.5 * dusk + (third[n] * 0.8 + 0.05) * 0.24 * night);

    renderer.render({ scene: skyLayer, camera, clear: true });
    for (const layer of layers) renderer.render({ scene: layer, camera, clear: false });
    cards.forEach((_, n) => placeCard(n, s, camera.projectionViewMatrix));
  };

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    look.toX = (e.clientX / window.innerWidth) * 2 - 1;
    look.toY = 1 - (e.clientY / window.innerHeight) * 2;
  };
  const lost = (e) => { e.preventDefault(); if (!gone) onLost(); };
  const resize = new ResizeObserver(() => { if (view.clientWidth !== width || view.clientHeight !== height) layout(); });

  layout();
  view.prepend(canvas);
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  resize.observe(view);
  canvas.addEventListener('webglcontextlost', lost);
  window.addEventListener('pointermove', onMove, { passive: true });
  document.fonts?.load(FONT, symbols[0]).then((faces) => { if (faces.length && !gone) { drawFloor(); tall = cards.map((card) => card.offsetHeight); } }, () => {});
  frame = requestAnimationFrame(draw);

  return {
    /** How far to scroll into the room, in pixels, to be at a stop. */
    placeOf: (n) => ((n + 1) / (keys.length - 1)) * (room.offsetHeight - height * (1 + TAIL)),
    /** Rises above the board and fades out. The page under it has to be in place by then. */
    leave(done) {
      if (leaving < 0) [leaving, onLeft] = [0, done];
    },
    stop() {
      gone = true;
      takeStage(false);
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('webglcontextlost', lost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
