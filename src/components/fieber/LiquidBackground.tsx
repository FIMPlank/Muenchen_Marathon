import { useEffect, useRef } from 'react'

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `precision mediump float;
uniform vec2 r;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float bub(vec2 p,float sc,float sp,float sd){
  vec2 g=vec2(p.x*sc,p.y*sc-t*sp);vec2 id=floor(g);vec2 f=fract(g)-.5;
  float k=h(id+sd);vec2 c=vec2(h(id+sd+3.)-.5,h(id+sd+7.)-.5)*.5;
  float rad=.09+.12*k;float d=length(f-c);
  return step(.5,k)*(smoothstep(.04,0.,abs(d-rad))*.8+smoothstep(rad,0.,d)*.12);
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);
  float s=t*.1;
  vec2 q=vec2(fbm(p*1.6+s),fbm(p*1.6-s+5.2));
  vec2 w=vec2(fbm(p*2.+q*2.+vec2(1.7,9.2)+s*1.3),fbm(p*2.+q*2.+vec2(8.3,2.8)-s));
  float f=fbm(p*1.4+w*2.);
  vec3 col=mix(vec3(.03,.012,.06),vec3(.34,.04,.22),smoothstep(.25,.6,f));
  col=mix(col,vec3(.8,.38,.02),smoothstep(.5,.78,f)*.8);
  col=mix(col,vec3(1.,.78,.12),smoothstep(.72,.95,f+w.x*.15)*.8);
  float b=bub(p,5.,.5,0.)+bub(p+.3,8.,.8,11.)*.7+bub(p-.2,3.,.3,23.)*.5;
  col+=vec3(1.,.93,.7)*b*.28;
  col*=.62;
  col=floor(col*7.+h(floor(gl_FragCoord.xy))*.5)/7.;
  gl_FragColor=vec4(col,1.);
}`

/** Swirling liquid-lager shader behind everything. Low-res (pixelated upscale), ≤30fps, pauses when hidden, static on reduced motion. */
export function LiquidBackground() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    // DPR capped at 1.5, then rendered at ¼ resolution so every shader pixel is a chunky game pixel
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) / 4
    let raf = 0
    let last = 0
    let draw: (t: number) => void = () => {}
    let dead = false

    const gl = (cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }) as WebGLRenderingContext | null) ?? null
    const fit = () => {
      cv.width = Math.max(2, Math.round(window.innerWidth * scale))
      cv.height = Math.max(2, Math.round(window.innerHeight * scale))
    }
    if (gl) {
      const sh = (type: number, src: string) => {
        const s = gl.createShader(type)!
        gl.shaderSource(s, src)
        gl.compileShader(s)
        return s
      }
      const prog = gl.createProgram()!
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.useProgram(prog)
        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        const loc = gl.getAttribLocation(prog, 'p')
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
        const ur = gl.getUniformLocation(prog, 'r')
        const ut = gl.getUniformLocation(prog, 't')
        draw = (t) => {
          gl.viewport(0, 0, cv.width, cv.height)
          gl.uniform2f(ur, cv.width, cv.height)
          gl.uniform1f(ut, t)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
      } else draw = canvas2d(cv)
    } else draw = canvas2d(cv)

    const t0 = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (now - last < 33) return // ~30fps
      last = now
      draw((now - t0) / 1000 + 12)
    }
    const start = () => {
      if (reduced || dead || raf) return
      raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }
    const onVis = () => (document.hidden ? stop() : start())
    const onResize = () => {
      fit()
      draw((performance.now() - t0) / 1000 + 12)
    }
    const onLost = (e: Event) => {
      e.preventDefault()
      stop()
      dead = true
    }
    fit()
    draw(12)
    start()
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('resize', onResize)
    cv.addEventListener('webglcontextlost', onLost)
    return () => {
      dead = true
      stop()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('resize', onResize)
      cv.removeEventListener('webglcontextlost', onLost)
    }
  }, [])
  return <canvas ref={ref} className="fx-liquid" aria-hidden />
}

/** fallback when WebGL is missing: slow-drifting gold/magenta radial gradients */
function canvas2d(cv: HTMLCanvasElement): (t: number) => void {
  const c = cv.getContext('2d')
  return (t) => {
    if (!c) return
    const { width: w, height: h } = cv
    c.fillStyle = '#0b0610'
    c.fillRect(0, 0, w, h)
    const blob = (x: number, y: number, r: number, col: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, col)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    }
    blob(w * (0.3 + 0.2 * Math.sin(t * 0.2)), h * (0.35 + 0.2 * Math.cos(t * 0.17)), w * 0.7, 'rgba(255,170,20,0.35)')
    blob(w * (0.75 + 0.15 * Math.cos(t * 0.15)), h * (0.7 + 0.15 * Math.sin(t * 0.21)), w * 0.6, 'rgba(200,20,110,0.3)')
  }
}
