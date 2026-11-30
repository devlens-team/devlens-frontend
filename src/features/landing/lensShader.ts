/*
 * Acilis sahnesi tek bir fragment shader'dir. Cercevesiz bir optik sistem: pull request'ten gelen
 * isik akislari cam katmanlardan gecer, mercek kodu okunur kilar, bulunan sorun sicak bir isik
 * teli olarak bulgu kartina tasinir.
 * Birim: ana mercegin yaricapi = 1, merkezi sifir. Cizim sirasi arkadan one:
 * atmosfer -> isik akislari -> kod -> arka cam -> ana mercek -> on cam -> isik teli.
 * Camlar, goruntuyu ornekleme koordinatini bukerek kirar; yansimalari ustune eklenir.
 */

export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`

export const FRAGMENT_SHADER = `#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2 uResolution;
uniform vec2 uCenter;      // mercek merkezi, piksel (alt-sol)
uniform float uRadius;     // mercek yaricapi, piksel
uniform float uTime;
uniform float uIntro;      // isik akislari soldan girer
uniform float uAssemble;   // cam katmanlari yerine kayar
uniform float uScan;       // ilk taramanin inisi
uniform float uFound;      // hatali satir turuncuya doner
uniform float uEmit;       // isik teli karta ulasir
uniform float uCycle;      // 0..1 surekli dongu, -1: henuz baslamadi
uniform vec2 uAnchor;      // bulgu kartinin baglanti noktasi (mercek birimi)
uniform vec2 uPointer;     // -1..1
uniform sampler2D uWide;
uniform sampler2D uFocus;
uniform vec4 uWideRect;    // x0, yUst, genislik, yukseklik
uniform vec4 uFocusRect;

const float MAGNIFY = 1.56;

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

mat2 turn(float a) {
  return mat2(cos(a), sin(a), -sin(a), cos(a));
}

vec3 sampleCode(sampler2D tex, vec4 rect, vec2 p, float lod) {
  vec2 uv = vec2((p.x - rect.x) / rect.z, (rect.y - p.y) / rect.w);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec3(0.0);
  return textureLod(tex, uv, lod).rgb;
}

vec3 blurredCode(vec2 p, float spread) {
  vec3 sum = vec3(0.0);
  float spin = hash(floor(gl_FragCoord.xy)) * 6.2831;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float r = sqrt((fi + 0.5) / 8.0) * spread;
    float a = fi * 2.39996 + spin;
    sum += sampleCode(uWide, uWideRect, p + r * vec2(cos(a), sin(a)), 2.8);
  }
  return sum / 8.0;
}

/*
 * Bir isik akisi. Uclarda acilir, mercekte toplanir (odak).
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

/* Akis uzerinde mercege dogru ilerleyen veri darbeleri */
float packets(vec2 p, vec2 spread, float phase) {
  if (p.x > -0.3) return 0.0;
  float d = p.y - streamY(p.x, spread, phase);
  float run = fract(p.x * 0.42 - uTime * 0.23 + phase * 0.37);
  float head = exp(-sq((run - 0.8) * 11.0)) + 0.35 * smoothstep(0.35, 0.8, run) * step(run, 0.8);
  return head * exp(-sq(d / 0.013)) * smoothstep(-0.3, -1.3, p.x);
}

/* Atmosfer, akislar ve kod. focus: 1 mercegin icinden, 0 disindan. */
vec3 scene(vec2 p, float focus) {
  float t = uTime;
  float breath = 0.5 + 0.5 * sin(t * 0.45);
  vec2 drift = uPointer * 0.16;

  // organik dalgalanma: butun isik ayni hava icinde
  vec2 warp = vec2(fbm(p * 0.42 + vec2(t * 0.03, 0.0)), fbm(p * 0.42 + vec2(3.7, -t * 0.025))) - 0.5;
  vec2 q = p + warp * 0.75;

  vec3 col = mix(BLACK, NAVY, blob(q, vec2(0.2, 0.2), vec2(4.2, 2.6)));

  // hacimli isik: soguk sol ustten, sicak sag alttan
  col += OCEAN * blob(q, vec2(-0.9, 1.15) + drift, vec2(2.1, 1.35)) * (0.78 + 0.16 * breath);
  col += BLUE * blob(q, vec2(-0.25, 0.72) + drift, vec2(0.95, 0.62)) * 0.2;
  col += COPPER * blob(q, vec2(1.55, -0.95) - drift, vec2(1.85, 1.25)) * (1.02 + 0.18 * (1.0 - breath));
  col += ORANGE * blob(q, vec2(0.98, -0.66) - drift, vec2(0.9, 0.56)) * 0.3;
  col += mix(OCEAN, COPPER, smoothstep(-0.8, 1.4, q.x)) * blob(q, vec2(0.2, -1.5), vec2(2.4, 0.7)) * 0.42;
  col += CORAL * blob(q, vec2(2.0, 0.35) - drift * 0.5, vec2(0.8, 1.0)) * 0.07;

  // ust soldaki kaynaktan inen yumusak isik huzmeleri
  vec2 fromSource = q - vec2(-2.4, 2.6);
  float angle = atan(fromSource.y, fromSource.x);
  float shaft = sq(noise(vec2(angle * 11.0 + t * 0.06, 2.0))) * exp(-sq((angle + 0.72) / 0.42));
  col += mix(BLUE, ICE, 0.3) * shaft * exp(-length(fromSource) * 0.34) * 0.34;

  // isik akislari
  float reveal = mix(-7.0, 8.5, uIntro);
  float shown = 1.0 - smoothstep(reveal - 2.4, reveal, p.x);
  float far = exp(-sq(p.x / 5.2));
  float heat = smoothstep(-0.7, 1.25, q.x);

  float s1 = silk(q, vec2(1.55, -1.2), 0.0, 0.34, 0.2);
  float s2 = silk(q, vec2(-1.15, 1.2), 2.1, 0.3, 0.16);
  float s3 = silk(q, vec2(0.52, -0.5), 4.4, 0.13, 0.28);
  float s4 = silk(q, vec2(2.35, -2.0), 1.2, 0.62, 0.1);
  float s5 = silk(q, vec2(-2.0, 0.15), 5.3, 0.4, 0.13);

  vec3 light = vec3(0.0);
  light += mix(BLUE, ORANGE, heat) * s1 * 0.4;
  light += mix(OCEAN * 1.6, mix(CORAL, PEACH, 0.35), heat) * s2 * 0.3;
  light += mix(ICE, PEACH, heat) * s3 * 0.34;
  light += mix(OCEAN, COPPER, heat) * s4 * 0.55;
  light += mix(BLUE, COPPER * 1.7, heat) * s5 * 0.3;
  col += light * shown * far;

  float data = packets(q, vec2(1.55, -1.2), 0.0) + packets(q, vec2(0.52, -0.5), 4.4)
    + packets(q, vec2(-1.15, 1.2), 2.1) * 0.7;
  col += mix(ICE, SOFT, 0.35) * data * shown * 0.85;

  // her dongunun basinda belirgin bir darbe akisi izleyip mercege girer; taramayi o baslatir
  if (uCycle >= 0.08 && uCycle < 0.44 && p.x < 0.0) {
    float head = mix(-5.2, -0.55, (uCycle - 0.08) / 0.34);
    float d = q.y - streamY(q.x, vec2(1.55, -1.2), 0.0);
    float fade = 1.0 - smoothstep(0.38, 0.44, uCycle);
    float spot = exp(-sq((q.x - head) / (q.x < head ? 0.7 : 0.16)));
    col += mix(ICE, SOFT, 0.45) * spot * (exp(-sq(d / 0.022)) * 1.5 + exp(-sq(d / 0.13)) * 0.3) * fade;
  }

  // mercek parazit isigi keser: kodun oturdugu bolge koyulasir
  col *= 1.0 - 0.56 * focus * blob(p, vec2(0.02, 0.0), vec2(0.82, 0.56));

  // kod
  vec3 ink = vec3(0.0);
  if (focus > 0.001) {
    bool inside = abs(p.x - (uFocusRect.x + uFocusRect.z * 0.5)) < uFocusRect.z * 0.49
      && abs(p.y - (uFocusRect.y - uFocusRect.w * 0.5)) < uFocusRect.w * 0.49;
    float soft = (1.0 - uAssemble) * 3.5 + (1.0 - focus) * 3.0;
    ink = inside ? sampleCode(uFocus, uFocusRect, p, soft) : sampleCode(uWide, uWideRect, p, soft);
  }
  if (focus < 0.999) {
    vec3 hazy = blurredCode(p, 0.075) * smoothstep(-3.2, -1.1, p.x);
    ink = mix(hazy, ink, focus);
  }
  float gain = mix(0.2, 1.0, focus);
  vec3 plain = mix(ICE, SOFT, 0.55);
  col += plain * ink.r * 0.38 * gain;
  col += mix(BLUE, ICE, 0.35) * ink.b * 0.95 * gain;

  // tarama: acilista bir kez, sonra her dongude
  float loop = uCycle < 0.0 ? 0.0 : clamp((uCycle - 0.4) / 0.24, 0.0, 1.0);
  float sweepAt = (loop > 0.0 && loop < 1.0) ? loop : uScan;
  float scanOn = smoothstep(0.0, 0.1, sweepAt) * (1.0 - smoothstep(0.8, 1.0, sweepAt));
  float sd = p.y - mix(0.85, -0.4, sweepAt);
  float sweep = exp(-sq(sd / 0.017)) + 0.4 * exp(-max(sd, 0.0) * 6.0) * step(0.0, sd);
  col += ICE * sweep * scanOn * focus * exp(-sq(p.x / 0.85)) * (0.38 + 2.4 * (ink.r + ink.b));

  // hatali satir
  float flash = uCycle < 0.0 ? 0.0 : exp(-sq((uCycle - 0.66) / 0.05));
  float band = exp(-sq(sq(p.y / 0.092))) * exp(-sq(p.x / 1.15));
  col = mix(col, col * 0.5 + COPPER * 0.26, band * uFound * focus);
  col += ORANGE * band * uFound * (0.04 + 0.07 * flash);
  vec3 flagged = mix(plain * 0.55, vec3(1.7, 0.2, 0.068) * (1.0 + 0.35 * flash), uFound);
  col = mix(col, flagged, clamp(ink.g * mix(0.3, 1.1, focus), 0.0, 1.0));

  return col;
}

/* Cam katmani. dir: kenarin disa bakan yonu, r: merkezden kenara olcu (kenar = 1). */
struct Glass {
  vec2 dir;
  float r;
  float mask;
  float px;
};

Glass shape(vec2 p, vec2 center, vec2 radii, float rotation, float wobble, float soften) {
  vec2 q = (turn(-rotation) * (p - center)) / radii;
  float len = length(q);
  float a = atan(q.y, q.x);
  // kenar hafifce akiskandir
  float r = len * (1.0 + wobble * (sin(3.0 * a + uTime * 0.33) + 0.6 * sin(5.0 * a - uTime * 0.27)));
  float px = 1.0 / (uRadius * min(radii.x, radii.y));
  float mask = 1.0 - smoothstep(1.0 - px * 1.5 - soften, 1.0 + soften, r);
  vec2 dir = normalize(turn(rotation) * (q / max(len, 0.001) / radii));
  return Glass(dir, r, mask, px);
}

/* Camin yansimalari: ince kenar isigi, ic parilti ve hareketli hilal. */
vec3 sheen(Glass g, float soften) {
  float cold = max(dot(g.dir, normalize(vec2(-0.72, 0.7) + uPointer * 0.35)), 0.0);
  float warm = max(dot(g.dir, normalize(vec2(0.74, -0.67) + uPointer * 0.35)), 0.0);
  float width = g.px * 1.15 + soften * 0.6;
  float line = exp(-sq((g.r - 1.0 + width) / width));
  float inner = smoothstep(0.76, 1.0, g.r) * g.mask;
  vec3 tint = ICE * pow(cold, 2.5) + mix(ORANGE, CORAL, 0.35) * pow(warm, 2.5);
  vec3 col = tint * (line * 1.25 + inner * inner * inner * 0.34);
  col += SOFT * line * (0.045 + 0.5 * pow(cold, 14.0) + 0.3 * pow(warm, 18.0));
  col += mix(ICE, SOFT, 0.5) * exp(-sq((g.r - 0.885) / 0.034)) * pow(cold, 9.0) * 0.34;
  col += mix(ORANGE, PEACH, 0.45) * exp(-sq((g.r - 0.93) / 0.022)) * pow(warm, 7.0) * 0.4;
  return col;
}

float pulseAt(float t, float head) {
  return exp(-sq((t - head) / 0.075));
}

void main() {
  vec2 p = (gl_FragCoord.xy - uCenter) / uRadius;
  float px = 1.0 / uRadius;

  float apart = 1.0 - uAssemble;
  float swayA = sin(uTime * 0.29);
  float swayB = cos(uTime * 0.23);

  // arka cam: genis, egik, neredeyse gorunmez
  Glass veil = shape(p,
    vec2(0.3, -0.14) + vec2(0.9, -0.35) * apart + uPointer * 0.055 + vec2(swayB, swayA) * 0.025,
    vec2(1.62, 1.28), -0.52 + swayA * 0.05 + apart * 0.5, 0.012, 0.006);
  // ana mercek
  Glass lens = shape(p,
    uPointer * -0.012,
    vec2(1.0 - 0.025 * swayB - 0.03 * abs(uPointer.x), 0.985 + 0.015 * swayA),
    -0.35 + uPointer.x * 0.12, 0.0055, 0.0);
  // on cam: kucuk, odak disi
  Glass shard = shape(p,
    vec2(-1.02, -0.82) + vec2(-0.8, -0.5) * apart - uPointer * 0.09 + vec2(swayA, swayB) * 0.035,
    vec2(0.5, 0.36), 0.62 + swayB * 0.08, 0.016, 0.03);

  // ornekleme koordinatini onden arkaya buk; mercekteki kodun ustunde kirma yapma
  vec2 at = p;
  at += shard.dir * shard.mask * (1.0 - lens.mask) * 0.15 * pow(min(shard.r, 1.0), 4.0);

  float focus = lens.mask * (1.0 - smoothstep(0.8, 0.99, lens.r));
  float bend = pow(min(lens.r, 1.0), 7.0);
  if (lens.mask > 0.0) {
    vec2 seen = at / MAGNIFY * (1.0 + 0.6 * bend) + uPointer * vec2(0.03, 0.024);
    at = mix(at, seen, lens.mask);
  }

  float veilBend = veil.mask * pow(min(veil.r, 1.0), 6.0) * (1.0 - lens.mask);
  at -= veil.dir * veilBend * 0.15;

  vec3 col = scene(at, focus);

  // kenarlarda renk ayrismasi
  float split = bend * lens.mask * 0.034 + veilBend * 0.022;
  if (split > 0.002) {
    vec2 shift = mix(veil.dir, lens.dir, lens.mask) * split;
    col.r = scene(at - shift, focus).r;
    col.b = scene(at + shift, focus).b;
  }

  float present = smoothstep(0.1, 0.9, uAssemble);

  // arka camin govdesi ve yansimalari (ana mercegin arkasinda kalir)
  float behind = 1.0 - lens.mask * 0.82;
  col = mix(col, col * 1.07 + mix(OCEAN, COPPER, smoothstep(-0.5, 1.0, p.x)) * 0.025,
    veil.mask * behind);
  col += sheen(veil, 0.006) * 0.48 * behind * present;

  // ana mercek: cevresine tasan isik, govde ve kalinlik
  float side = smoothstep(-0.8, 0.8, dot(lens.dir, normalize(vec2(0.75, -0.66))));
  float outside = max(lens.r - 1.0, 0.0);
  col += mix(BLUE, ORANGE, side) * (exp(-outside * 5.5) * 0.1 + exp(-outside * 17.0) * 0.12)
    * (1.0 - lens.mask) * present;
  col += sheen(lens, 0.0) * present;
  float back = length(turn(0.3) * (p - vec2(-0.045, 0.036) - uPointer * 0.035));
  col += mix(ICE, CORAL, side) * exp(-sq((back - 0.952) / (px * 1.3))) * 0.2 * lens.mask * present;
  // ince kaplama: yuzeyde gezinen genis, soluk yansima
  float film = exp(-sq((dot(p, normalize(vec2(-0.55, 0.83))) - 0.5 - uPointer.y * 0.1) / 0.2));
  col += mix(BLUE, ICE, 0.4) * film * lens.mask * smoothstep(0.2, 0.95, lens.r) * 0.065 * present;

  // on cam: buzlu govde ve yumusak kenar
  float frost = shard.mask * present;
  col = mix(col, col * 0.93 + mix(ICE, PEACH, smoothstep(-1.2, 0.0, p.x)) * 0.02, frost);
  col += sheen(shard, 0.03) * 0.4 * present;

  // isik teli: bulunan satirdan bulgu kartina
  if (uEmit > 0.001) {
    vec2 a = vec2(0.64, -0.005);
    vec2 b = uAnchor;
    vec2 c = vec2(mix(a.x, b.x, 0.95), mix(a.y, b.y, 0.08));
    float best = 1e5;
    float along = 0.0;
    vec2 prev = a;
    for (int i = 1; i <= 20; i++) {
      float s = float(i) / 20.0;
      vec2 next = mix(mix(a, c, s), mix(c, b, s), s);
      vec2 pa = p - prev;
      vec2 ba = next - prev;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
      float dist = length(pa - ba * h);
      if (dist < best) {
        best = dist;
        along = (float(i) - 1.0 + h) / 20.0;
      }
      prev = next;
    }
    float drawn = 1.0 - smoothstep(uEmit - 0.04, uEmit, along);
    float line = exp(-sq(best / (px * 1.1)));
    float glow = exp(-sq(best / 0.045));
    float head = uEmit < 0.999 ? pulseAt(along, uEmit) : 0.0;
    if (uCycle >= 0.0) {
      float travel = (uCycle - 0.66) / 0.22;
      if (travel > 0.0 && travel < 1.15) head = pulseAt(along, travel);
    }
    vec3 warmLight = mix(ORANGE, PEACH, 0.3);
    col += warmLight * drawn * (line * 0.4 + glow * 0.035);
    col += mix(warmLight, SOFT, 0.35) * drawn * head * (line * 1.3 + glow * 0.4);
    col += warmLight * exp(-sq(length(p - a) / 0.022)) * 1.2 * uFound;
  }

  // kartin arkasina dusen isik ve satirdan yayilan parilti
  float beat = uCycle < 0.0 ? 0.0 : exp(-sq((uCycle - 0.88) / 0.07));
  col += mix(ORANGE, CORAL, 0.4) * blob(p, uAnchor + vec2(0.3, -0.16), vec2(0.42, 0.3))
    * uEmit * (0.4 + 0.6 * beat) * 0.045;
  float flare = exp(-sq(p.y / 0.009)) * exp(-abs(p.x - 0.5) * 1.5);
  col += mix(ORANGE, PEACH, 0.4) * flare * uFound * 0.12;

  // ton esleme, kose karartma, gren
  col *= mix(0.1, 1.0, smoothstep(0.0, 0.7, uIntro));
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  vec2 uv = gl_FragCoord.xy / uResolution;
  col *= mix(0.62, 1.0, pow(clamp(16.0 * uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y), 0.0, 1.0), 0.2));
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  col += (hash(gl_FragCoord.xy + fract(uTime * 7.0) * 91.0) - 0.5) * 0.034;

  outColor = vec4(col, 1.0);
}
`
