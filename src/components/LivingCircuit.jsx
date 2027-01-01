import { useEffect, useRef } from 'react';
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { symbols } from '@/lib/boardArt';
import { FONT, drawBoard } from '@/lib/drawBoard';
import { stage } from '@/lib/stage';
import { isScrolling, touchOnly } from '@/lib/touch';

/**
 * The background of the site: a circuit board like the one in the logo. Between its lines sit the
 * logos of the tools the club builds with, things every developer knows, and symbols from code.
 *
 * The board rests in the dark. Signals run along its lines, and now and then a wave of light crosses
 * it. The cursor is a lamp that lights up what is near, and a click or a tap sends out a wave.
 *
 * At the top of the home page the board is darker, so the logos that float there stand out. It gets
 * its light back bit by bit as the visitor scrolls down.
 *
 * On touch screens it draws 30 pictures a second, and none while the page is moving, except at the top
 * of the home page, where it gets lighter. The board keeps still there, so nothing jumps afterwards.
 */
const vertex = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`;

const WAVES = 4;
const fragment = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uBoard; uniform sampler2D uArt;
uniform float uTime; uniform float uDrift; uniform float uQuiet; uniform float uTop; uniform vec2 uSize;
uniform vec3 uWarm; uniform vec3 uCool; uniform vec3 uThird;
uniform vec3 uLamp; uniform vec4 uWaves[${WAVES}];
void main() {
  vec2 at = vec2(vUv.x, vUv.y + uDrift);
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uSize;

  // The board: how much line is here, how far along its line, and which line.
  vec3 board = texture2D(uBoard, at).rgb;
  float line = board.r;
  float along = board.g / max(line, 0.004);
  // Rounded to what was drawn, or the soft edge of a line would tear its signal apart.
  float own = floor(board.b / max(line, 0.004) * 32.0 + 0.5) / 32.0;
  vec4 art = texture2D(uArt, at);

  // A few of the lines carry a signal, each at its own pace.
  float gap = fract(uTime * (0.09 + 0.09 * own) + own * 7.0 - along * 0.8);
  float signal = smoothstep(0.13, 0.0, gap) * step(0.45, fract(own * 13.7));

  float light = uLamp.z * exp(-dot(px - uLamp.xy, px - uLamp.xy) / 36000.0);
  for (int i = 0; i < ${WAVES}; i++) {
    float past = uWaves[i].z - distance(px, uWaves[i].xy);
    light += uWaves[i].w * (exp(-past * past / 700.0) + step(0.0, past) * exp(-past / 170.0) * 0.6);
  }
  float breath = 0.5 + 0.5 * sin(px.x * 0.0041 + uTime * 0.33) * sin(px.y * 0.0052 - uTime * 0.26);

  // Words are in the middle of the screen, so the board steps back there.
  vec2 p = (vUv - 0.5) * vec2(uSize.x / uSize.y, 1.0);
  float wide = uSize.x / uSize.y;
  float calm = mix(uQuiet, 1.0, smoothstep(0.25, 0.85, length(p / vec2(max(0.62, wide * 0.62), wide < 1.0 ? 0.95 : 0.72))));

  // Where there is more to read, the whole column of text stays calm and the margins stay lit.
  if (wide > 1.0) calm = mix(calm, mix(uQuiet, 1.0, smoothstep(0.34, 0.5, abs(vUv.x - 0.5))), 1.0 - uTop);

  vec3 tint = own < 0.55 ? uCool : own < 0.8 ? uWarm : uThird;
  vec3 color = tint * line * (0.17 + 0.13 * breath + 1.05 * light + 1.25 * signal);
  // At rest the art is a little cooler, in the light it gets its full colours.
  vec3 rest = vec3(0.55, 0.72, 0.92) * art.a;
  vec3 drawn = mix(rest, art.rgb, clamp(0.80 + light, 0.0, 1.0)) * (0.58 + 0.16 * breath + 0.50 * min(light, 1.0));

  // Behind the floating logos the board steps back, and its own logos most of all, or the two look alike.
  // On phones it is dimmer to begin with, so it needs less.
  bool phone = uSize.x < 768.0;
  color *= mix(1.0, phone ? 0.5 : 0.42, uTop);
  drawn *= mix(1.0, phone ? 0.26 : 0.2, uTop);
  gl_FragColor = vec4((color + drawn * mix(calm, 1.0, 0.3)) * calm, 0.0);
}`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/** The violet of the theme, a little lighter so it glows. */
const THIRD = rgb('#8b5cf6');

export default function LivingCircuit({ cool = '#00f0ff', warm = '#facc15', home = false }) {
  const holder = useRef(null);
  const look = useRef(null);
  const refresh = useRef(null);
  useEffect(() => {
    look.current = { cool: rgb(cool), warm: rgb(warm), home };
    refresh.current?.();
  }, [cool, warm, home]);

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = touchOnly();
    let renderer;
    try {
      renderer = new Renderer({ alpha: true, premultipliedAlpha: true, depth: false, dpr: Math.min(window.devicePixelRatio || 1, 1.5) });
    } catch {
      return; // Without a graphics card the plain dark background stays.
    }
    const { gl } = renderer;
    if (!gl || !renderer.isWebgl2) return;

    const picture = () => new Texture(gl, { generateMipmaps: false, premultiplyAlpha: true, minFilter: gl.LINEAR, magFilter: gl.LINEAR, wrapT: gl.REPEAT });
    const [board, art] = [picture(), picture()];
    const waves = Array.from({ length: WAVES }, () => ({ x: 0, y: 0, r: 0, power: 0, speed: 0 }));
    const lamp = { x: 0, y: 0, toX: 0, toY: 0, power: 0, on: false };
    const uniforms = {
      uBoard: { value: board }, uArt: { value: art }, uTime: { value: 0 }, uDrift: { value: 0 }, uQuiet: { value: 0.5 }, uTop: { value: 0 }, uSize: { value: [1, 1] },
      uWarm: { value: look.current.warm }, uCool: { value: look.current.cool }, uThird: { value: THIRD },
      uLamp: { value: [0, 0, 0] }, uWaves: { value: new Float32Array(WAVES * 4) },
    };
    const program = new Program(gl, { vertex, fragment, uniforms, depthTest: false, depthWrite: false });
    // An old graphics driver may refuse a program. The plain dark background is fine then.
    if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) return;
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

    const { canvas } = gl;
    let gone = false, frame = 0, last = 0, clock = 20, width = 0, height = 0, tall = 0, top = 0, slow = 0, beats = 0, next = 1.4, turn = 0;

    /** 1 at the top of the home page, and 0 once its first screen has scrolled away or on any other page. */
    const topness = () => {
      const left = look.current.home ? Math.max(0, 1 - window.scrollY / (height * 0.9)) : 0;
      return left * left * (3 - 2 * left);
    };
    const draw = () => {
      uniforms.uTime.value = clock;
      uniforms.uDrift.value = calm || touch ? 0 : (window.scrollY / tall) * -0.18;
      // The first screen has only the name of the club. Everywhere else there is more to read.
      uniforms.uQuiet.value = (0.36 + 0.19 * top) * (width < 768 ? 0.6 : 1);
      uniforms.uTop.value = top;
      uniforms.uSize.value = [width, tall];
      uniforms.uWarm.value = look.current.warm;
      uniforms.uCool.value = look.current.cool;
      uniforms.uLamp.value = [lamp.x, lamp.y, lamp.power];
      waves.forEach((w, i) => uniforms.uWaves.value.set([w.x, w.y, w.r, w.power * Math.max(0, 1 - w.r / Math.hypot(width, tall))], i * 4));
      renderer.render({ scene: mesh });
    };
    const paint = () => {
      const pictures = drawBoard(width, tall, renderer.dpr);
      [board, art].forEach((texture, i) => { texture.image = pictures[i]; texture.needsUpdate = true; });
      draw();
    };
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Phone address bars change the height while scrolling. Keep the picture steady.
      if (w === width && Math.abs(h - height) < 170) return;
      width = w;
      height = h;
      tall = h + (w < 768 ? 120 : 0);
      renderer.setSize(w, tall);
      top = topness();
      paint();
    };
    const wave = (x, y, power, speed) => { waves[turn++ % WAVES] = { x, y, r: 0, power, speed }; };

    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      if (touch) {
        if (now - last < 30) return;
        if (isScrolling() && top < 0.004 && topness() === 0) { last = now; return; }
      }
      const passed = (now - last) / 1000 || 0;
      last = now;
      if (passed > 0.5 || stage.taken) return; // Just back from another tab, or something covers the whole screen.
      clock += passed;

      // On a slow device a coarser picture keeps it smooth.
      slow += passed;
      if (++beats === 50) {
        if (slow / beats > (touch ? 0.045 : 0.024) && renderer.dpr > 0.75) {
          renderer.dpr = Math.max(0.75, renderer.dpr * 0.7);
          renderer.setSize(width, tall);
          paint();
        }
        slow = 0;
        beats = 0;
      }

      top += (topness() - top) * (1 - Math.exp(-passed * 7));
      const pull = 1 - Math.exp(-passed * 9);
      lamp.x += (lamp.toX - lamp.x) * pull;
      lamp.y += (lamp.toY - lamp.y) * pull;
      lamp.power += ((lamp.on ? 0.85 : 0) - lamp.power) * (1 - Math.exp(-passed * 4));
      for (const w of waves) w.r += w.speed * passed;
      if ((next -= passed) <= 0) {
        next = 6;
        // By turns from the left and from the right, a little outside the screen.
        wave(turn % 2 ? width + 40 : -40, tall * (0.15 + 0.7 * Math.random()), 0.55, 430);
      }
      draw();
    };

    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      Object.assign(lamp, { toX: e.clientX, toY: e.clientY });
      if (!lamp.on) Object.assign(lamp, { x: e.clientX, y: e.clientY, on: true });
    };
    const onLeave = () => { lamp.on = false; };
    const onPress = (e) => wave(e.clientX, e.clientY, 0.95, 620);

    resize();
    holder.current.append(canvas);
    window.addEventListener('resize', resize);
    // The symbols are set in the site's code font, which may still be on its way.
    document.fonts?.load(FONT, symbols[0]).then((faces) => { if (faces.length && !gone) paint(); }, () => {});
    if (!calm) {
      canvas.animate([{ opacity: 0 }, { opacity: 1 }], 1200);
      frame = requestAnimationFrame(loop);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onPress, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    } else {
      // The still picture is drawn again only while its brightness changes.
      refresh.current = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          top = topness();
          draw();
        });
      };
      window.addEventListener('scroll', refresh.current, { passive: true });
    }
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', refresh.current);
      refresh.current = null;
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onPress);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, []);

  return <div ref={holder} aria-hidden="true" className="absolute inset-0 overflow-hidden [&>canvas]:absolute [&>canvas]:left-0 [&>canvas]:top-0" />;
}
