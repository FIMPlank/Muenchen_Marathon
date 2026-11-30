let timer: ReturnType<typeof setTimeout> | undefined
let target: HTMLElement | null = null

/** Screen shake: toggles `.fx-shake-hold` on <main> (falls back to #root) for `ms`. No-op with reduced motion. */
export function shake(ms = 350): void {
  if (typeof document === 'undefined') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  const el = document.querySelector<HTMLElement>('main') ?? document.getElementById('root')
  if (!el) return
  if (target && target !== el) target.classList.remove('fx-shake-hold')
  target = el
  el.classList.add('fx-shake-hold')
  clearTimeout(timer)
  timer = setTimeout(() => {
    el.classList.remove('fx-shake-hold')
    target = null
  }, Math.max(60, ms))
  try {
    navigator.vibrate?.(Math.min(ms, 120))
  } catch {
    /* ignore */
  }
}
