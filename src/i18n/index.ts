import { useApp } from '../store/appStore'
import { costablancaStrings, krampusStrings, loewenStrings, muenchenStrings, strings, type Lang, type StringKey } from './strings'

export function translate(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string {
  const ds = typeof document !== 'undefined' ? document.documentElement.dataset : undefined
  const krampus = ds?.krampus === '1'
  const muc = ds?.edition === 'muenchen'
  const cbc = ds?.edition === 'costablanca'
  const loewen = muc && ds?.loewen === '1'
  // overlay order: Löwen-Modus > München edition > Costa Blanca edition > Krampus-Modus (christkindl only) > base
  let s: string =
    (loewen ? loewenStrings[lang]?.[key] : undefined) ??
    (muc ? muenchenStrings[lang]?.[key] : undefined) ??
    (cbc ? costablancaStrings[lang]?.[key] : undefined) ??
    (krampus ? krampusStrings[lang]?.[key] : undefined) ??
    strings[lang][key] ??
    strings.de[key] ??
    key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

/** React hook: const t = useT(); t('joinTitle') */
export function useT() {
  const lang = useApp((s) => s.lang)
  useApp((s) => s.krampusActive) // re-render when Krampus-/Löwen-Modus toggles
  useApp((s) => s.edition) // …or the edition changes
  return (key: StringKey, vars?: Record<string, string | number>) => translate(lang, key, vars)
}

/** non-React access (toasts from hooks, etc.) */
export function t(key: StringKey, vars?: Record<string, string | number>) {
  return translate(useApp.getState().lang, key, vars)
}

/** "vor 2 Min." style helper */
export function useAgo() {
  const tt = useT()
  return (iso: string | null | undefined, now = Date.now()) => {
    if (!iso) return ''
    const sec = Math.max(0, (now - new Date(iso).getTime()) / 1000)
    if (sec < 45) return tt('seenJustNow')
    const min = Math.round(sec / 60)
    const time = min < 60 ? tt('minutesShort', { n: min }) : tt('hoursShort', { n: Math.round(min / 60) })
    return tt('seenAgo', { time })
  }
}

export type { StringKey, Lang }
