/** tiny event bus for the Bierzelt rave: prost (Maß / check-in) · joker (Weißbier) · mahlzeit (Brotzeit), plus brass-band vibration rhythms */
export type BzEventType = 'prost' | 'joker' | 'mahlzeit'
const bus = typeof EventTarget !== 'undefined' ? new EventTarget() : null

export function emitBz(type: BzEventType): void {
  bus?.dispatchEvent(new Event(type))
}
export function onBz(type: BzEventType | 'any', cb: (type: BzEventType) => void): () => void {
  const types: BzEventType[] = type === 'any' ? ['prost', 'joker', 'mahlzeit'] : [type]
  const fns = types.map((ty) => {
    const fn = () => cb(ty)
    bus?.addEventListener(ty, fn)
    return [ty, fn] as const
  })
  return () => fns.forEach(([ty, fn]) => bus?.removeEventListener(ty, fn))
}

/** oompah patterns [vibrate, pause, ...] in ms */
export const BRASS = {
  intro: [200, 70, 90, 70, 90, 70, 200, 110, 90, 60, 90, 60, 90, 60, 90, 60, 420],
  prost: [180, 60, 80, 50, 80, 50, 180, 60, 80, 50, 80, 50, 260],
  joker: [90, 40, 90, 40, 90, 40, 320],
  mahlzeit: [200, 60, 200, 60, 320],
} as const

export function brass(pattern: keyof typeof BRASS): void {
  try {
    navigator.vibrate?.([...BRASS[pattern]])
  } catch {
    /* ignore */
  }
}

/** '|'-separated copy string → list; falls back when the key has not landed yet (t() returns the key itself) */
export function splitList(raw: string, key: string, fallback: string[]): string[] {
  if (!raw || raw === key) return fallback
  const l = raw.split('|').map((s) => s.trim()).filter(Boolean)
  return l.length ? l : fallback
}
export function orFallback(raw: string, key: string, fallback: string): string {
  return !raw || raw === key ? fallback : raw
}
export const FALLBACK_CHANTS = ['EIN PROSIT DER GEMÜTLICHKEIT', "OANS, ZWOA, G'SUFFA!", 'NO A MASS!', 'PROST!', 'DURST IS SCHLIMMER ALS HEIMWEH']
export const FALLBACK_BANNERS = ['GEMÜTLICHKEIT IS OIS', "O'ZAPFT IS!", 'NO A MASS!']
