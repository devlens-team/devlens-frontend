// Prototip gorselleri icin kucuk bir studyo render araci (WebGL2).
// Ince, yari saydam levhalar: derinlik soymayla dogru saydamlik, yumusak golge,
// mercek diyaframiyla alan derinligi ve obturatorle hareket izi. Hepsi ornek biriktirir.

const GRID_U = 360
const GRID_V = 110
const LAYERS = 8

const SHEET_GLSL = `
uniform vec3 uP0, uP1, uP2, uP3;
uniform vec4 uShape;   // genislik, burulma0, burulma1, kivrim
uniform vec4 uRipple;  // genlik, u frekansi, v frekansi, faz
uniform vec4 uTrail;   // yon (xyz), baslangic u
uniform float uShutter;

vec3 spine(float t) {
  float s = 1.0 - t;
  return s * s * s * uP0 + 3.0 * s * s * t * uP1 + 3.0 * s * t * t * uP2 + t * t * t * uP3;
}
vec3 tangent(float t) {
  float s = 1.0 - t;
  return normalize(3.0 * s * s * (uP1 - uP0) + 6.0 * s * t * (uP2 - uP1) + 3.0 * t * t * (uP3 - uP2));
}
vec3 surface(vec2 uv) {
  float u = uv.x, v = uv.y;
  vec3 T = tangent(u);
  vec3 B = normalize(cross(T, vec3(0.12, 0.18, 1.0)));
  vec3 N = normalize(cross(B, T));
  float angle = uShape.y + uShape.z * u + 0.35 * sin(u * 5.3 + uRipple.w);
  vec3 Br = B * cos(angle) + N * sin(angle);
  vec3 Nr = N * cos(angle) - B * sin(angle);
  float width = uShape.x * (0.08 + 0.92 * pow(max(sin(3.14159 * clamp(u, 0.0, 1.0)), 0.0), 0.75));
  float moved = uShutter * smoothstep(uTrail.w, 1.0, u);
  float wave = sin(v * uRipple.z + u * uRipple.y + uRipple.w + moved * 1.6);
  float wave2 = sin(v * uRipple.z * 2.3 - u * uRipple.y * 1.7 + uRipple.w * 2.0 + moved * 2.4);
  float lift = uRipple.x * (wave + 0.35 * wave2) * (0.35 + 0.65 * abs(v)) + uShape.w * v * v;
  vec3 p = spine(u) + Br * v * width + Nr * lift * width;
  return p + uTrail.xyz * moved * moved * (1.0 + 0.25 * v);
}
`

const SHEET_VS = `#version 300 es
precision highp float;
in vec2 aUv;
uniform mat4 uViewProj;
${SHEET_GLSL}
out vec3 vPos;
out vec3 vDu;
out vec3 vDv;
out vec2 vUv;
void main() {
  vec3 p = surface(aUv);
  float e = 0.002;
  vDu = surface(aUv + vec2(e, 0.0)) - surface(aUv - vec2(e, 0.0));
  vDv = surface(aUv + vec2(0.0, e)) - surface(aUv - vec2(0.0, e));
  vPos = p;
  vUv = aUv;
  gl_Position = uViewProj * vec4(p, 1.0);
}`

const SHEET_FS = `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vDu;
in vec3 vDv;
in vec2 vUv;
uniform vec3 uEye;
uniform vec3 uAlbedo;
uniform vec3 uTint;
uniform vec4 uMaterial;  // yogunluk, puruz, gecirgenlik, kenar parlakligi
uniform vec3 uLightDir[3];
uniform vec3 uLightColor[3];
uniform vec3 uBoxDir[4];
uniform vec4 uBoxColor[4];  // renk, yumusaklik
uniform vec2 uBoxSize[4];
uniform mat4 uShadowMat[2];
uniform highp sampler2D uShadow0;
uniform highp sampler2D uShadow1;
uniform sampler2D uPrevDepth;
uniform vec2 uResolution;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outTransmit;

float softbox(vec3 r, vec3 d, vec2 size, float soft) {
  vec3 side = normalize(cross(d, vec3(0.0, 1.0, 0.02)));
  vec3 up = cross(side, d);
  float facing = dot(r, d);
  if (facing <= 0.0) return 0.0;
  vec2 q = vec2(dot(r, side), dot(r, up)) / facing;
  vec2 k = smoothstep(size + soft, size - soft, abs(q));
  return k.x * k.y;
}
vec3 environment(vec3 r) {
  vec3 c = mix(vec3(0.012, 0.018, 0.028), vec3(0.07, 0.1, 0.14), smoothstep(-0.6, 0.9, r.y));
  for (int i = 0; i < 4; i++) c += uBoxColor[i].rgb * softbox(r, uBoxDir[i], uBoxSize[i], uBoxColor[i].a);
  return c;
}
float shadowAt(highp sampler2D map, mat4 mat) {
  vec4 clip = mat * vec4(vPos, 1.0);
  vec3 s = clip.xyz / clip.w * 0.5 + 0.5;
  if (s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;
  float occluder = texture(map, s.xy).r;
  return s.z - 0.006 > occluder ? 0.0 : 1.0;
}
void main() {
  float prev = texelFetch(uPrevDepth, ivec2(gl_FragCoord.xy), 0).r;
  if (gl_FragCoord.z <= prev + 0.000004) discard;

  vec3 N = normalize(cross(vDu, vDv));
  vec3 V = normalize(uEye - vPos);
  if (dot(N, V) < 0.0) N = -N;
  float nv = clamp(dot(N, V), 0.0, 1.0);

  float rough = uMaterial.y;
  vec3 diffuse = vec3(0.0);
  vec3 specular = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec3 L = uLightDir[i];
    float shade = 1.0;
    if (i == 0) shade = mix(0.28, 1.0, shadowAt(uShadow0, uShadowMat[0]));
    if (i == 1) shade = mix(0.34, 1.0, shadowAt(uShadow1, uShadowMat[1]));
    float nl = dot(N, L);
    float front = max(nl * 0.85 + 0.15, 0.0);
    float back = max(-nl * 0.8 + 0.2, 0.0);
    float through = pow(max(dot(-V, L), 0.0), 5.0);
    diffuse += uLightColor[i] * shade * (uAlbedo * front * (1.0 - uMaterial.z)
      + uTint * (back * 0.85 + through * 0.9) * uMaterial.z);
    vec3 H = normalize(L + V);
    float nh = max(dot(N, H), 0.0);
    float a = rough * rough;
    float d = a * a / max(3.14159 * pow(nh * nh * (a * a - 1.0) + 1.0, 2.0), 0.00001);
    float f = 0.04 + 0.96 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
    specular += uLightColor[i] * shade * min(d * f * 0.25, 4.0) * step(0.0, nl);
  }
  float fresnel = 0.04 + 0.96 * pow(1.0 - nv, 4.0);
  specular += environment(reflect(-V, N)) * fresnel;

  // Ince levha kenari isigi yakalar.
  float edge = smoothstep(0.935, 0.995, abs(vUv.y));
  specular += environment(reflect(-V, normalize(N + vDv * 40.0 * sign(vUv.y)))) * edge * uMaterial.w;

  float ends = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
  float thickness = uMaterial.x / (0.22 + 0.78 * nv);
  float alpha = clamp(thickness + edge * 0.25, 0.0, 0.97) * ends;
  vec3 transmit = (1.0 - alpha) * mix(vec3(1.0), uTint, alpha > 0.0 ? min(uMaterial.x * 1.5, 0.9) : 0.0);
  transmit = mix(vec3(1.0), transmit, ends);
  outColor = vec4(diffuse * alpha + specular * ends, 1.0);
  outTransmit = vec4(transmit, 1.0);
}`

const SHADOW_FS = `#version 300 es
precision highp float;
out vec4 o;
void main() { o = vec4(0.0); }`

const FULL_VS = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const COMPOSE_FS = `#version 300 es
precision highp float;
uniform sampler2D uColor, uTransmit, uLayerColor, uLayerTransmit;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outTransmit;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 c = texelFetch(uColor, p, 0).rgb;
  vec3 t = texelFetch(uTransmit, p, 0).rgb;
  vec4 lc = texelFetch(uLayerColor, p, 0);
  vec3 lt = lc.a > 0.5 ? texelFetch(uLayerTransmit, p, 0).rgb : vec3(1.0);
  outColor = vec4(c + t * lc.rgb, 1.0);
  outTransmit = vec4(t * lt, 1.0);
}`

const ACCUM_FS = `#version 300 es
precision highp float;
uniform sampler2D uColor, uTransmit, uPrev;
uniform vec2 uResolution;
uniform float uWeight;
uniform vec3 uBase;
uniform vec4 uBlob[7];      // x, y, yaricap x, yaricap y
uniform vec3 uBlobColor[7];
out vec4 o;
vec3 backdrop(vec2 uv) {
  vec3 c = uBase;
  for (int i = 0; i < 7; i++) {
    vec2 d = (uv - uBlob[i].xy) / max(uBlob[i].zw, vec2(0.001));
    c = mix(c, uBlobColor[i], exp(-dot(d, d)));
  }
  return c;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 c = texelFetch(uColor, p, 0).rgb + texelFetch(uTransmit, p, 0).rgb * backdrop(uv);
  vec3 prev = texelFetch(uPrev, p, 0).rgb;
  o = vec4(mix(prev, c, uWeight), 1.0);
}`

const FINAL_FS = `#version 300 es
precision highp float;
uniform sampler2D uImage;
uniform vec2 uResolution;
uniform vec4 uGrade;  // pozlama, kontrast, vinyet, gren
out vec4 o;
float hash(vec2 p) {
  uvec2 q = uvec2(p) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  return float(n) / 4294967295.0;
}
vec3 shoulder(vec3 x) {
  // 0.72'ye kadar dogrusal; ustu yumusakca bastirilir, marka renkleri solmaz.
  vec3 over = max(x - 0.72, 0.0);
  return min(x, 0.72) + 0.28 * (1.0 - exp(-over / 0.28));
}
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec3 sum = texture(uImage, uv).rgb * 4.0;
  vec2 px = 1.0 / uResolution;
  vec3 c = sum * 0.25;
  c = shoulder(c * uGrade.x);
  c = pow(max(c, 0.0), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), uGrade.y);
  float v = length((uv - 0.5) * vec2(1.0, 0.9));
  c *= 1.0 - uGrade.z * smoothstep(0.35, 0.85, v);
  float g = hash(gl_FragCoord.xy) + hash(gl_FragCoord.yx + 71.0) - 1.0;
  c += g * uGrade.w;
  o = vec4(c, 1.0);
}`

// --- matematik ---------------------------------------------------------------

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const norm = (a) => scale(a, 1 / Math.hypot(...a))

function multiply(a, b) {
  const out = new Float32Array(16)
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return out
}
function lookAt(eye, target, up = [0, 1, 0]) {
  const z = norm(sub(eye, target))
  const x = norm(cross(up, z))
  const y = cross(z, x)
  return new Float32Array([
    x[0],
    y[0],
    z[0],
    0,
    x[1],
    y[1],
    z[1],
    0,
    x[2],
    y[2],
    z[2],
    0,
    -dot(x, eye),
    -dot(y, eye),
    -dot(z, eye),
    1,
  ])
}
function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2)
  return new Float32Array([
    f / aspect,
    0,
    0,
    0,
    0,
    f,
    0,
    0,
    0,
    0,
    (far + near) / (near - far),
    -1,
    0,
    0,
    (2 * far * near) / (near - far),
    0,
  ])
}
function ortho(half, near, far) {
  return new Float32Array([
    1 / half,
    0,
    0,
    0,
    0,
    1 / half,
    0,
    0,
    0,
    0,
    -2 / (far - near),
    0,
    0,
    0,
    -(far + near) / (far - near),
    1,
  ])
}
function halton(index, base) {
  let f = 1
  let r = 0
  let i = index
  while (i > 0) {
    f /= base
    r += f * (i % base)
    i = Math.floor(i / base)
  }
  return r
}
const linear = (hex, gain = 1) =>
  [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2) * gain)

// --- render ------------------------------------------------------------------

export function render(canvas, scene, { width, height, samples, onProgress }) {
  canvas.width = width
  canvas.height = height
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false })
  if (!gl) throw new Error('WebGL2 yok')
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('float hedef yok')
  gl.getExtension('OES_texture_float_linear')

  const compile = (type, source) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const program = (vs, fs) => {
    const p = gl.createProgram()
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs))
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs))
    gl.bindAttribLocation(p, 0, 'aUv')
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const cache = new Map()
    return {
      p,
      u: (name) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name))
        return cache.get(name)
      },
    }
  }
  const sheetProgram = program(SHEET_VS, SHEET_FS)
  const shadowProgram = program(SHEET_VS, SHADOW_FS)
  const compose = program(FULL_VS, COMPOSE_FS)
  const accumulate = program(FULL_VS, ACCUM_FS)
  const final = program(FULL_VS, FINAL_FS)

  const uvs = new Float32Array((GRID_U + 1) * (GRID_V + 1) * 2)
  let o = 0
  for (let j = 0; j <= GRID_V; j++)
    for (let i = 0; i <= GRID_U; i++) {
      uvs[o++] = i / GRID_U
      uvs[o++] = (j / GRID_V) * 2 - 1
    }
  const indices = new Uint32Array(GRID_U * GRID_V * 6)
  o = 0
  for (let j = 0; j < GRID_V; j++)
    for (let i = 0; i < GRID_U; i++) {
      const a = j * (GRID_U + 1) + i
      const b = a + GRID_U + 1
      indices.set([a, a + 1, b, a + 1, b + 1, b], o)
      o += 6
    }
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  const empty = gl.createVertexArray()

  const texture = (internal, w, h, filter = gl.NEAREST) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h)
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, filter],
      [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const framebuffer = (colors, depth) => {
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    colors.forEach((t, i) =>
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0),
    )
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0)
    gl.drawBuffers(colors.length ? colors.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE])
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error('framebuffer')
    return f
  }

  const SHADOW = 1536
  const shadows = [0, 1].map(() => {
    const depth = texture(gl.DEPTH_COMPONENT32F, SHADOW, SHADOW)
    return { depth, fbo: framebuffer([], depth) }
  })
  const layerColor = texture(gl.RGBA16F, width, height)
  const layerTransmit = texture(gl.RGBA16F, width, height)
  const depths = [0, 1].map(() => texture(gl.DEPTH_COMPONENT32F, width, height))
  const layerFbo = depths.map((d) => framebuffer([layerColor, layerTransmit], d))
  const zeroDepth = texture(gl.DEPTH_COMPONENT32F, width, height)
  framebuffer([], zeroDepth)
  gl.clearDepth(0)
  gl.clear(gl.DEPTH_BUFFER_BIT)
  gl.clearDepth(1)
  const stack = [0, 1].map(() => {
    const color = texture(gl.RGBA16F, width, height)
    const transmit = texture(gl.RGBA16F, width, height)
    return { color, transmit, fbo: framebuffer([color, transmit]) }
  })
  const history = [0, 1].map(() => {
    const color = texture(gl.RGBA32F, width, height, gl.LINEAR)
    return { color, fbo: framebuffer([color]) }
  })

  const bind = (unit, tex, location) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform1i(location, unit)
  }
  const full = () => {
    gl.bindVertexArray(empty)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const camera = scene.camera
  const forward = norm(sub(camera.target, camera.eye))
  const right = norm(cross(forward, [0, 1, 0]))
  const up = cross(right, forward)

  const setSheet = (prog, sheet, shutter) => {
    gl.uniform3fv(prog.u('uP0'), sheet.p[0])
    gl.uniform3fv(prog.u('uP1'), sheet.p[1])
    gl.uniform3fv(prog.u('uP2'), sheet.p[2])
    gl.uniform3fv(prog.u('uP3'), sheet.p[3])
    gl.uniform4f(prog.u('uShape'), sheet.width, sheet.twist[0], sheet.twist[1], sheet.curl ?? 0)
    gl.uniform4fv(prog.u('uRipple'), sheet.ripple)
    gl.uniform4fv(prog.u('uTrail'), sheet.trail ?? [0, 0, 0, 0.5])
    gl.uniform1f(prog.u('uShutter'), shutter)
  }

  const frame = (n) => {
    const shutter = halton(n + 1, 7)
    const radius = Math.sqrt(halton(n + 1, 2)) * camera.aperture
    const angle = halton(n + 1, 3) * Math.PI * 2
    const lens = [radius * Math.cos(angle), radius * Math.sin(angle)]
    const eye = add(camera.eye, add(scale(right, lens[0]), scale(up, lens[1])))
    const view = lookAt(eye, add(eye, forward))
    const proj = perspective(camera.fov, width / height, 0.5, 60)
    proj[8] = -(lens[0] * proj[0]) / camera.focus + ((halton(n + 1, 5) - 0.5) * 2) / width
    proj[9] = -(lens[1] * proj[5]) / camera.focus + ((halton(n + 1, 11) - 0.5) * 2) / height
    const viewProj = multiply(proj, view)

    // golge haritalari: isik yonu her ornekte hafifce oynar -> yumusak golge
    const lights = scene.lights.map((light, i) => {
      const spread = light.spread ?? 0.2
      const jitter = [
        halton(n + 1, 13 + i * 4) - 0.5,
        halton(n + 1, 17 + i * 4) - 0.5,
        halton(n + 1, 19 + i * 4) - 0.5,
      ]
      return norm(add(norm(light.dir), scale(jitter, spread)))
    })
    const shadowMats = [0, 1].map((i) =>
      multiply(
        ortho(7, 1, 30),
        lookAt(
          scale(lights[i], 12),
          [0, 0, 0],
          Math.abs(lights[i][1]) > 0.95 ? [0, 0, 1] : [0, 1, 0],
        ),
      ),
    )

    gl.bindVertexArray(vao)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LESS)
    gl.useProgram(shadowProgram.p)
    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadows[i].fbo)
      gl.viewport(0, 0, SHADOW, SHADOW)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix4fv(shadowProgram.u('uViewProj'), false, shadowMats[i])
      for (const sheet of scene.sheets) {
        if (sheet.noShadow) continue
        setSheet(shadowProgram, sheet, shutter)
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0)
      }
    }

    gl.viewport(0, 0, width, height)
    let read = 0
    gl.bindFramebuffer(gl.FRAMEBUFFER, stack[read].fbo)
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0])
    gl.clearBufferfv(gl.COLOR, 1, [1, 1, 1, 1])
    for (let layer = 0; layer < LAYERS; layer++) {
      const target = layer % 2
      gl.bindVertexArray(vao)
      gl.enable(gl.DEPTH_TEST)
      gl.useProgram(sheetProgram.p)
      gl.bindFramebuffer(gl.FRAMEBUFFER, layerFbo[target])
      gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0])
      gl.clearBufferfv(gl.COLOR, 1, [1, 1, 1, 0])
      gl.clearBufferfv(gl.DEPTH, 0, [1])
      bind(0, layer === 0 ? zeroDepth : depths[1 - target], sheetProgram.u('uPrevDepth'))
      bind(1, shadows[0].depth, sheetProgram.u('uShadow0'))
      bind(2, shadows[1].depth, sheetProgram.u('uShadow1'))
      gl.uniformMatrix4fv(sheetProgram.u('uViewProj'), false, viewProj)
      gl.uniformMatrix4fv(sheetProgram.u('uShadowMat[0]'), false, shadowMats[0])
      gl.uniformMatrix4fv(sheetProgram.u('uShadowMat[1]'), false, shadowMats[1])
      gl.uniform3fv(sheetProgram.u('uEye'), eye)
      gl.uniform3fv(sheetProgram.u('uLightDir[0]'), lights.flat())
      gl.uniform3fv(
        sheetProgram.u('uLightColor[0]'),
        scene.lights.flatMap((l) => linear(l.color, l.power)),
      )
      gl.uniform3fv(
        sheetProgram.u('uBoxDir[0]'),
        scene.boxes.flatMap((b) => norm(b.dir)),
      )
      gl.uniform4fv(
        sheetProgram.u('uBoxColor[0]'),
        scene.boxes.flatMap((b) => [...linear(b.color, b.power), b.soft]),
      )
      gl.uniform2fv(
        sheetProgram.u('uBoxSize[0]'),
        scene.boxes.flatMap((b) => b.size),
      )
      for (const sheet of scene.sheets) {
        setSheet(sheetProgram, sheet, shutter)
        gl.uniform3fv(sheetProgram.u('uAlbedo'), linear(sheet.color))
        gl.uniform3fv(sheetProgram.u('uTint'), linear(sheet.tint ?? sheet.color))
        gl.uniform4f(
          sheetProgram.u('uMaterial'),
          sheet.density,
          sheet.rough,
          sheet.translucency ?? 0.55,
          sheet.edge ?? 0.6,
        )
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0)
      }

      gl.disable(gl.DEPTH_TEST)
      gl.useProgram(compose.p)
      gl.bindFramebuffer(gl.FRAMEBUFFER, stack[1 - read].fbo)
      bind(0, stack[read].color, compose.u('uColor'))
      bind(1, stack[read].transmit, compose.u('uTransmit'))
      bind(2, layerColor, compose.u('uLayerColor'))
      bind(3, layerTransmit, compose.u('uLayerTransmit'))
      full()
      read = 1 - read
    }

    gl.useProgram(accumulate.p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, history[(n + 1) % 2].fbo)
    bind(0, stack[read].color, accumulate.u('uColor'))
    bind(1, stack[read].transmit, accumulate.u('uTransmit'))
    bind(2, history[n % 2].color, accumulate.u('uPrev'))
    gl.uniform2f(accumulate.u('uResolution'), width, height)
    gl.uniform1f(accumulate.u('uWeight'), 1 / (n + 1))
    gl.uniform3fv(accumulate.u('uBase'), linear(scene.backdrop.base))
    const blobs = Array.from(
      { length: 7 },
      (_, i) => scene.backdrop.blobs[i] ?? { at: [9, 9], size: [0.01, 0.01], color: '#000000' },
    )
    gl.uniform4fv(
      accumulate.u('uBlob[0]'),
      blobs.flatMap((b) => [b.at[0], 1 - b.at[1], b.size[0], b.size[1]]),
    )
    gl.uniform3fv(
      accumulate.u('uBlobColor[0]'),
      blobs.flatMap((b) => linear(b.color)),
    )
    full()
  }

  const present = (n) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    gl.useProgram(final.p)
    bind(0, history[n % 2].color, final.u('uImage'))
    gl.uniform2f(final.u('uResolution'), width, height)
    gl.uniform4f(
      final.u('uGrade'),
      scene.grade.exposure,
      scene.grade.contrast,
      scene.grade.vignette,
      scene.grade.grain,
    )
    full()
  }

  const probe = new Float32Array(4)
  return new Promise((resolve, reject) => {
    let n = 0
    const step = () => {
      try {
        const until = performance.now() + 120
        do {
          frame(n)
          n += 1
          // Tek piksel okumak ekran kartinin kuyrugunu bosaltir; uzun render'da baglam kaybolmaz.
          gl.bindFramebuffer(gl.FRAMEBUFFER, history[n % 2].fbo)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, probe)
        } while (n < samples && performance.now() < until)
        present(n)
        onProgress?.(n)
        if (n < samples) setTimeout(step, 0)
        else resolve(gl.getError())
      } catch (error) {
        reject(error)
      }
    }
    step()
  })
}
