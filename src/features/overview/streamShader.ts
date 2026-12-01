/*
 * Review Streams'in isigi. Her PR akisi orgulu bir isik demeti; akislar kalin bir cam mercekte
 * birlesir, mercekten cikan isik asagiya, calisma guvertelerinin arkasina dokulur.
 * Isigin anlami veriden gelir: son tamamlanan analizinde bulgu olan akis mercege yaklasirken
 * isinir, bulgusuz olan soguk kalir, sonucu olmayan soluktur. Arkadaki bulanik seritler veri
 * tasimaz, yalnizca derinlik verir.
 * Koordinatlar piksel ve sol-ust kokenlidir; geometry.ts ile ayni.
 */

import { LIGHT_GLSL, VERTEX_SHADER } from '@/features/landing/shaderCommon'
import { MAX_LANES, type Scene } from './geometry'

const FRAGMENT = `#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2 uSize;        // tuval, CSS pikseli
uniform float uStage;      // veri sahnesinin yuksekligi
uniform float uRatio;
uniform float uTime;
uniform vec3 uLens;        // x, y, yaricap
uniform vec3 uBend;        // birlesme baslangici, sonu, dalga
uniform float uStart;
uniform int uCount;
uniform vec4 uLane[${MAX_LANES}];   // from, to, phase, durum (1 bulgulu, 0 bulgusuz, -1 sonucsuz)
uniform float uFocus;      // vurgulanan akis; -1 yok
uniform float uHeat;       // mercekte bulgu var mi: 0..1

${LIGHT_GLSL}

float laneY(vec4 lane, float x) {
  float bend = smoothstep(uBend.x, uBend.y, x);
  float sway = sin(x * 0.011 + lane.z) * uBend.z * (1.0 - bend);
  return mix(lane.x, lane.y, bend) + sway;
}

vec3 field(vec2 p) {
  float t = uTime;
  vec2 lens = uLens.xy;
  float R = uLens.z;
  float H = uStage;
  vec2 warp = vec2(fbm(p * 0.005 + vec2(t * 0.022, 0.0)), fbm(p * 0.005 + vec2(4.1, -t * 0.018))) - 0.5;
  vec2 q = p + warp * 62.0;

  // hacimli isik: soguk akislarin basinda, sicaklik mercegin cevresinde ve guvertelerin altinda
  vec3 col = BLACK;
  col += NAVY * blob(q, vec2(uSize.x * 0.44, H * 0.48), vec2(uSize.x * 0.52, H * 0.66)) * 0.8;
  col += OCEAN * blob(q, vec2(mix(uStart, lens.x, 0.4), -H * 0.08), vec2(uSize.x * 0.27, H * 0.6)) * 0.66;
  col += BLUE * blob(q, lens + vec2(-R * 1.5, -R * 1.0), vec2(R * 1.8, R * 1.15)) * 0.12;
  col += COPPER * blob(q, lens + vec2(R * 1.25, R * 0.95), vec2(R * 2.7, R * 1.75)) * (0.25 + 0.7 * uHeat);
  col += ORANGE * blob(q, lens + vec2(R * 0.75, R * 0.8), vec2(R * 1.3, R * 0.7)) * 0.13 * uHeat;
  col += OCEAN * blob(q, vec2(uSize.x * 0.16, H + 150.0), vec2(uSize.x * 0.26, 190.0)) * 0.5;
  col += BLUE * blob(q, vec2(uSize.x * 0.42, H + 70.0), vec2(uSize.x * 0.15, 80.0)) * 0.07;
  col += COPPER * blob(q, vec2(uSize.x * 0.86, H + 130.0), vec2(uSize.x * 0.2, 200.0)) * (0.2 + 0.7 * uHeat);

  // yukaridan inen yumusak hacimli huzmeler
  vec2 source = vec2(uStart - 60.0, -H * 0.9);
  vec2 ray = q - source;
  float angle = atan(ray.y, ray.x);
  float shaft = sq(noise(vec2(angle * 17.0 + t * 0.05, 3.0))) * exp(-sq((angle - 0.78) / 0.34));
  col += mix(BLUE, ICE, 0.25) * shaft * exp(-length(ray) / (uSize.x * 0.6)) * 0.2;

  // derinlik: veri tasimayan, odak disi genis seritler
  for (int k = 0; k < 3; k++) {
    float fk = float(k);
    float yy = H * (0.18 + 0.34 * fk) + sin(q.x * (0.0042 + 0.001 * fk) + t * (0.07 + 0.02 * fk) + fk * 2.1) * H * 0.2;
    float dd = (q.y - yy) / (26.0 + 14.0 * fk);
    float tex = noise(vec2(q.x * 0.004 - t * 0.04 * (fk + 1.0), dd * 0.9 + fk * 5.0));
    col += mix(OCEAN, COPPER, smoothstep(lens.x - R * 2.5, uSize.x, q.x) * uHeat)
      * exp(-dd * dd) * tex * tex * 0.24 * smoothstep(uStart - 120.0, uStart + 200.0, p.x);
  }

  float enter = smoothstep(uStart - 250.0, uStart + 40.0, p.x);
  for (int i = 0; i < ${MAX_LANES}; i++) {
    if (i >= uCount) break;
    vec4 lane = uLane[i];
    float bend = smoothstep(uBend.x, uBend.y, p.x);
    float d = p.y - laneY(lane, p.x);
    float focus = uFocus < 0.0 ? 1.0 : (abs(uFocus - float(i)) < 0.5 ? 1.7 : 0.45);

    vec3 cold = mix(BLUE, ICE, 0.18);
    vec3 end = lane.w > 0.5 ? mix(ORANGE, CORAL, 0.3) : (lane.w > -0.5 ? ICE : OCEAN * 1.3);
    vec3 tone = mix(cold, end, bend);

    // uzun pozlama: gurultu akis boyunca gerilir, teller akisla birlikte ilerler
    float broad = noise(vec2(p.x * 0.0068 - t * 0.19 + lane.z * 7.0, d * 0.062 + lane.z));
    float fine = noise(vec2(p.x * 0.013 - t * 0.33, d * 0.24 + lane.z * 3.0));
    float spread = mix(19.0, 6.5, bend);
    float body = exp(-sq(d / spread)) * (0.08 + 0.66 * broad * broad);
    float thread = exp(-sq((d - (fine - 0.5) * spread * 1.9) / 1.5)) * broad * 0.55;
    float core = exp(-sq(d / 1.2)) * 0.36;
    // orgu: akisin cevresine sarilan iki ince tel
    float swing = spread * 1.15 * (1.0 - bend * 0.7);
    float braidA = d - sin(p.x * 0.017 - t * 0.35 + lane.z * 2.0) * swing;
    float braidB = d + sin(p.x * 0.012 - t * 0.22 + lane.z) * swing * 0.8;
    float braid = (exp(-sq(braidA / 0.9)) + exp(-sq(braidB / 0.8))) * (0.05 + 0.3 * fine * fine);
    float run = fract(p.x * 0.0034 - t * 0.082 + lane.z * 0.31);
    float pulse = (exp(-sq((run - 0.82) * 15.0)) + 0.3 * smoothstep(0.45, 0.82, run) * step(run, 0.82))
      * exp(-sq(d / 2.0));

    float before = 1.0 - smoothstep(lens.x - R * 0.2, lens.x + R * 0.5, p.x);
    float strength = (lane.w < -0.5 ? 0.55 : 1.0) * focus;
    col += tone * (body * 0.6 + thread * 0.75 + core + braid) * enter * before * strength;
    col += mix(tone, SOFT, 0.5) * pulse * enter * before * strength * 0.9;

    // mercekten cikan isin: acilarak soner
    if (p.x > lens.x) {
      float out_ = (p.x - lens.x) / R;
      float fan = lens.y + (lane.y - lens.y) * (1.0 + out_ * 3.4) + sin(p.x * 0.014 + lane.z - t * 0.3) * out_ * 5.0;
      float dd = p.y - fan;
      float beam = exp(-sq(dd / (3.0 + out_ * 15.0))) * (0.2 + 0.55 * broad) + exp(-sq(dd / 1.3)) * 0.16;
      col += end * beam * smoothstep(0.15, 0.9, out_) * exp(-max(out_ - 0.9, 0.0) * 1.15) * focus * 0.75;
    }
  }

  // mercekten asagiya, son incelemenin guvertesine dokulen isik
  float fall = p.y - (lens.y + R * 0.7);
  if (fall > 0.0) {
    float centre = lens.x + R * 0.28 + sin(fall * 0.016 - t * 0.25) * 10.0 + fall * 0.18;
    float width = 14.0 + fall * 0.34;
    float dx = (p.x - centre) / width;
    float tex = noise(vec2(dx * 2.6, fall * 0.012 - t * 0.2));
    col += mix(ICE, mix(ORANGE, CORAL, 0.4), uHeat) * exp(-dx * dx) * (0.1 + 0.5 * tex * tex)
      * smoothstep(0.0, R * 0.7, fall) * exp(-fall / 240.0) * 0.62;
  }
  return col;
}

/* cam kenari: sol ust soguk, sag alt sicak */
vec3 rim(vec2 dir, float r, float px, float strength) {
  float cold = max(dot(dir, normalize(vec2(-0.72, -0.7))), 0.0);
  float warm = max(dot(dir, normalize(vec2(0.74, 0.67))), 0.0);
  float line = exp(-sq((r - 1.0 + px * 1.2) / (px * 1.2)));
  float inner = smoothstep(0.72, 1.0, r) * step(r, 1.0);
  vec3 tint = ICE * pow(cold, 2.4) + mix(ORANGE, CORAL, 0.35) * pow(warm, 2.4) * (0.35 + 0.65 * uHeat);
  vec3 col = tint * (line * 1.2 + inner * inner * inner * 0.36);
  col += SOFT * line * (0.06 + 0.5 * pow(cold, 14.0) + 0.3 * pow(warm, 18.0));
  return col * strength;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio;
  float t = uTime;
  vec2 lens = uLens.xy;
  float R = uLens.z;
  vec2 rel = (p - lens) / R;
  float r = length(rel);
  vec2 dir = rel / max(r, 0.001);
  float px = 1.0 / (R * uRatio);
  float mask = 1.0 - smoothstep(1.0 - px * 1.5, 1.0, r);

  // on planda kucuk, ikinci bir cam: derinlik
  vec2 satCentre = lens + vec2(-R * 0.98, R * 0.82);
  float satR = R * 0.3;
  vec2 satRel = (p - satCentre) / satR;
  float sat = length(satRel);
  float satMask = (1.0 - smoothstep(0.94, 1.02, sat)) * (1.0 - mask);

  // kalin mercek: merkez buyutur, pah kusagi ters yone kirar, kenarda renkler ayrisir
  float bend = pow(min(r, 1.0), 6.0);
  float bevel = smoothstep(0.8, 0.9, r) * (1.0 - smoothstep(0.93, 1.0, r));
  vec2 twist = vec2(-dir.y, dir.x) * bevel * R * 0.17;
  vec2 at = mix(p, lens + rel * R * (0.62 + 0.64 * bend - 0.22 * bevel) + twist, mask);
  at += satRel * satMask * satR * -0.28 * pow(min(sat, 1.0), 3.0);

  vec3 col = field(at);
  if (mask > 0.0 && bend > 0.08) {
    vec2 split = dir * bend * 7.0;
    col.r = mix(col.r, field(at - split).r, mask);
    col.b = mix(col.b, field(at + split).b, mask);
  }

  // sayi okunabilsin diye camin ortasi koyulasir
  col *= 1.0 - mask * 0.74 * exp(-sq(r / 0.6) * 1.4);
  col += mix(OCEAN, COPPER, smoothstep(-0.6, 0.8, rel.x + rel.y) * uHeat) * mask * (0.07 + 0.09 * bevel);

  // kenar, pah ve arka yuzey
  col += rim(dir, r, px, 1.0);
  col += rim(dir, r / 0.865, px / 0.865, 0.42) * mask;
  float back = length((p - lens - vec2(-R * 0.05, -R * 0.04)) / R);
  col += mix(ICE, CORAL, smoothstep(-0.8, 0.8, dir.x + dir.y)) * exp(-sq((back - 0.945) / (px * 1.3))) * 0.2 * mask;
  col += SOFT * exp(-sq((r - 0.56) / (px * 1.1))) * 0.05;
  // yuzeyde yavasca dolasan parilti
  float sweep = pow(max(dot(dir, vec2(cos(t * 0.13 - 2.3), sin(t * 0.13 - 2.3))), 0.0), 22.0);
  col += mix(ICE, SOFT, 0.5) * sweep * exp(-sq((r - 0.9) / 0.03)) * 0.55;
  float glintWarm = pow(max(dot(dir, vec2(cos(0.75 - t * 0.09), sin(0.75 - t * 0.09))), 0.0), 18.0);
  col += PEACH * glintWarm * exp(-sq((r - 0.93) / 0.022)) * 0.4 * (0.3 + 0.7 * uHeat);

  // arkadaki genis ince cam
  vec2 veilRel = (p - lens - vec2(R * 0.2, R * 0.07)) / (R * vec2(1.62, 1.38));
  float veil = length(veilRel);
  float veilLine = exp(-sq((veil - 1.0) * R * 1.2));
  float veilSheen = pow(0.5 + 0.5 * cos(atan(veilRel.y, veilRel.x) * 2.0 - 2.2 + sin(t * 0.11) * 0.5), 5.0);
  col += mix(ICE, ORANGE, smoothstep(-0.7, 0.7, veilRel.x + veilRel.y) * uHeat) * veilLine
    * (0.05 + 0.4 * veilSheen) * (1.0 - mask);

  // kucuk cam
  col = mix(col, col * 1.08 + OCEAN * 0.02, satMask);
  col += rim(satRel / max(sat, 0.001), sat, 1.0 / (satR * uRatio), 0.5) * (1.0 - mask);

  float outside = max(r - 1.0, 0.0);
  col += mix(BLUE, ORANGE, smoothstep(-0.7, 0.7, dir.x + dir.y) * uHeat) * exp(-outside * 5.5) * 0.13 * (1.0 - mask);

  col = develop(col);
  // kenarlar sayfanin zeminine karisir
  float fade = smoothstep(uSize.y, uStage * 0.9, p.y) * smoothstep(0.0, uStage * 0.16, p.y);
  fade *= smoothstep(uSize.x, uSize.x - 110.0, p.x) * smoothstep(0.0, 120.0, p.x);
  vec3 ground = vec3(0.0078, 0.0275, 0.0392);
  col = mix(ground, col, fade);
  col += (hash(gl_FragCoord.xy + fract(uTime * 5.0) * 61.0) - 0.5) * 0.026 * fade;
  outColor = vec4(col, 1.0);
}
`

export interface StreamRenderer {
  render(scene: Scene, time: number, focus: number, ratio: number): void
  dispose(): void
}

/** WebGL2 yoksa null doner; ince SVG cizgileri tek basina kalir. */
export function createStreamRenderer(canvas: HTMLCanvasElement): StreamRenderer | null {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Review Streams shader derlenemedi:', gl.getShaderInfoLog(shader))
      return null
    }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const uniform = {
    size: at('uSize'),
    stage: at('uStage'),
    ratio: at('uRatio'),
    time: at('uTime'),
    lens: at('uLens'),
    bend: at('uBend'),
    start: at('uStart'),
    count: at('uCount'),
    lanes: at('uLane[0]'),
    focus: at('uFocus'),
    heat: at('uHeat'),
  }
  const lanes = new Float32Array(MAX_LANES * 4)

  return {
    render(scene, time, focus, ratio) {
      const total = scene.height + scene.depth
      const width = Math.max(1, Math.round(scene.width * ratio))
      const height = Math.max(1, Math.round(total * ratio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        canvas.style.height = `${total}px`
        gl.viewport(0, 0, width, height)
      }
      let heat = 0
      lanes.fill(0)
      scene.lanes.forEach((lane, index) => {
        const latest = lane.pullRequest.latestCompleted
        const state = latest === null ? -1 : latest.findingCount > 0 ? 1 : 0
        if (state === 1) heat = 1
        lanes.set([lane.from, lane.to, lane.phase, state], index * 4)
      })
      // veri yokken tek soluk akis
      if (scene.lanes.length === 0) lanes.set([scene.height / 2, scene.height / 2, 1, -1])
      gl.uniform2f(uniform.size, scene.width, total)
      gl.uniform1f(uniform.stage, scene.height)
      gl.uniform1f(uniform.ratio, width / scene.width)
      gl.uniform1f(uniform.time, time)
      gl.uniform3f(uniform.lens, scene.lens.x, scene.lens.y, scene.lens.radius)
      gl.uniform3f(uniform.bend, scene.bendFrom, scene.bendTo, scene.wave)
      gl.uniform1f(uniform.start, scene.start)
      gl.uniform1i(uniform.count, Math.max(1, scene.lanes.length))
      gl.uniform4fv(uniform.lanes, lanes)
      gl.uniform1f(uniform.focus, focus)
      gl.uniform1f(uniform.heat, heat)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose: () => gl.deleteProgram(program),
  }
}
