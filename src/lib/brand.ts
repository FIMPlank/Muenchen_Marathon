import type { Profile, Stop } from './backend/types'
import { distanceM } from './geo'

/** Start numbers: everyone gets a race bib in join order (1, 2, 3 …). */
export function bibNumbers(profiles: Record<string, Profile> | Profile[]): Record<string, number> {
  const list = (Array.isArray(profiles) ? profiles : Object.values(profiles))
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
  return Object.fromEntries(list.map((p, i) => [p.id, i + 1]))
}
export const formatBib = (n: number | undefined) => (n ? String(n).padStart(3, '0') : '???')

/** Straight-line course length through all stops in order (km). */
export function courseKm(stops: Stop[]): number {
  const s = [...stops].sort((a, b) => a.order - b.order)
  let m = 0
  for (let i = 1; i < s.length; i++) m += distanceM(s[i - 1], s[i])
  return m / 1000
}
export const formatKm = (km: number, digits = 1) => km.toFixed(digits).replace('.', ',')

/** "19:42" clock time for splits */
export function clock(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export const EVENT = {
  name: 'Christkindl Marathon',
  city: 'München',
  year: '2026',
}
