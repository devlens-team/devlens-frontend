/*
 * Review Streams'in isigi: her PR akisi ipeksi bir isik teli, akislar cam bir mercekte birlesir.
 * Isigin anlami veriden gelir: son tamamlanan analizinde bulgu olan akis mercege yaklasirken
 * isinir, bulgusuz olan soguk kalir, sonucu olmayan soluktur.
 * Koordinatlar piksel ve sol-ust kokenlidir; geometry.ts ile ayni.
 */

import { LIGHT_GLSL, VERTEX_SHADER } from '@/features/landing/shaderCommon'
import { MAX_LANES, type Scene } from './geometry'

const FRAGMENT = `#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2 uSize;        // tuval, CSS pikseli
uniform float uRatio;
uniform float uTime;
uniform vec3 uLens;        // x, y, yaricap
uniform vec3 uBend;        // birlesme baslangici, sonu, dalga
uniform float uStart;
uniform int uCount;
uniform vec4 uLane[${MAX_LANES}];   // from, to, phase, durum (1 bulgulu, 0 bulgusuz, -1 sonucsuz)
uniform float uFocus;      // vurgulanan akis; -1 yok
uniform float uHeat;       // mercekteki bulgu var mi: 0..1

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
  vec2 warp = vec2(fbm(p * 0.006 + vec2(t * 0.025, 0.0)), fbm(p * 0.006 + vec2(4.1, -t * 0.02))) - 0.5;
  vec2 q = p + warp * 46.0;

  // hacimli isik: soguk akislarin basinda, sicaklik mercegin altinda
  vec3 col = BLACK;
  col += NAVY * blob(q, vec2(uSize.x * 0.45, uSize.y * 0.45), uSize * vec2(0.5, 0.62)) * 0.75;
  col += OCEAN * blob(q, vec2(mix(uStart, lens.x, 0.42), -uSize.y * 0.04), vec2(uSize.x * 0.28, uSize.y * 0.6)) * 0.62;
  col += BLUE * blob(q, lens + vec2(-R * 1.5, -R * 0.9), vec2(R * 1.7, R * 1.1)) * 0.11;
  col += COPPER * blob(q, lens + vec2(R * 1.15, R * 0.95), vec2(R * 2.5, R * 1.6)) * (0.25 + 0.65 * uHeat);
  col += ORANGE * blob(q, lens + vec2(R * 0.7, R * 0.75), vec2(R * 1.2, R * 0.65)) * 0.13 * uHeat;

  // dokuyu veren soluk genis teller; veri tasimazlar
  float veil = noise(vec2(q.x * 0.0042 - t * 0.05, (q.y + sin(q.x * 0.006) * 34.0) * 0.032));
  col += mix(OCEAN, COPPER, smoothstep(lens.x - R * 2.0, uSize.x, q.x) * uHeat)
    * pow(veil, 4.0) * 0.16 * smoothstep(0.0, uStart + 80.0, p.x);

  float enter = smoothstep(uStart - 230.0, uStart + 30.0, p.x);
  for (int i = 0; i < ${MAX_LANES}; i++) {
    if (i >= uCount) break;
    vec4 lane = uLane[i];
    float bend = smoothstep(uBend.x, uBend.y, p.x);
    float d = p.y - laneY(lane, p.x);
    float focus = uFocus < 0.0 ? 1.0 : (abs(uFocus - float(i)) < 0.5 ? 1.55 : 0.55);

    vec3 cold = mix(BLUE, ICE, 0.18);
    vec3 end = lane.w > 0.5 ? mix(ORANGE, CORAL, 0.3) : (lane.w > -0.5 ? ICE : OCEAN * 1.3);
    vec3 tone = mix(cold, end, bend);

    // uzun pozlama: gurultu akis boyunca gerilir, teller akisla birlikte ilerler
    float broad = noise(vec2(p.x * 0.007 - t * 0.2 + lane.z * 7.0, d * 0.07 + lane.z));
    float fine = noise(vec2(p.x * 0.013 - t * 0.34, d * 0.24 + lane.z * 3.0));
    float spread = mix(15.0, 6.0, bend);
    float body = exp(-sq(d / spread)) * (0.1 + 0.62 * broad * broad);
    float thread = exp(-sq((d - (fine - 0.5) * spread * 2.1) / 1.6)) * broad * 0.55;
    float core = exp(-sq(d / 1.25)) * 0.34;
    float run = fract(p.x * 0.0036 - t * 0.085 + lane.z * 0.31);
    float pulse = (exp(-sq((run - 0.82) * 15.0)) + 0.3 * smoothstep(0.45, 0.82, run) * step(run, 0.82))
      * exp(-sq(d / 2.1));

    float before = 1.0 - smoothstep(lens.x - R * 0.2, lens.x + R * 0.5, p.x);
    float strength = (lane.w < -0.5 ? 0.55 : 1.0) * focus;
    col += tone * (body * 0.62 + thread * 0.75 + core) * enter * before * strength;
    col += mix(tone, SOFT, 0.5) * pulse * enter * before * strength * 0.9;

    // mercekten cikan isin: acilarak soner
    if (p.x > lens.x) {
      float out_ = (p.x - lens.x) / R;
      float fan = lens.y + (lane.y - lens.y) * (1.0 + out_ * 3.4) + sin(p.x * 0.014 + lane.z - t * 0.3) * out_ * 5.0;
      float dd = p.y - fan;
      float beam = exp(-sq(dd / (3.0 + out_ * 14.0))) * (0.24 + 0.6 * broad) + exp(-sq(dd / 1.3)) * 0.2;
      col += end * beam * smoothstep(0.15, 0.9, out_) * exp(-max(out_ - 0.9, 0.0) * 1.15) * focus * 0.8;
    }
  }
  return col;
}

vec3 sheen(vec2 dir, float r, float px) {
  float cold = max(dot(dir, normalize(vec2(-0.72, -0.7))), 0.0);
  float warm = max(dot(dir, normalize(vec2(0.74, 0.67))), 0.0);
  float line = exp(-sq((r - 1.0 + px * 1.2) / (px * 1.2)));
  float inner = smoothstep(0.74, 1.0, r) * step(r, 1.0);
  vec3 tint = ICE * pow(cold, 2.4) + mix(ORANGE, CORAL, 0.35) * pow(warm, 2.4) * (0.35 + 0.65 * uHeat);
  vec3 col = tint * (line * 1.15 + inner * inner * inner * 0.32);
  col += SOFT * line * (0.05 + 0.45 * pow(cold, 14.0) + 0.25 * pow(warm, 18.0));
  col += mix(ICE, SOFT, 0.5) * exp(-sq((r - 0.875) / 0.03)) * pow(cold, 9.0) * 0.35;
  col += PEACH * exp(-sq((r - 0.92) / 0.022)) * pow(warm, 8.0) * 0.3 * (0.3 + 0.7 * uHeat);
  return col;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uRatio - gl_FragCoord.y) / uRatio;
  vec2 lens = uLens.xy;
  float R = uLens.z;
  vec2 rel = (p - lens) / R;
  float r = length(rel);
  vec2 dir = rel / max(r, 0.001);
  float px = 1.0 / (R * uRatio);
  float mask = 1.0 - smoothstep(1.0 - px * 1.5, 1.0, r);

  // mercek goruntuyu merkezde buyutur, kenarda buker ve renklerine ayirir
  float bend = pow(min(r, 1.0), 6.0);
  vec2 at = mix(p, lens + rel * R * (0.64 + 0.62 * bend), mask);
  vec3 col = field(at);
  if (mask > 0.0 && bend > 0.08) {
    vec2 split = dir * bend * 5.5;
    col.r = mix(col.r, field(at - split).r, mask);
    col.b = mix(col.b, field(at + split).b, mask);
  }

  // sayi okunabilsin diye camin ortasi koyulasir
  col *= 1.0 - mask * 0.72 * exp(-sq(r / 0.62) * 1.4);
  col += mix(OCEAN, COPPER, smoothstep(-0.6, 0.8, rel.x + rel.y) * uHeat) * mask * 0.07;
  col += sheen(dir, r, px);
  float back = length((p - lens - vec2(-R * 0.045, -R * 0.035)) / R);
  col += mix(ICE, CORAL, smoothstep(-0.8, 0.8, dir.x + dir.y)) * exp(-sq((back - 0.945) / (px * 1.3))) * 0.18 * mask;

  // arkadaki genis, ince cam
  vec2 veilRel = (p - lens - vec2(R * 0.22, R * 0.08)) / (R * vec2(1.52, 1.3));
  float veil = length(veilRel);
  float veilLine = exp(-sq((veil - 1.0) * R * 1.2));
  float veilSheen = pow(0.5 + 0.5 * cos(atan(veilRel.y, veilRel.x) * 2.0 - 2.2), 5.0);
  col += mix(ICE, ORANGE, smoothstep(-0.7, 0.7, veilRel.x + veilRel.y) * uHeat) * veilLine
    * (0.05 + 0.42 * veilSheen) * (1.0 - mask);

  float outside = max(r - 1.0, 0.0);
  col += mix(BLUE, ORANGE, smoothstep(-0.7, 0.7, dir.x + dir.y) * uHeat)
    * exp(-outside * 6.0) * 0.12 * (1.0 - mask);

  col = develop(col);
  // alt kenar calisma yuzeyine karisir
  float fade = smoothstep(uSize.y, uSize.y * 0.76, p.y) * smoothstep(0.0, uSize.y * 0.1, p.y);
  fade *= smoothstep(uSize.x, uSize.x - 90.0, p.x) * smoothstep(0.0, 70.0, p.x);
  vec3 ground = vec3(0.0078, 0.0275, 0.0392);
  col = mix(ground, col, fade);
  col += (hash(gl_FragCoord.xy + fract(uTime * 5.0) * 61.0) - 0.5) * 0.024 * fade;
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
      const width = Math.max(1, Math.round(scene.width * ratio))
      const height = Math.max(1, Math.round(scene.height * ratio))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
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
      gl.uniform2f(uniform.size, scene.width, scene.height)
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
