'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMode;   // 1 = light silver satin, 0 = dark amethyst satin
uniform vec3 uShadow;
uniform vec3 uMid;
uniform vec3 uLight;
uniform vec3 uTint;
uniform vec3 uPearl;
uniform vec4 uK;       // bump, specular power, specular amount, pearlescent sheen

// Anisotropic satin: long parallel folds whose crests catch light as thin glossy streaks.
float field(vec2 p, float t) {
  vec2 dir = normalize(vec2(0.94, 0.34));
  float u = dot(p, dir);
  float v = dot(p, vec2(-dir.y, dir.x));
  float warp = 1.5 * (1.1 * sin(v * 0.75 + t * 0.28) + 0.55 * sin(v * 1.6 - t * 0.19 + 1.3) + 0.25 * sin(v * 3.1 + t * 0.11));
  float f = 1.98;
  float h = 0.62 * sin(u * f + warp);
  h += 0.28 * sin(u * f * 1.9 + warp * 1.35 + 1.1);
  h += 0.10 * sin(u * f * 3.4 - warp * 0.8 + 2.3);
  return h;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y) * 2.3;
  float t = uTime;
  float e = 0.012;
  float h = field(p, t);
  float hx = field(p + vec2(e, 0.0), t);
  float hy = field(p + vec2(0.0, e), t);
  vec3 n = normalize(vec3((h - hx) / e * uK.x, (h - hy) / e * uK.x, 1.0));
  vec3 L = normalize(vec3(uMouse.x * 0.9 - 0.75, uMouse.y * 0.6 + 0.35, 0.85));
  vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  float diff = max(dot(n, L), 0.0);
  float nh = max(dot(n, H), 0.0);
  float spec = pow(nh, uK.y);
  float sheen = pow(nh, 4.0);
  vec3 col;

  if (uMode > 0.5) {
    float fres = pow(1.0 - max(n.z, 0.0), 1.6);
    col = mix(uShadow, uMid, smoothstep(-1.1, 1.1, h));
    col = mix(col, uLight, pow(diff, 1.6) * 0.75);
    col += uTint * sheen * uK.w;
    col += vec3(1.0) * spec * uK.z;
    col = mix(col, uShadow * 0.9, fres * 0.25);
    // Soft pearl vignette, and a lighter corner where the headline sits.
    float edge = smoothstep(0.35, 1.25, length((uv - vec2(0.55, 0.55)) * vec2(1.1, 1.3)));
    col = mix(col, uPearl, edge * 0.35);
    col = mix(col, uPearl, (1.0 - smoothstep(0.0, 0.55, uv.y)) * (1.0 - smoothstep(0.1, 0.75, uv.x)) * 0.55);
  } else {
    float fres = pow(1.0 - max(n.z, 0.0), 1.8);
    col = mix(uShadow, uMid, smoothstep(-1.2, 1.2, h));
    col = mix(col, uLight, pow(diff, 2.5) * 0.6);
    col += uTint * sheen * uK.w;
    col += vec3(0.93, 0.94, 0.98) * spec * uK.z;
    col += uLight * fres * 0.3;
    // smoothstep requires edge0 < edge1 — invert explicitly for falloffs.
    float vig = 1.0 - smoothstep(0.15, 1.3, length((uv - vec2(0.55, 0.6)) * vec2(1.05, 1.25)));
    col *= mix(0.3, 1.0, vig);
    col = mix(col, uShadow, (1.0 - smoothstep(0.0, 0.42, uv.y)) * 0.9);
  }

  // interleaved-gradient-noise dither (stable at any precision) to prevent banding
  col += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

const hex = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]

const PALETTES = {
  silver: { mode: 1, shadow: '#8e93a1', mid: '#c9ccd4', light: '#eceef2', tint: '#d4c4ff', pearl: '#f4f5f8', k: [0.6, 24, 0.6, 0.12] },
  amethyst: { mode: 0, shadow: '#080410', mid: '#301657', light: '#8052db', tint: '#ccb3fa', pearl: '#080410', k: [0.55, 26, 0.85, 0.12] },
} as const

/**
 * A real-time WebGL "liquid silk" surface — polished silver satin by default, or deep amethyst.
 * Renders at reduced resolution, pauses off-screen / in background tabs, and draws a single
 * still frame for visitors who prefer reduced motion.
 */
export function SilkShader({ className, tone = 'silver' }: { className?: string; tone?: keyof typeof PALETTES }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      return shader
    }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(program, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const u = (name: string) => gl.getUniformLocation(program, name)
    const uRes = u('uRes')
    const uTime = u('uTime')
    const uMouse = u('uMouse')
    const palette = PALETTES[tone]
    gl.uniform1f(u('uMode'), palette.mode)
    gl.uniform3f(u('uShadow'), ...hex(palette.shadow))
    gl.uniform3f(u('uMid'), ...hex(palette.mid))
    gl.uniform3f(u('uLight'), ...hex(palette.light))
    gl.uniform3f(u('uTint'), ...hex(palette.tint))
    gl.uniform3f(u('uPearl'), ...hex(palette.pearl))
    const [k0, k1, k2, k3] = palette.k
    gl.uniform4f(u('uK'), k0, k1, k2, k3)

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const scale = coarse ? 0.5 : 0.62

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr * scale))
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr * scale))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
      gl.uniform2f(uRes, w, h)
    }

    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }
    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / window.innerWidth
      mouse.ty = 1 - e.clientY / window.innerHeight
    }

    let raf = 0
    let running = false
    let visible = true
    const start = performance.now() - 14000

    const frame = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.04
      mouse.y += (mouse.ty - mouse.y) * 0.04
      gl.uniform1f(uTime, (now - start) / 1000)
      gl.uniform2f(uMouse, mouse.x, mouse.y)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      if (running) raf = requestAnimationFrame(frame)
    }

    const play = () => {
      if (running || reduce || !visible || document.hidden) return
      running = true
      raf = requestAnimationFrame(frame)
    }
    const pause = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    resize()
    frame(performance.now())
    canvas.dataset.ready = 'true'

    const ro = new ResizeObserver(() => {
      resize()
      if (!running) frame(performance.now())
    })
    ro.observe(canvas)

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) play()
      else pause()
    })
    io.observe(canvas)

    const onVisibility = () => (document.hidden ? pause() : play())
    // A lost context (GPU reset, too many contexts) simply stops the loop; the CSS gradient beneath remains.
    const onLost = (e: Event) => {
      e.preventDefault()
      pause()
      delete canvas.dataset.ready
    }
    canvas.addEventListener('webglcontextlost', onLost)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pointermove', onMove, { passive: true })
    play()

    return () => {
      pause()
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener('webglcontextlost', onLost)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onMove)
      // Free GPU objects but keep the context alive: React may re-run this effect on the same canvas.
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [tone])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn('block h-full w-full opacity-0 transition-opacity duration-[1.6s] data-[ready=true]:opacity-100', className)}
    />
  )
}
