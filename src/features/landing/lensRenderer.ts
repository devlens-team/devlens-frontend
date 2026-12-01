import { type CodeRect, drawCode, FOCUS_RECT, WIDE_RECT } from './codeTexture'
import { FRAGMENT_SHADER } from './lensShader'
import { VERTEX_SHADER } from './shaderCommon'

export interface LensFrame {
  /** Mercek merkezi ve yaricapi, CSS pikseli (sol-ust). */
  centerX: number
  centerY: number
  radius: number
  time: number
  intro: number
  assemble: number
  scan: number
  found: number
  emit: number
  /** 0..1 surekli dongu; -1 henuz baslamadi. */
  cycle: number
  /** Bulgu kartinin baglanti noktasi, CSS pikseli. */
  anchorX: number
  anchorY: number
  pointerX: number
  pointerY: number
  /** 1: kodsuz, sade kapanis sahnesi. */
  quiet: number
}

export interface LensRenderer {
  resize(width: number, height: number, ratio: number): void
  render(frame: LensFrame): void
  dispose(): void
}

const UNIFORMS = [
  'uResolution',
  'uCenter',
  'uRadius',
  'uTime',
  'uIntro',
  'uAssemble',
  'uScan',
  'uFound',
  'uEmit',
  'uCycle',
  'uAnchor',
  'uPointer',
  'uWide',
  'uFocus',
  'uWideRect',
  'uFocusRect',
  'uQuiet',
] as const

/** WebGL2 yoksa ya da shader derlenemezse null doner; sayfa duragan zemine duser. */
export function createLensRenderer(canvas: HTMLCanvasElement): LensRenderer | null {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return null

  const program = gl.createProgram()
  const shaders = [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const
  for (const [type, source] of shaders) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error('Mercek shader derlenemedi:', gl.getShaderInfoLog(shader))
      return null
    }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Mercek programi baglanamadi:', gl.getProgramInfoLog(program))
    return null
  }
  gl.useProgram(program)

  const location = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>

  const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')

  function upload(unit: number, rect: CodeRect, width: number) {
    const texture = gl!.createTexture()
    gl!.activeTexture(gl!.TEXTURE0 + unit)
    gl!.bindTexture(gl!.TEXTURE_2D, texture)
    const image = drawCode(rect, Math.min(width, maxSize))
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, image)
    gl!.generateMipmap(gl!.TEXTURE_2D)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
    if (anisotropy) gl!.texParameterf(gl!.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4)
    return texture
  }

  const textures = [upload(0, WIDE_RECT, 2048), upload(1, FOCUS_RECT, 2048)]
  gl.uniform1i(location.uWide, 0)
  gl.uniform1i(location.uFocus, 1)
  for (const [name, rect] of [
    ['uWideRect', WIDE_RECT],
    ['uFocusRect', FOCUS_RECT],
  ] as const) {
    gl.uniform4f(location[name], rect.x, rect.top, rect.width, rect.height)
  }

  let ratio = 1
  let height = 0

  return {
    resize(nextWidth, nextHeight, nextRatio) {
      ratio = nextRatio
      height = nextHeight
      canvas.width = Math.max(1, Math.round(nextWidth * ratio))
      canvas.height = Math.max(1, Math.round(nextHeight * ratio))
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(location.uResolution, canvas.width, canvas.height)
    },
    render(frame) {
      gl.uniform2f(location.uCenter, frame.centerX * ratio, (height - frame.centerY) * ratio)
      gl.uniform1f(location.uRadius, frame.radius * ratio)
      gl.uniform1f(location.uTime, frame.time)
      gl.uniform1f(location.uIntro, frame.intro)
      gl.uniform1f(location.uAssemble, frame.assemble)
      gl.uniform1f(location.uScan, frame.scan)
      gl.uniform1f(location.uFound, frame.found)
      gl.uniform1f(location.uEmit, frame.emit)
      gl.uniform1f(location.uCycle, frame.cycle)
      gl.uniform2f(
        location.uAnchor,
        (frame.anchorX - frame.centerX) / frame.radius,
        (frame.centerY - frame.anchorY) / frame.radius,
      )
      gl.uniform2f(location.uPointer, frame.pointerX, frame.pointerY)
      gl.uniform1f(location.uQuiet, frame.quiet)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      for (const texture of textures) gl.deleteTexture(texture)
      gl.deleteProgram(program)
    },
  }
}
