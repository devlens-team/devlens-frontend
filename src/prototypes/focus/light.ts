/*
 * Odak isigi: soldan gelen mavi akislar kanit satirinda toplanir, sagda derecenin sicak rengine
 * doner. Landing page'in isik fonksiyonlari aynen kullanilir (yalnizca okunur). Surekli animasyon
 * yoktur; kare yalnizca boyut degisince ve odak yeni satira tasinirken cizilir.
 */

import { LIGHT_GLSL, VERTEX_SHADER } from '@/features/landing/shaderCommon'
import type { Severity } from '@/types/api'

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform vec2 uFocus;
uniform vec3 uWarm;
uniform float uTime;
uniform float uStrength;
out vec4 outColor;
${LIGHT_GLSL}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y);
  float unit = max(uResolution.y, 360.0) / 3.1;
  vec2 p = (px - uFocus) / unit;
  p.y = -p.y;

  float cold = smoothstep(0.7, -0.5, p.x);
  float warm = smoothstep(-0.35, 1.1, p.x);

  float a = silk(p, vec2(1.15, -0.55), 0.4, 0.22, 0.05);
  float b = silk(p, vec2(-0.95, 0.75), 2.1, 0.30, 0.04);
  float c = silk(p, vec2(0.35, 1.25), 4.2, 0.13, 0.06);
  float d = silk(p, vec2(-0.35, -1.2), 5.6, 0.09, 0.06);

  vec3 light = (mix(OCEAN, BLUE, 0.75) * a * 0.62 + BLUE * b * 0.34 + ICE * (c + d) * 0.16) * cold;
  light += (uWarm * a * 0.42 + mix(COPPER, uWarm, 0.3) * b * 0.55 + PEACH * c * 0.06) * warm;
  // odak: satirin girisinde sicak toplanma
  light += uWarm * blob(p, vec2(0.12, 0.0), vec2(0.62, 0.2)) * 0.5;
  light += mix(ICE, PEACH, 0.55) * blob(p, vec2(0.0), vec2(0.1, 0.045)) * 0.7;
  // alan isigi
  light += OCEAN * blob(p, vec2(-2.6, 1.0), vec2(2.0, 1.2)) * 0.42;
  light += COPPER * blob(p, vec2(5.2, -0.9), vec2(2.2, 1.1)) * 0.55;

  vec3 col = mix(BLACK, NAVY, 0.4) + light * uStrength;
  col = develop(col);
  vec2 uv = gl_FragCoord.xy / uResolution;
  col *= mix(0.62, 1.0, pow(clamp(16.0 * uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y), 0.0, 1.0), 0.22));
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.018;
  outColor = vec4(col, 1.0);
}
`

/** Derece renklerinin dogrusal karsiliklari. */
export const WARM: Record<Severity, [number, number, number]> = {
  critical: [0.82, 0.05, 0.17],
  high: [0.97, 0.17, 0.07],
  medium: [0.8, 0.4, 0.07],
  low: [0.15, 0.3, 0.45],
}

export interface Frame {
  /** CSS pikseli, sahnenin sol ust kosesine gore. */
  x: number
  y: number
  warm: [number, number, number]
  strength: number
}

export function createLight(canvas: HTMLCanvasElement) {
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
      console.error('Odak isigi derlenemedi:', gl.getShaderInfoLog(shader))
      return null
    }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const at = (name: string) => gl.getUniformLocation(program, name)
  const uniforms = {
    resolution: at('uResolution'),
    focus: at('uFocus'),
    warm: at('uWarm'),
    time: at('uTime'),
    strength: at('uStrength'),
  }

  return (frame: Frame) => {
    // yumusak isik dusuk cozunurlukte de ayni gorunur
    const scale = Math.min(window.devicePixelRatio, 2) * 0.55
    const width = Math.max(1, Math.round(canvas.clientWidth * scale))
    const height = Math.max(1, Math.round(canvas.clientHeight * scale))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    gl.uniform2f(uniforms.resolution, width, height)
    gl.uniform2f(uniforms.focus, frame.x * scale, frame.y * scale)
    gl.uniform3f(uniforms.warm, ...frame.warm)
    gl.uniform1f(uniforms.time, 14)
    gl.uniform1f(uniforms.strength, frame.strength)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
