/*
 * Mercek sahnesi ve alt bolumlerin atmosferi ayni isigi paylasir: renkler, gurultu ve
 * ipeksi isik akislari burada tanimlidir. Kullanan shader once uTime degiskenini bildirmelidir.
 */

export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`

export const LIGHT_GLSL = `
// sRGB paletin dogrusal karsiliklari
const vec3 BLACK = vec3(0.0006, 0.0021, 0.0030);   // #02070A
const vec3 NAVY = vec3(0.0021, 0.0091, 0.0222);    // #071529
const vec3 OCEAN = vec3(0.0024, 0.0685, 0.2307);   // #084B85
const vec3 BLUE = vec3(0.0006, 0.3095, 0.7305);    // #0297DE
const vec3 ICE = vec3(0.1779, 0.6867, 1.0);        // #75D8FF
const vec3 ORANGE = vec3(0.9734, 0.1714, 0.0742);  // #FC734D
const vec3 COPPER = vec3(0.2195, 0.0467, 0.0296);  // #813D30
const vec3 CORAL = vec3(1.0, 0.3564, 0.1912);      // #FFA17E
const vec3 PEACH = vec3(1.0, 0.6172, 0.4564);      // #FFCEB4
const vec3 SOFT = vec3(0.9131, 0.8963, 0.8632);    // #F5F3EF

// Tam sayili karma: kayan noktali surumler bazi ekran kartlarinda hucre sinirlarinda leke birakir.
float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)) + 32768);
  uint h = (q.x * 1597334673u) ^ (q.y * 3812015801u);
  h = (h ^ (h >> 16u)) * 2246822519u;
  h ^= h >> 13u;
  return float(h & 16777215u) / 16777216.0;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 3; i++) {
    sum += amp * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p;
    amp *= 0.46;
  }
  return sum;
}

float blob(vec2 p, vec2 c, vec2 size) {
  vec2 d = (p - c) / size;
  return exp(-dot(d, d));
}

float sq(float v) {
  return v * v;
}

/*
 * Bir isik akisi. Uclarda acilir, ortada toplanir (odak).
 * spread.x sol uctaki, spread.y sag uctaki yuksekligi verir.
 */
float streamY(float x, vec2 spread, float phase) {
  float fan = 1.0 - exp(-x * x * 0.13);
  float side = mix(spread.x, spread.y, smoothstep(-1.2, 1.2, x));
  float wave = 0.26 * sin(x * 0.62 + phase + uTime * 0.12)
    + 0.09 * sin(x * 1.37 - uTime * 0.17 + phase * 2.3);
  return (side + wave) * fan;
}

float silk(vec2 p, vec2 spread, float phase, float width, float speed) {
  float fan = 1.0 - exp(-p.x * p.x * 0.13);
  float w = width * (0.2 + 0.8 * fan);
  float d = (p.y - streamY(p.x, spread, phase)) / w;
  if (abs(d) > 3.5) return 0.0;
  // uzun pozlama: gurultu akis yonunde gerilir
  float broad = noise(vec2(p.x * 0.62 - uTime * speed + phase * 7.0, d * 1.5 + phase));
  float fine = noise(vec2(p.x * 1.1 - uTime * speed * 1.8, d * 5.5 + phase * 3.0));
  float body = exp(-d * d * 1.1) * (0.18 + 0.95 * broad * broad);
  float thread = exp(-sq((d - (fine - 0.5) * 1.6) * 3.2)) * broad * 0.55;
  return body + thread;
}

/* ton esleme ve gamma */
vec3 develop(vec3 col) {
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  return pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
}
`
