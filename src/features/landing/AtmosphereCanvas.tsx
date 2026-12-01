import { useEffect, useRef } from 'react'
import { LIGHT_GLSL, VERTEX_SHADER } from './shaderCommon'

/*
 * Acilisin altindaki bolumlerin ortak gokyuzu: mercekten cikan isik akislari burada devam eder.
 * Her bolum havasini data-sky="sicak soguk akis yukseklik" ile bildirir; ekranin ortasindaki
 * bolumun degerlerine yumusakca gecilir.
 */

const FRAGMENT = `#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2 uResolution;
uniform float uTime;
uniform vec4 uSky;   // sicak, soguk, akis yogunlugu, akis yuksekligi

${LIGHT_GLSL}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y * 3.4;
  vec2 warp = vec2(fbm(p * 0.4 + vec2(uTime * 0.028, 0.0)), fbm(p * 0.4 + vec2(5.2, -uTime * 0.022))) - 0.5;
  vec2 q = p + warp * 0.95;
  float wide = uResolution.x / uResolution.y;

  vec3 col = BLACK + NAVY * blob(q, vec2(0.0, 0.3), vec2(3.6, 2.2)) * 0.5;
  col += OCEAN * blob(q, vec2(-1.55 * wide, 1.15), vec2(2.1, 1.5)) * uSky.y * 0.75;
  col += BLUE * blob(q, vec2(-1.1 * wide, 0.75), vec2(0.9, 0.6)) * uSky.y * 0.13;
  col += COPPER * blob(q, vec2(1.6 * wide, -1.05), vec2(2.0, 1.45)) * uSky.x * 0.8;
  col += ORANGE * blob(p + warp * 1.8, vec2(1.15 * wide, -0.8), vec2(1.0, 0.55)) * uSky.x * 0.11;

  // akislar yatayda sahneye gore uzar, dikeyde bolume gore yer degistirir
  vec2 s = vec2(q.x * 1.15, q.y - uSky.w);
  float heat = smoothstep(-1.4, 1.8, q.x);
  float a = silk(s, vec2(1.35, -1.1), 0.7, 0.3, 0.14);
  float b = silk(s, vec2(-1.25, 1.0), 3.1, 0.22, 0.1);
  float c = silk(s, vec2(2.1, -1.9), 5.0, 0.55, 0.07);
  vec3 light = mix(BLUE, CORAL, heat) * a * 0.2
    + mix(ICE, PEACH, heat) * b * 0.1
    + mix(OCEAN, COPPER, heat) * c * 0.4;
  col += light * uSky.z;

  col = develop(col);
  vec2 uv = gl_FragCoord.xy / uResolution;
  col *= mix(0.7, 1.0, pow(clamp(16.0 * uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y), 0.0, 1.0), 0.18));
  col += (hash(gl_FragCoord.xy + fract(uTime * 5.0) * 77.0) - 0.5) * 0.022;
  outColor = vec4(col, 1.0);
}
`

/** Yumusak isik dusuk cozunurlukte de ayni gorunur. */
const SCALE = 0.55

function createSky(canvas: HTMLCanvasElement) {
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
      console.error('Atmosfer shader derlenemedi:', gl.getShaderInfoLog(shader))
      return null
    }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  const resolution = gl.getUniformLocation(program, 'uResolution')
  const time = gl.getUniformLocation(program, 'uTime')
  const sky = gl.getUniformLocation(program, 'uSky')

  return {
    render(seconds: number, values: number[]) {
      const width = Math.max(1, Math.round(canvas.clientWidth * SCALE))
      const height = Math.max(1, Math.round(canvas.clientHeight * SCALE))
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      gl.uniform2f(resolution, width, height)
      gl.uniform1f(time, seconds)
      gl.uniform4f(sky, values[0], values[1], values[2], values[3])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose: () => gl.deleteProgram(program),
  }
}

export default function AtmosphereCanvas({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const canvas = canvasRef.current
    const area = canvas?.closest('.lp-after')
    if (!canvas || !area) return
    let renderer: ReturnType<typeof createSky> = null
    let failed = false

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const values = [0.2, 0.7, 0.6, 0]
    let request = 0
    let visible = false
    let last = performance.now()
    let time = 20
    let lastKey = ''

    function draw(now: number) {
      request = requestAnimationFrame(draw)
      const delta = Math.min((now - last) / 1000, 0.1)
      last = now
      if (!visible || failed) return
      if (!renderer) {
        renderer = createSky(canvas!)
        if (!renderer) {
          failed = true
          canvas!.hidden = true
          return
        }
      }

      const middle = window.innerHeight / 2
      let wanted: number[] | null = null
      for (const section of area!.querySelectorAll<HTMLElement>('[data-sky]')) {
        const box = section.getBoundingClientRect()
        if (box.top <= middle && box.bottom > middle) {
          wanted = section.dataset.sky!.split(' ').map(Number)
        }
      }
      const still = pausedRef.current || reduced.matches
      if (!still) time += delta
      if (wanted) {
        const ease = still ? 1 : 1 - Math.exp(-delta * 2.4)
        for (let i = 0; i < values.length; i++) values[i] += (wanted[i] - values[i]) * ease
      }

      const key = `${time}|${values.map((value) => value.toFixed(3))}|${canvas!.clientWidth}`
      if (key === lastKey) return
      lastKey = key
      renderer.render(time, values)
    }

    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    view.observe(area)
    request = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(request)
      view.disconnect()
      renderer?.dispose()
    }
  }, [])

  return (
    <div className="lp-sky" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
