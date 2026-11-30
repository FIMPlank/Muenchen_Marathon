/** tiny event bus for the terrace: goal / roar / drum, plus drum-style vibration patterns */
export type UltraEventType = 'goal' | 'roar' | 'smoke'
const bus = typeof EventTarget !== 'undefined' ? new EventTarget() : null

export function emitUltra(type: UltraEventType): void {
  bus?.dispatchEvent(new Event(type))
}
export function onUltra(type: UltraEventType, cb: () => void): () => void {
  bus?.addEventListener(type, cb)
  return () => bus?.removeEventListener(type, cb)
}

/** drum patterns [vibrate, pause, ...] in ms */
export const DRUMS = {
  intro: [90, 70, 90, 70, 90, 140, 260, 90, 90, 90, 90, 90, 380],
  goal: [60, 40, 60, 40, 60, 40, 200, 80, 60, 40, 60, 40, 60],
  roar: [140, 60, 140],
} as const

export function drum(pattern: keyof typeof DRUMS): void {
  try {
    navigator.vibrate?.([...DRUMS[pattern]])
  } catch {
    /* ignore */
  }
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}
