import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../store/appStore'
import { bossForStop, kickerFor } from '../lib/bosses'
import type { BossDef, BossMood } from '../lib/bosses'
import type { ChecklistEntry, Photo, Profile, Stop } from '../lib/backend/types'
import { emitBz, brass } from '../components/bierzelt/events'

export interface BossHit {
  userId: string
  name: string
  at: string
  crit?: boolean
}
export interface BossState {
  boss: BossDef
  kicker: string
  maxHp: number
  hp: number
  hits: BossHit[]
  /** member who landed the last (killing) hit */
  finisher: BossHit | null
  defeated: boolean
}

/** pure derivation (no React) so lists and watchers can share it */
export function computeBoss(
  stop: Stop,
  profiles: Record<string, Profile>,
  checklist: Record<string, ChecklistEntry>,
  photos: Record<string, Photo>,
): BossState {
  const boss = bossForStop(stop)
  const members = Object.values(profiles)
  const maxHp = Math.max(2, members.length)
  const entries = Object.values(checklist).filter((c) => c.stop_id === stop.id)
  const hitTime: Record<string, string> = {}
  const wb: Record<string, number> = {}
  const wbTime: Record<string, string> = {}
  for (const c of entries) {
    if (!profiles[c.user_id]) continue
    if (c.kind === 'mass' || c.kind === 'checkin') {
      if (!hitTime[c.user_id] || c.created_at < hitTime[c.user_id]) hitTime[c.user_id] = c.created_at
    } else if (c.kind === 'weissbier') {
      wb[c.user_id] = (wb[c.user_id] ?? 0) + 1
      if (wb[c.user_id] >= 2 && (!wbTime[c.user_id] || c.created_at > wbTime[c.user_id])) wbTime[c.user_id] = c.created_at
    }
  }
  for (const [u, at] of Object.entries(wbTime)) if (!hitTime[u] || at < hitTime[u]) hitTime[u] = at
  const hits: BossHit[] = Object.entries(hitTime).map(([userId, at]) => ({ userId, at, name: profiles[userId].display_name }))
  const crit = Object.values(photos)
    .filter((p) => p.stop_id === stop.id && profiles[p.user_id])
    .sort((a, b) => a.created_at.localeCompare(b.created_at))[0]
  if (crit) hits.push({ userId: crit.user_id, at: crit.created_at, name: profiles[crit.user_id].display_name, crit: true })
  hits.sort((a, b) => a.at.localeCompare(b.at))
  const capped = hits.slice(0, maxHp)
  const hp = Math.max(0, maxHp - hits.length)
  return { boss, kicker: kickerFor(stop), maxHp, hp, hits: capped, finisher: hp === 0 ? (capped[capped.length - 1] ?? null) : null, defeated: hp === 0 }
}

export function useBossState(stop: Stop | null | undefined): BossState | null {
  const profiles = useApp((s) => s.profiles)
  const checklist = useApp((s) => s.checklist)
  const photos = useApp((s) => s.photos)
  return useMemo(() => (stop ? computeBoss(stop, profiles, checklist, photos) : null), [stop, profiles, checklist, photos])
}

export interface UseBoss extends BossState {
  mood: BossMood
  speech: string | null
}

/** boss state + mood (angry ~900 ms after each hit) + speech */
export function useBoss(stop: Stop): UseBoss {
  const st = useBossState(stop)!
  const prev = useRef(st.hp)
  const [angry, setAngry] = useState(false)
  useEffect(() => {
    let id: ReturnType<typeof setTimeout> | undefined
    if (st.hp < prev.current && st.hp > 0) {
      setAngry(true)
      id = setTimeout(() => setAngry(false), 900)
    }
    prev.current = st.hp
    return () => { if (id) clearTimeout(id) }
  }, [st.hp])
  const mood: BossMood = st.defeated ? 'defeated' : angry ? 'angry' : 'idle'
  const n = st.hits.length
  const speech = st.defeated ? st.boss.defeatLine : n > 0 ? st.boss.taunts[(n - 1) % st.boss.taunts.length] : null
  return { ...st, mood, speech }
}

/** mount ONCE (App): announces a defeat live (toast + Bierzelt burst + vibrate); defeats already present at load stay silent */
export function useBossWatcher() {
  const edition = useApp((s) => s.edition)
  const stops = useApp((s) => s.stops)
  const profiles = useApp((s) => s.profiles)
  const checklist = useApp((s) => s.checklist)
  const photos = useApp((s) => s.photos)
  const toast = useApp((s) => s.toast)
  const known = useRef<Record<string, boolean> | null>(null)
  useEffect(() => {
    if (edition !== 'muenchen' || Object.keys(profiles).length === 0) {
      known.current = null
      return
    }
    const now: Record<string, boolean> = {}
    for (const s of stops) now[s.id] = computeBoss(s, profiles, checklist, photos).defeated
    if (known.current) {
      for (const s of stops) {
        if (now[s.id] && !known.current[s.id]) {
          const { boss } = computeBoss(s, profiles, checklist, photos)
          toast(`${boss.name} BESIEGT! Loot: ${boss.loot}`, 'success')
          emitBz('prost')
          brass('prost')
        }
      }
    }
    known.current = { ...(known.current ?? {}), ...now }
  }, [edition, stops, profiles, checklist, photos, toast])
}
