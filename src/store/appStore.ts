import { create } from 'zustand'
import { backend } from '../lib/backend'
import type { Backend, Change, ChecklistEntry, ChecklistKind, Dare, Edition, LocationRow, Photo, Profile, RideUpload, StageRoute, Stop } from '../lib/backend/types'
import { translate } from '../i18n'
import { SEED_BREWERIES, SEED_COSTABLANCA, SEED_STOPS } from '../data/stops'
import { uuid } from '../lib/geo'
import type { Lang } from '../i18n/strings'
import { config } from '../config'

export type Tab = 'map' | 'checklist' | 'group' | 'photos' | 'games' | 'admin' | 'info'
export interface Toast {
  id: string
  text: string
  kind: 'info' | 'success' | 'error' | 'alert'
  action?: { label: string; run: () => void }
  ttl: number
}
export interface MyPosition {
  lat: number
  lng: number
  accuracy: number
  ts: number
}

const LS = {
  lang: 'cmm.lang',
  sharing: 'cmm.sharing',
  wake: 'cmm.wakeLock',
  krampus: 'cmm.krampus',
  shake: 'cmm.shake',
}
function lsGet(k: string): string | null {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
function lsSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* private mode */
  }
}

type ById<T> = Record<string, T>

const seedFor = (e: Edition): Stop[] => (e === 'muenchen' ? SEED_BREWERIES : e === 'costablanca' ? SEED_COSTABLANCA : SEED_STOPS)

function applyChange<T>(map: ById<T>, c: Change<T>, key: (r: T) => string): ById<T> {
  const next = { ...map }
  if (c.type === 'upsert') next[key(c.row)] = c.row
  else delete next[c.key]
  return next
}

export interface AppState {
  // session
  booting: boolean
  me: Profile | null
  // data (only rows of the ACTIVE edition are kept; switching edition reloads)
  edition: Edition
  profiles: ById<Profile>
  stops: Stop[]
  checklist: ById<ChecklistEntry>
  locations: ById<LocationRow> // by user_id
  photos: ById<Photo>
  dares: ById<Dare>
  /** costablanca (active edition only) */
  routes: ById<StageRoute>
  rides: ById<RideUpload>
  info: string
  // ui / device
  lang: Lang
  tab: Tab
  selectedStopId: number | null
  /** request for the map to fly somewhere (regroup "show", stop list tap) */
  mapFocus: { lat: number; lng: number; zoom?: number; nonce: number } | null
  online: boolean
  realtime: 'connected' | 'connecting' | 'disconnected'
  sharing: boolean
  wakeLockWanted: boolean
  /** Krampus-Modus: auto = 21:00–05:00 */
  krampusMode: 'auto' | 'on' | 'off'
  krampusActive: boolean
  shakeEnabled: boolean
  /** increments on every detected shake (Snowfall/Embers listen) */
  shakeNonce: number
  myPosition: MyPosition | null
  gpsError: 'denied' | 'unavailable' | null
  toasts: Toast[]
  settingsOpen: boolean

  // actions
  boot(): Promise<void>
  setMe(p: Profile | null): void
  loadAll(): Promise<void>
  startRealtime(): () => void
  setLang(l: Lang): void
  setTab(t: Tab): void
  selectStop(id: number | null): void
  focusMap(lat: number, lng: number, zoom?: number): void
  setOnline(o: boolean): void
  setSharing(on: boolean): void
  setWakeLockWanted(on: boolean): void
  setKrampusMode(m: AppState['krampusMode']): void
  setKrampusActive(on: boolean): void
  setShakeEnabled(on: boolean): void
  shake(): void
  setMyPosition(p: MyPosition | null): void
  setGpsError(e: AppState['gpsError']): void
  setSettingsOpen(o: boolean): void
  toast(text: string, kind?: Toast['kind'], opts?: { action?: Toast['action']; ttl?: number }): void
  dismissToast(id: string): void

  // checklist (optimistic)
  toggleGluehwein(stopId: number): Promise<void>
  addTreat(label: string, stopId: number | null): Promise<void>
  /** München edition */
  toggleMass(stopId: number): Promise<void>
  addWeissbier(stopId: number): Promise<void>
  removeWeissbier(stopId: number): Promise<void>
  addBrotzeit(label: string, stopId: number | null): Promise<void>
  /** Costa Blanca: Café con leche / Gipfel-Selfie / Ziel-Getränk (one per stop) */
  toggleCafe(stopId: number): Promise<void>
  toggleSummit(stopId: number): Promise<void>
  toggleFinishDrink(stopId: number): Promise<void>
  checkIn(stopId: number): Promise<boolean>
  removeEntry(id: string): Promise<void>

  // photos (realtime/optimistic merge from upload queue)
  // Krampus dares (implemented by backend agent)
  sendDare(toUser: string, text: string): Promise<void>
  completeDare(id: string): Promise<void>

  upsertPhotoLocal(p: Photo): void
  removePhotoLocal(id: string): void

  // costablanca: rides, routes, info (thin wrappers over the backend that also update state)
  uploadRide(input: Parameters<Backend['uploadRide']>[0]): Promise<RideUpload>
  deleteRide(id: string): Promise<void>
  adminUpsertRoute(input: Parameters<Backend['adminUpsertRoute']>[0]): Promise<StageRoute>
  adminDeleteRoute(id: string): Promise<void>
  adminSetInfo(text: string): Promise<void>
}

export const useApp = create<AppState>((set, get) => ({
  booting: true,
  me: null,
  edition: ((v) => (v === 'muenchen' || v === 'costablanca' ? v : 'christkindl'))(lsGet('cmm.edition')),
  profiles: {},
  stops: SEED_STOPS,
  checklist: {},
  locations: {},
  photos: {},
  dares: {},
  routes: {},
  rides: {},
  info: '',
  lang: (lsGet(LS.lang) as Lang) || 'de',
  tab: 'map',
  selectedStopId: null,
  mapFocus: null,
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  realtime: 'connecting',
  sharing: lsGet(LS.sharing) !== '0',
  wakeLockWanted: lsGet(LS.wake) === '1',
  krampusMode: ((m) => (m === 'on' || m === 'off' ? m : 'auto'))(lsGet(LS.krampus)),
  krampusActive: false,
  shakeEnabled: lsGet(LS.shake) === '1',
  shakeNonce: 0,
  myPosition: null,
  gpsError: null,
  toasts: [],
  settingsOpen: false,

  async boot() {
    try {
      const me = await backend.restore()
      set({ me })
    } catch (e) {
      console.warn('restore failed', e)
    } finally {
      set({ booting: false })
    }
  },
  setMe(p) {
    set({ me: p })
    if (p) set((s) => ({ profiles: { ...s.profiles, [p.id]: p } }))
  },
  async loadAll() {
    const snap = await backend.fetchAll()
    const by = <T,>(rows: T[], k: (r: T) => string) => Object.fromEntries(rows.map((r) => [k(r), r]))
    const edition = snap.settings?.edition ?? get().edition
    lsSet('cmm.edition', edition)
    set((s) => {
      const switched = edition !== s.edition
      const fallback = seedFor(edition)
      return {
        edition,
        profiles: by(snap.profiles, (p) => p.id),
        stops: snap.stops.length ? [...snap.stops].sort((a, b) => a.order - b.order) : switched ? fallback : s.stops,
        // keep optimistic entries that the server doesn't know yet
        checklist: { ...(switched ? {} : pendingOnly(s.checklist, snap.checklist)), ...by(snap.checklist, (c) => c.id) },
        locations: by(snap.locations, (l) => l.user_id),
        photos: { ...(switched ? {} : s.photos), ...by(snap.photos, (p) => p.id) },
        // keep optimistic (not yet confirmed) dares
        dares: { ...(switched ? {} : pendingDaresOnly(s.dares)), ...by(snap.dares ?? [], (d) => d.id) },
        routes: by(snap.routes ?? [], (r) => r.id),
        rides: { ...(switched ? {} : pendingRidesOnly(s.rides)), ...by(snap.rides ?? [], (r) => r.id) },
        info: snap.info ?? '',
        selectedStopId: switched ? null : s.selectedStopId,
      }
    })
  },
  startRealtime() {
    return backend.subscribe({
      profiles: (c) => {
        set((s) => ({ profiles: applyChange(s.profiles, c, (r) => r.id) }))
        // my account was removed by an admin → back to the join screen
        if (c.type === 'delete' && c.key === get().me?.id) set({ me: null, tab: 'map' })
      },
      settings: (st) => {
        if (st.edition === get().edition) return
        // admin switched the tour → drop the old edition's data right away, then reload
        lsSet('cmm.edition', st.edition)
        set({ edition: st.edition, stops: seedFor(st.edition), checklist: {}, photos: {}, dares: {}, routes: {}, rides: {}, info: '', selectedStopId: null })
        get().loadAll().catch(() => {})
      },
      stops: (c) =>
        set((s) => {
          if (c.type === 'upsert' && c.row.edition !== s.edition) return {}
          const rest = s.stops.filter((x) => String(x.id) !== (c.type === 'delete' ? c.key : String(c.row.id)))
          const next = c.type === 'upsert' ? [...rest, c.row] : rest
          return { stops: next.sort((a, b) => a.order - b.order), selectedStopId: c.type === 'delete' && String(s.selectedStopId) === c.key ? null : s.selectedStopId }
        }),
      checklist: (c) => set((s) => (c.type === 'upsert' && c.row.edition !== s.edition ? {} : { checklist: applyChange(s.checklist, c, (r) => r.id) })),
      locations: (c) => set((s) => ({ locations: applyChange(s.locations, c, (r) => r.user_id) })),
      photos: (c) => set((s) => (c.type === 'upsert' && c.row.edition !== s.edition ? {} : { photos: applyChange(s.photos, c, (r) => r.id) })),
      dares: (c) => set((s) => (c.type === 'upsert' && c.row.edition !== s.edition ? {} : { dares: applyChange(s.dares, c, (r) => r.id) })),
      routes: (c) => set((s) => (c.type === 'upsert' && c.row.edition !== s.edition ? {} : { routes: applyChange(s.routes, c, (r) => r.id) })),
      rides: (c) => set((s) => (c.type === 'upsert' && c.row.edition !== s.edition ? {} : { rides: applyChange(s.rides, c, (r) => r.id) })),
      info: (text) => set({ info: text }),
      status: (r) => {
        const prev = get().realtime
        set({ realtime: r })
        // re-sync after reconnect so we don't miss events
        if (r === 'connected' && prev === 'disconnected') get().loadAll().catch(() => {})
      },
    })
  },
  setLang(l) {
    lsSet(LS.lang, l)
    document.documentElement.lang = l
    set({ lang: l })
  },
  setTab(tab) {
    set({ tab })
  },
  selectStop(id) {
    set({ selectedStopId: id })
  },
  focusMap(lat, lng, zoom) {
    set({ mapFocus: { lat, lng, zoom, nonce: Date.now() }, tab: 'map' })
  },
  setOnline(online) {
    set({ online })
    if (online) get().loadAll().catch(() => {})
  },
  setSharing(on) {
    lsSet(LS.sharing, on ? '1' : '0')
    set({ sharing: on })
  },
  setWakeLockWanted(on) {
    lsSet(LS.wake, on ? '1' : '0')
    set({ wakeLockWanted: on })
  },
  setKrampusMode(m) {
    lsSet(LS.krampus, m)
    set({ krampusMode: m })
  },
  setKrampusActive(on) {
    if (get().krampusActive !== on) set({ krampusActive: on })
  },
  setShakeEnabled(on) {
    lsSet(LS.shake, on ? '1' : '0')
    set({ shakeEnabled: on })
  },
  shake() {
    set((s) => ({ shakeNonce: s.shakeNonce + 1 }))
  },
  setMyPosition(p) {
    set({ myPosition: p })
  },
  setGpsError(gpsError) {
    set({ gpsError })
  },
  setSettingsOpen(settingsOpen) {
    set({ settingsOpen })
  },
  toast(text, kind = 'info', opts) {
    const id = uuid()
    const ttl = opts?.ttl ?? (kind === 'alert' ? 12000 : 3500)
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, kind, action: opts?.action, ttl }] }))
    if (ttl > 0) setTimeout(() => get().dismissToast(id), ttl)
  },
  dismissToast(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
  },

  async toggleGluehwein(stopId) {
    const me = get().me
    if (!me) return
    const existing = Object.values(get().checklist).find(
      (c) => c.user_id === me.id && c.kind === 'gluehwein' && c.stop_id === stopId,
    )
    if (existing) await get().removeEntry(existing.id)
    else await optimisticAdd(set, get, { kind: 'gluehwein', stop_id: stopId, label: null })
  },
  async addTreat(label, stopId) {
    await optimisticAdd(set, get, { kind: 'treat', stop_id: stopId, label: label.trim() || null })
  },
  async toggleMass(stopId) {
    const me = get().me
    if (!me) return
    const existing = Object.values(get().checklist).find((c) => c.user_id === me.id && c.kind === 'mass' && c.stop_id === stopId)
    if (existing) await get().removeEntry(existing.id)
    else await optimisticAdd(set, get, { kind: 'mass', stop_id: stopId, label: null })
  },
  async addWeissbier(stopId) {
    await optimisticAdd(set, get, { kind: 'weissbier', stop_id: stopId, label: null })
  },
  async removeWeissbier(stopId) {
    const me = get().me
    if (!me) return
    const mine = Object.values(get().checklist)
      .filter((c) => c.user_id === me.id && c.kind === 'weissbier' && c.stop_id === stopId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
    if (mine[0]) await get().removeEntry(mine[0].id)
  },
  async addBrotzeit(label, stopId) {
    await optimisticAdd(set, get, { kind: 'brotzeit', stop_id: stopId, label: label.trim() || null })
  },
  async toggleCafe(stopId) {
    await toggleOne(set, get, 'cafe', stopId)
  },
  async toggleSummit(stopId) {
    await toggleOne(set, get, 'summit', stopId)
  },
  async toggleFinishDrink(stopId) {
    await toggleOne(set, get, 'finish_drink', stopId)
  },
  async checkIn(stopId) {
    const me = get().me
    if (!me) return false
    const already = Object.values(get().checklist).some(
      (c) => c.user_id === me.id && c.kind === 'checkin' && c.stop_id === stopId,
    )
    if (already) return false
    await optimisticAdd(set, get, { kind: 'checkin', stop_id: stopId, label: null })
    return true
  },
  async removeEntry(id) {
    const prev = get().checklist[id]
    if (!prev) return
    set((s) => {
      const next = { ...s.checklist }
      delete next[id]
      return { checklist: next }
    })
    try {
      await backend.deleteChecklistEntry(id)
    } catch (e) {
      set((s) => ({ checklist: { ...s.checklist, [id]: prev } })) // rollback
      get().toast(String((e as Error).message ?? e), 'error')
    }
  },

  async sendDare(toUser, text) {
    const me = get().me
    const body = text.trim()
    if (!me || !body) return
    const dare: Dare = { id: uuid(), edition: get().edition, from_user: me.id, to_user: toUser, text: body, created_at: new Date().toISOString(), done_at: null }
    pendingDares.add(dare.id)
    set((s) => ({ dares: { ...s.dares, [dare.id]: dare } }))
    try {
      const saved = await backend.sendDare({ id: dare.id, to_user: toUser, text: body })
      set((s) => ({ dares: { ...s.dares, [saved.id]: saved } }))
    } catch (e) {
      set((s) => {
        const next = { ...s.dares }
        delete next[dare.id]
        return { dares: next }
      })
      const msg = String((e as Error)?.message ?? e)
      get().toast(msg.includes('dare_cooldown') ? 'Der Krampus muss sich erst erholen – nur eine Strafe pro 30 Minuten.' : msg, 'error')
    } finally {
      pendingDares.delete(dare.id)
    }
  },
  async completeDare(id) {
    const prev = get().dares[id]
    if (!prev || prev.done_at) return
    set((s) => ({ dares: { ...s.dares, [id]: { ...prev, done_at: new Date().toISOString() } } }))
    try {
      await backend.completeDare(id)
    } catch (e) {
      set((s) => ({ dares: { ...s.dares, [id]: prev } })) // rollback
      get().toast(String((e as Error)?.message ?? e), 'error')
    }
  },

  upsertPhotoLocal(p) {
    set((s) => ({ photos: { ...s.photos, [p.id]: p } }))
  },
  removePhotoLocal(id) {
    set((s) => {
      const next = { ...s.photos }
      delete next[id]
      return { photos: next }
    })
  },

  async uploadRide(input) {
    // throws on failure so the upload UI can show the error / offer a retry
    pendingRides.add(input.id)
    try {
      const saved = await backend.uploadRide(input)
      set((s) => ({ rides: { ...s.rides, [saved.id]: saved } }))
      return saved
    } finally {
      pendingRides.delete(input.id)
    }
  },
  async deleteRide(id) {
    const prev = get().rides[id]
    set((s) => {
      const next = { ...s.rides }
      delete next[id]
      return { rides: next }
    })
    try {
      await backend.deleteRide(id)
    } catch (e) {
      if (prev) set((s) => ({ rides: { ...s.rides, [id]: prev } })) // rollback
      get().toast(String((e as Error)?.message ?? e), 'error')
    }
  },
  async adminUpsertRoute(input) {
    const saved = await backend.adminUpsertRoute(input)
    set((s) => {
      // same day replaces the old route (the server keeps one route per day)
      const rest = Object.fromEntries(Object.entries(s.routes).filter(([id, r]) => id === saved.id || r.day !== saved.day))
      return { routes: { ...rest, [saved.id]: saved } }
    })
    return saved
  },
  async adminDeleteRoute(id) {
    await backend.adminDeleteRoute(id)
    set((s) => {
      const next = { ...s.routes }
      delete next[id]
      return { routes: next }
    })
  },
  async adminSetInfo(text) {
    await backend.adminSetInfo(text)
    set({ info: text })
  },
}))

/** rides uploading right now (kept across a reload so an optimistic row is never lost) */
const pendingRides = new Set<string>()
function pendingRidesOnly(local: ById<RideUpload>): ById<RideUpload> {
  return Object.fromEntries(Object.entries(local).filter(([id]) => pendingRides.has(id)))
}

/** dares sent locally but not yet confirmed */
const pendingDares = new Set<string>()
function pendingDaresOnly(local: ById<Dare>): ById<Dare> {
  return Object.fromEntries(Object.entries(local).filter(([id]) => pendingDares.has(id)))
}

/** ids created locally but not yet confirmed by the server */
const pendingIds = new Set<string>()
function pendingOnly(local: ById<ChecklistEntry>, _server: ChecklistEntry[]): ById<ChecklistEntry> {
  return Object.fromEntries(Object.entries(local).filter(([id]) => pendingIds.has(id)))
}

async function toggleOne(set: Parameters<typeof optimisticAdd>[0], get: () => AppState, kind: string, stopId: number) {
  const me = get().me
  if (!me) return
  const existing = Object.values(get().checklist).find((c) => c.user_id === me.id && (c.kind as string) === kind && c.stop_id === stopId)
  if (existing) await get().removeEntry(existing.id)
  else await optimisticAdd(set, get, { kind: kind as ChecklistKind, stop_id: stopId, label: null })
}

async function optimisticAdd(
  set: (fn: (s: AppState) => Partial<AppState>) => void,
  get: () => AppState,
  e: Pick<ChecklistEntry, 'kind' | 'stop_id' | 'label'>,
) {
  const me = get().me
  if (!me) return
  const entry: ChecklistEntry = { id: uuid(), user_id: me.id, created_at: new Date().toISOString(), edition: get().edition, ...e }
  pendingIds.add(entry.id)
  set((s) => ({ checklist: { ...s.checklist, [entry.id]: entry } }))
  // retry a few times – spotty mobile data at the markets
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const saved = await backend.addChecklistEntry(entry)
      pendingIds.delete(entry.id)
      set((s) => {
        if (!s.checklist[entry.id]) return {}
        const next = { ...s.checklist }
        // server may return an existing row (e.g. same Glühwein logged from another device) → re-key
        if (saved.id !== entry.id) delete next[entry.id]
        next[saved.id] = saved
        return { checklist: next }
      })
      return
    } catch (err) {
      if (!get().checklist[entry.id]) return // user removed it meanwhile
      if (String((err as Error)?.message ?? err).includes('weissbier_rule')) {
        // server-side rule (joker once per tour / max 2) → no retry, roll back
        pendingIds.delete(entry.id)
        set((s) => {
          const next = { ...s.checklist }
          delete next[entry.id]
          return { checklist: next }
        })
        get().toast(translate(get().lang, 'muenchenRuleWeissbierFail'), 'error')
        return
      }
      await new Promise((r) => setTimeout(r, Math.min(30000, 1500 * 2 ** attempt)))
    }
  }
  pendingIds.delete(entry.id)
  set((s) => {
    const next = { ...s.checklist }
    delete next[entry.id]
    return { checklist: next }
  })
  get().toast('Speichern fehlgeschlagen', 'error')
}

// ---------- derived selectors ----------
export type StopStatus = 'done' | 'current' | 'upcoming'

export function entriesFor(checklist: ById<ChecklistEntry>, userId: string) {
  return Object.values(checklist).filter((c) => c.user_id === userId)
}

/** stop ids where the user logged 2 Weißbier (the joker pair) */
export function weissbierPairStops(mine: ChecklistEntry[]): number[] {
  const n: Record<number, number> = {}
  for (const c of mine) if (c.kind === 'weissbier' && c.stop_id != null) n[c.stop_id] = (n[c.stop_id] ?? 0) + 1
  return Object.entries(n).filter(([, v]) => v >= 2).map(([k]) => Number(k))
}

const CBC_DONE = new Set(['cafe', 'summit', 'finish_drink'])

/** a stop is done for a user if they checked in or had a Glühwein / Maß / 2 Weißbier there */
export function stopStatuses(stops: Stop[], checklist: ById<ChecklistEntry>, userId: string | undefined): Record<number, StopStatus> {
  const doneIds = new Set(
    userId
      ? entriesFor(checklist, userId)
          .filter((c) => c.stop_id != null && (c.kind === 'gluehwein' || c.kind === 'mass' || c.kind === 'checkin' || CBC_DONE.has(c.kind as string)))
          .map((c) => c.stop_id as number)
      : [],
  )
  if (userId) for (const sid of weissbierPairStops(entriesFor(checklist, userId))) doneIds.add(sid)
  const out: Record<number, StopStatus> = {}
  let currentAssigned = false
  for (const s of [...stops].sort((a, b) => a.order - b.order)) {
    if (doneIds.has(s.id)) out[s.id] = 'done'
    else if (!currentAssigned) {
      out[s.id] = 'current'
      currentAssigned = true
    } else out[s.id] = 'upcoming'
  }
  return out
}

export function scoreFor(checklist: ById<ChecklistEntry>, userId: string, treatGoal: number) {
  const mine = entriesFor(checklist, userId)
  const gluehwein = new Set(mine.filter((c) => c.kind === 'gluehwein').map((c) => c.stop_id)).size
  const massStops = new Set(mine.filter((c) => c.kind === 'mass').map((c) => c.stop_id))
  const mass = massStops.size
  // a Weißbier pair only counts where no Maß was logged (joker replaces the Maß)
  const weissbier = weissbierPairStops(mine).filter((sid) => !massStops.has(sid)).length
  const treats = mine.filter((c) => c.kind === 'treat').length
  const brotzeit = mine.filter((c) => c.kind === 'brotzeit').length
  const checkins = new Set(mine.filter((c) => c.kind === 'checkin').map((c) => c.stop_id)).size
  const points =
    (gluehwein + mass + weissbier) * 2 + Math.min(treats, treatGoal) + Math.min(brotzeit, config.brotzeitGoal) + checkins
  return { gluehwein, mass, weissbier, treats, brotzeit, checkins, points }
}
