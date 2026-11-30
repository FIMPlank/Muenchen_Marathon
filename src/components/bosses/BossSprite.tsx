/**
 * Boss sprites (64×64, drawn in code — see ./art/*). Moods:
 *  idle     breathing, grumbling mouth, eye twitch + blink
 *  angry    red flush, ear steam, shake (parent holds the mood ~900 ms)
 *  defeated one-shot pixel explosion into chunks → rubble pile + dizzy stars
 */
import { useEffect, useMemo, useState } from 'react'
import type { BossSpriteProps } from '../../lib/bosses'
import {
  Grid,
  PixelLayer,
  PixelSvg,
  useBlink,
  usePrefersReducedMotion,
  type Frame,
  type Palette,
} from '../sprites/pixel'
import { getArt } from './art'
import { N, hash, type BossArt } from './art/kit'
import './bosses.css'

const FX: Palette = { w: '#ffffff', y: '#ffd25a', Y: '#ff9a1f', s: '#e9e9f6', S: '#aeb0cf', r: '#ff4a2e', k: '#fff2b8' }

const STEAM: Frame = ['..ss..', '.ssss.', 'ssssSs', 'sssSSs', '.sSSs.', '..SS..']
const STAR: Frame = ['..y..', '..y..', 'yykyy', '..y..', '..y..']
const BURST: Frame = (() => {
  const g = new Grid(32, 32)
  g.ellipse(16, 16, 11, 11, 'k')
  g.ellipse(16, 16, 7, 7, 'w')
  for (let a = 0; a < 12; a++) {
    const t = (a / 12) * Math.PI * 2
    const len = a % 2 ? 13 : 16
    g.line(16, 16, Math.round(16 + Math.cos(t) * len), Math.round(16 + Math.sin(t) * len), a % 3 ? 'y' : 'k')
  }
  return g.rows()
})()

function mix(hex: string, to: string, t: number) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const b = [1, 3, 5].map((i) => parseInt(to.slice(i, i + 2), 16))
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

interface Chunk {
  frame: Frame
  x: number
  y: number
  dx: number
  dy: number
  r: number
  d: number
}
const chunkCache = new Map<BossArt, Chunk[]>()
function chunksOf(art: BossArt): Chunk[] {
  const hit = chunkCache.get(art)
  if (hit) return hit
  const flat = new Grid(N, N)
  for (const l of art.back) flat.stamp(l.frame, l.x ?? 0, l.y ?? 0)
  flat.stamp(art.eyes.open)
  flat.stamp(art.mouth.a)
  for (const l of art.front) flat.stamp(l.frame, l.x ?? 0, l.y ?? 0)
  const B = 6
  const out: Chunk[] = []
  for (let by = 0; by < N; by += B)
    for (let bx = 0; bx < N; bx += B) {
      const cell = new Grid(B, B)
      let n = 0
      for (let y = 0; y < B; y++)
        for (let x = 0; x < B; x++) {
          const ch = flat.get(bx + x, by + y)
          if (ch !== '.') (cell.set(x, y, ch), n++)
        }
      if (n < 3) continue
      const rx = hash(bx, by, 1) / 1000
      const ry = hash(bx, by, 2) / 1000
      const cx = bx + B / 2 - 32
      const cy = by + B / 2 - 34
      out.push({
        frame: cell.rows(),
        x: bx,
        y: by,
        dx: Math.round(cx * 0.6 + (rx - 0.5) * 8),
        dy: Math.round(cy * 0.45 - 9 - ry * 7),
        r: Math.round((rx - 0.5) * 220),
        d: Math.round(Math.hypot(cx, cy) * 1.2),
      })
    }
  chunkCache.set(art, out)
  return out
}

type Phase = 'live' | 'boom' | 'rubble'

export function BossSprite({ id, mood, size = 96, className }: BossSpriteProps) {
  const art = useMemo(() => getArt(id), [id])
  const reduced = usePrefersReducedMotion()
  const [prev, setPrev] = useState(mood)
  const [phase, setPhase] = useState<Phase>(mood === 'defeated' ? 'rubble' : 'live')
  if (prev !== mood) {
    setPrev(mood)
    setPhase(mood === 'defeated' ? (reduced ? 'rubble' : 'boom') : 'live')
  }
  useEffect(() => {
    if (phase !== 'boom') return
    const t = setTimeout(() => setPhase('rubble'), 1900)
    return () => clearTimeout(t)
  }, [phase])

  const idle = mood === 'idle' && phase === 'live'
  const angry = mood === 'angry'
  const blink = useBlink(idle && !reduced, 140)
  const [talk, setTalk] = useState(false)
  const [twitch, setTwitch] = useState(false)
  useEffect(() => {
    if (!idle || reduced) {
      setTalk(false)
      return
    }
    let t: ReturnType<typeof setTimeout>
    const loop = () => {
      // grumble: 2–4 mouth flaps, then a pause
      let flaps = 2 + Math.floor(Math.random() * 3)
      const flap = () => {
        setTalk((v) => !v)
        if (--flaps > 0) t = setTimeout(flap, 170)
        else {
          t = setTimeout(() => {
            setTalk(false)
            t = setTimeout(loop, 1400 + Math.random() * 2400)
          }, 170)
        }
      }
      flap()
    }
    t = setTimeout(loop, 900 + Math.random() * 1200)
    return () => clearTimeout(t)
  }, [idle, reduced])
  useEffect(() => {
    if (!idle || reduced) return
    let t: ReturnType<typeof setTimeout>
    const loop = () => {
      t = setTimeout(() => {
        setTwitch(true)
        t = setTimeout(() => {
          setTwitch(false)
          loop()
        }, 220)
      }, 2200 + Math.random() * 3500)
    }
    loop()
    return () => clearTimeout(t)
  }, [idle, reduced])

  const palette = useMemo<Palette>(() => {
    if (!angry) return art.palette
    const p = { ...art.palette }
    for (const k of art.flush) if (p[k]) p[k] = mix(p[k], '#ff2a1a', 0.5)
    return p
  }, [art, angry])

  const eyes = angry ? art.eyes.angry : blink ? art.eyes.blink : art.eyes.open
  const mouth = angry ? art.mouth.angry : talk ? art.mouth.b : art.mouth.a
  const faceCls = art.faceCls ?? 'bb-breath'
  const chunks = phase === 'boom' ? chunksOf(art) : null
  const cls = ['bb-svg', `bb-${mood}`, `bb-ph-${phase}`, reduced ? '' : 'bb-anim', className].filter(Boolean).join(' ')

  return (
    <PixelSvg w={N} h={N} size={size} className={cls} title={id}>
      <g className="bb-root">
        {phase === 'live' && (
          <>
            {art.back.map((l, i) => (
              <PixelLayer key={'b' + i} frame={l.frame} palette={palette} x={l.x} y={l.y} className={l.cls ?? 'bb-breath'} />
            ))}
            <g className={faceCls}>
              <PixelLayer frame={eyes} palette={palette} className={twitch ? 'bb-twitch' : undefined} />
              <PixelLayer frame={mouth} palette={palette} />
            </g>
            {art.front.map((l, i) => (
              <PixelLayer key={'f' + i} frame={l.frame} palette={palette} x={l.x} y={l.y} className={l.cls ?? 'bb-breath'} />
            ))}
            {angry &&
              art.steam.map(([x, y], i) => (
                <g key={'s' + i} className="bb-steam" style={{ animationDelay: `${i * 0.27}s` }}>
                  <PixelLayer frame={STEAM} palette={FX} x={x - 3} y={y - 4} />
                </g>
              ))}
          </>
        )}
        {chunks && (
          <>
            {chunks.map((c, i) => (
              <g
                key={i}
                className="bb-chunk"
                style={{ ['--dx' as string]: c.dx, ['--dy' as string]: c.dy, ['--r' as string]: `${c.r}deg`, animationDelay: `${c.d * 2}ms` }}
              >
                <PixelLayer frame={c.frame} palette={art.palette} x={c.x} y={c.y} />
              </g>
            ))}
            <g className="bb-burst">
              <PixelLayer frame={BURST} palette={FX} x={16} y={18} />
            </g>
          </>
        )}
        {phase !== 'live' && (
          <>
            <g className="bb-rubble">
              <PixelLayer frame={art.rubble} palette={art.palette} />
            </g>
            {[0, 1, 2].map((i) => (
              <g key={i} className="bb-star" style={{ animationDelay: `${i * -0.7}s` }}>
                <PixelLayer frame={STAR} palette={FX} x={29} y={36} />
              </g>
            ))}
          </>
        )}
      </g>
    </PixelSvg>
  )
}

export default BossSprite
