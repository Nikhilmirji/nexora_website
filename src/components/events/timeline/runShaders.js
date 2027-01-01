/** The programs that draw Live Run (runScene.js). Everything is lit by the signal, and by the time of day. */

const shared = `#version 300 es
precision highp float;
out vec4 pixel;
uniform vec3 uCool; uniform vec3 uWarm; uniform vec3 uThird; uniform vec3 uHaze;
uniform float uTime; uniform float uAt; uniform float uNight; uniform float uWave;
uniform vec3 uSignal; uniform vec3 uEye; uniform vec2 uCore;
// The far end of the board sinks into the colour of the horizon.
float fog(vec3 p) { float d = distance(p, uEye) / 62.0; return exp(-d * d * 1.6); }
// The wave of light that runs over the city when the signal reaches the core.
float wave(vec2 p) { float d = distance(p, uCore) - uWave * 90.0; return uWave > 0.0 ? exp(-d * d / 26.0) + 0.55 * step(d, 0.0) : 0.0; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;

/** The sky is a clock: sun and moon cross it on an arc with one mark for every hour. */
export const sky = {
  vertex: `#version 300 es
in vec2 position;
uniform vec3 uRight; uniform vec3 uUp; uniform vec3 uForward; uniform vec2 uLens;
out vec3 vRay;
void main() { vRay = uForward + uRight * position.x * uLens.x + uUp * position.y * uLens.y; gl_Position = vec4(position, 1.0, 1.0); }`,
  fragment: `${shared}
uniform vec2 uSun; uniform float uDay; uniform float uDisc; uniform vec2 uArc;
in vec3 vRay;
float arc(float x) { return 0.03 + uArc.y * sqrt(max(0.0, 1.0 - x * x / (uArc.x * uArc.x))); }
void main() {
  vec3 ray = normalize(vRay);
  vec2 at = vec2(atan(ray.x, -ray.z), ray.y);
  float up = max(at.y, 0.0);
  vec3 color = vec3(0.012, 0.012, 0.042) + uHaze * exp(-up * 7.5);

  // Stars, only after dark.
  vec2 cell = floor(at * 95.0);
  vec2 spot = fract(at * 95.0) - 0.5 - 0.6 * (vec2(hash(cell), hash(cell + 7.0)) - 0.5);
  float star = step(0.93, hash(cell + 3.0)) * smoothstep(0.13, 0.0, length(spot));
  color += vec3(0.8, 0.9, 1.0) * star * uNight * smoothstep(0.02, 0.2, up) * (0.5 + 0.5 * sin(uTime * 1.7 + hash(cell) * 40.0));

  // The arc and its marks. The hours that have passed are lit.
  float soft = fwidth(at.y) * 1.2;
  vec3 tint = mix(uCool, uWarm, uDay);
  if (abs(at.x) < uArc.x) {
    // Measured across the arc, so it stays as thin where it is steep.
    float slope = (arc(at.x + 0.001) - arc(at.x - 0.001)) / 0.002;
    float line = 1.0 - smoothstep(0.0006, 0.0006 + soft, abs(at.y - arc(at.x)) / sqrt(1.0 + slope * slope));
    float passed = step(at.x, uSun.x);
    color += tint * line * mix(0.13, 0.5, passed);
  }
  for (int i = 0; i <= 12; i++) {
    float x = (float(i) / 6.0 - 1.0) * uArc.x * 0.985;
    vec2 d = abs(at - vec2(x, arc(x) + 0.014));
    float tall = i == 0 || i == 6 || i == 12 ? 0.013 : 0.006;
    color += tint * (1.0 - smoothstep(0.0011, 0.0011 + soft, d.x)) * (1.0 - smoothstep(tall, tall + soft, d.y)) * mix(0.22, 0.8, step(x, uSun.x));
  }

  // The sun by day. By night the moon, with a bite taken out of it.
  float far = distance(at, uSun);
  float disc = 1.0 - smoothstep(0.034, 0.034 + soft * 1.5, far);
  float bite = smoothstep(0.03, 0.03 + soft * 1.5, distance(at, uSun + vec2(0.016, 0.009)));
  color += uWarm * (disc * 1.1 + 0.42 * exp(-far * 15.0)) * max(uDisc, 0.0);
  color += vec3(0.86, 0.95, 1.0) * (disc * bite + 0.16 * exp(-far * 17.0)) * max(-uDisc, 0.0);
  pixel = vec4(color, 1.0);
}`,
};

/** The board itself: the same circuit as behind the rest of the site, with its logos and symbols. */
export const floor = {
  vertex: `#version 300 es
in vec3 position;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 uEye;
out vec3 vWorld;
void main() { vWorld = vec3(position.x + uEye.x, 0.0, position.z + uEye.z); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0); }`,
  fragment: `${shared}
uniform sampler2D uBoard; uniform sampler2D uArt; uniform float uSize;
in vec3 vWorld;
void main() {
  vec2 at = vec2(vWorld.x, -vWorld.z) / 50.0 + vec2(0.5, 0.0);
  vec3 board = texture(uBoard, at).rgb;
  vec4 art = texture(uArt, at);
  // Close to the eye the picture is stretched. Its lines get a new, sharp edge there.
  float dots = max(length(dFdx(at)), length(dFdy(at))) * uSize;
  float line = mix(smoothstep(0.5 - 0.35 * dots - 0.03, 0.5 + 0.35 * dots + 0.03, board.r), board.r, smoothstep(0.45, 1.1, dots));
  float along = board.g / max(board.r, 0.004);
  float own = floor(board.b / max(board.r, 0.004) * 32.0 + 0.5) / 32.0;
  float gap = fract(uTime * (0.12 + 0.12 * own) + own * 7.0 - along * 0.8);
  float beat = smoothstep(0.13, 0.0, gap) * step(0.4, fract(own * 13.7)) * smoothstep(1.4, 0.5, dots);

  float far = distance(vWorld.xz, uSignal.xz);
  float lamp = exp(-far * far / 46.0);
  float behind = smoothstep(-7.0, 9.0, vWorld.z - uSignal.z);
  float all = wave(vWorld.xz);
  vec3 tint = own < 0.55 ? uCool : own < 0.8 ? uWarm : uThird;
  vec3 color = vec3(0.016, 0.018, 0.05) + uHaze * 0.10 + uCool * lamp * 0.05;
  color += tint * line * (0.15 + 0.22 * behind + 0.75 * lamp + 0.8 * all + 1.1 * beat * (0.35 + 0.65 * behind));
  color += mix(vec3(0.55, 0.72, 0.92) * art.a, art.rgb, 0.85) * (0.22 + 0.25 * behind + 0.7 * lamp + 0.6 * all);
  pixel = vec4(mix(uHaze + vec3(0.012, 0.012, 0.042), color, fog(vWorld)), 1.0);
}`,
};

/** Chips and blocks. Each switches on when the signal passes it. */
export const blocks = {
  vertex: `#version 300 es
in vec3 position; in vec3 normal; in vec2 uv;
in vec3 iPlace; in vec3 iSize; in vec3 iKind;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vWorld; flat out vec3 vNormal; out vec2 vOn; flat out vec2 vFace; flat out vec3 vKind;
void main() {
  vWorld = position * iSize + iPlace;
  vNormal = normal; vKind = iKind;
  vFace = abs(normal.y) > 0.5 ? iSize.xz : abs(normal.x) > 0.5 ? iSize.zy : iSize.xy;
  vOn = uv * vFace;
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}`,
  fragment: `${shared}
in vec3 vWorld; flat in vec3 vNormal; in vec2 vOn; flat in vec2 vFace; flat in vec3 vKind;
void main() {
  float at = vKind.x; float seed = vKind.y; float main = vKind.z;
  float power = smoothstep(at - 5.0, at + 2.0, uAt);
  float flash = exp(-abs(uAt - at) * 0.4);
  float all = wave(vWorld.xz);
  vec3 tint = main > 0.5 ? uCool : seed < 0.55 ? uCool : seed < 0.78 ? uWarm : uThird;

  vec2 edge = min(vOn, vFace - vOn);
  float near = min(edge.x, edge.y);
  float soft = max(fwidth(vOn.x), fwidth(vOn.y));
  float thick = main > 0.5 ? 0.03 : 0.022;
  float line = (1.0 - smoothstep(thick, thick + soft * 1.2, near)) * min(1.0, thick * 2.5 / max(soft, 0.001) + 0.25);

  vec3 color = vec3(0.022, 0.024, 0.062) * (vNormal.y > 0.5 ? 1.5 : abs(vNormal.x) > 0.5 ? 0.7 : 1.0) + uHaze * 0.09;
  if (vNormal.y > 0.5) {
    // The marking on top of a chip.
    float inner = abs(near - min(vFace.x, vFace.y) * 0.17);
    color += tint * (1.0 - smoothstep(0.012, 0.012 + soft, inner)) * (0.10 + 0.35 * power);
  } else if (main < 0.5) {
    // Rows of small lights on the sides, more of them at night.
    vec2 cell = vec2(0.30, 0.24);
    vec2 id = floor(vOn / cell);
    vec2 f = fract(vOn / cell);
    float lit = step(0.80 - 0.28 * uNight, hash(id + seed * 91.0)) * step(0.22, f.x) * step(f.x, 0.78) * step(0.36, f.y) * step(f.y, 0.66) * step(0.14, near);
    color += mix(tint, vec3(1.0, 0.95, 0.85), 0.3) * lit * (0.10 + 0.55 * power) * smoothstep(0.25, 0.05, soft);
  }
  color += tint * line * (0.16 + 0.42 * power + (main > 0.5 ? 0.6 : 0.35) * flash + 0.7 * all);
  pixel = vec4(mix(uHaze + vec3(0.012, 0.012, 0.042), color, fog(vWorld)), 1.0);
}`,
};

/** The line the signal runs on, with thinner ones beside it, and the branches to the chips. */
export const track = {
  vertex: `#version 300 es
in vec3 position; in vec3 data;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vWorld; out vec3 vData;
void main() { vWorld = position; vData = data; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragment: `${shared}
in vec3 vWorld; in vec3 vData;
float stroke(float x, float at, float half_, float soft) { return (1.0 - smoothstep(half_, half_ + soft, abs(x - at))) * min(1.0, half_ * 2.6 / soft + 0.2); }
void main() {
  float x = vData.x; float at = vData.y; float branch = vData.z;
  float soft = max(fwidth(x), 0.004) * 1.3;
  float lit = smoothstep(at - 0.25, at + 0.05, uAt);
  float tail = lit * exp(-(uAt - at) / 7.0);
  float all = wave(vWorld.xz);
  float wide = branch > 0.5 ? 0.30 : 1.35;
  float cover = 1.0 - smoothstep(wide * 0.75, wide, abs(x));
  float main = stroke(x, 0.0, branch > 0.5 ? 0.045 : 0.075, soft);
  vec3 color = uCool * main * (0.24 + 0.85 * lit) + vec3(1.0) * main * tail * 0.9;
  color += uCool * lit * exp(-x * x * (branch > 0.5 ? 70.0 : 14.0)) * (0.16 + 0.5 * tail);
  if (branch < 0.5) {
    for (int i = 1; i <= 3; i++) {
      float side = 0.28 * float(i) + 0.08;
      float lane = stroke(abs(x), side, 0.02, soft);
      float own = float(i) + (x > 0.0 ? 3.0 : 0.0);
      float packet = smoothstep(0.05, 0.0, fract(at * 0.055 - uTime * (0.32 + 0.05 * own) + own * 0.37));
      color += (i == 2 ? uWarm : i == 3 ? uThird : uCool) * lane * (0.20 + 0.35 * lit + 1.5 * packet);
    }
  }
  color *= 1.0 + 0.8 * all;
  float clear = fog(vWorld);
  pixel = vec4((vec3(0.016, 0.018, 0.05) * cover + color) * clear, cover * clear);
}`,
};

/** The name of a day, printed on the board like the labels on a real one. */
export const print = {
  vertex: `#version 300 es
in vec3 position; in vec2 uv;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix;
out vec3 vWorld; out vec2 vUv;
void main() { vWorld = position; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragment: `${shared}
uniform sampler2D uText; uniform float uStart;
in vec3 vWorld; in vec2 vUv;
void main() {
  float ink = texture(uText, vUv).a;
  float glow = 0.30 + 0.75 * smoothstep(uStart - 16.0, uStart - 4.0, uAt);
  pixel = vec4(uWarm * glow, 1.0) * ink * fog(vWorld);
}`,
};

/** The signal: a point of light that always faces the visitor. */
export const spark = {
  vertex: `#version 300 es
in vec2 position;
uniform mat4 viewMatrix; uniform mat4 projectionMatrix; uniform vec3 uSignal; uniform float uSpan;
out vec2 vAt;
void main() { vAt = position; vec4 p = viewMatrix * vec4(uSignal, 1.0); p.xy += position * uSpan; gl_Position = projectionMatrix * p; }`,
  fragment: `${shared}
in vec2 vAt;
void main() {
  float d = length(vAt);
  float edge = smoothstep(1.0, 0.55, d);
  float ray = exp(-abs(vAt.y) * 38.0) * exp(-abs(vAt.x) * 3.6) + 0.55 * exp(-abs(vAt.x) * 38.0) * exp(-abs(vAt.y) * 5.0);
  float ring = exp(-pow((d - fract(uTime * 0.8) * 0.8) * 24.0, 2.0)) * (1.0 - fract(uTime * 0.8));
  vec3 color = vec3(1.0) * smoothstep(0.075, 0.045, d) + uCool * (0.55 * exp(-d * 6.5) + 0.7 * ray + 0.35 * ring);
  pixel = vec4(color * edge, 0.0);
}`,
};
