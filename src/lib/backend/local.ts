/**
 * DEMO backend — no server. Used when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are unset.
 *
 * - "Tables" live in localStorage (prefix `cmm.demo.`), shared by all tabs of this browser.
 * - Changes are broadcast via BroadcastChannel('cmm-demo') (+ the `storage` event as fallback)
 *   and also delivered to subscribers in the same tab → behaves like Supabase Realtime.
 * - The SESSION (my user id) lives in sessionStorage ('cmm.demo.session'), so two tabs in the
 *   same browser are two different users — handy for testing realtime. Add `?persist=1` to the
 *   URL to keep the session in localStorage instead (survives closing the tab).
 * - Photo blobs are stored in IndexedDB (idb-keyval store 'cmm-demo-photos'/'blobs').
 * - "RLS" is emulated: you can only write rows that belong to you.
 */
import { createStore, get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import { config } from '../../config'
import { SEED_BREWERIES, SEED_COSTABLANCA, SEED_STOPS } from '../../data/stops'
import { uuid } from '../geo'
import {
  BackendError,
  type Backend,
  type Change,
  type ChecklistEntry,
  type LocationRow,
  type Photo,
  type Profile,
  type RideUpload,
  type StageRoute,
  type Stop,
  type Dare,
  type Edition,
  type GroupSettings,
  type SubscribeHandlers,
} from './types'

const P = 'cmm.demo.'
const SESSION_KEY = 'cmm.demo.session'
type TableName = 'profiles' | 'checklist' | 'locations' | 'photos' | 'stops' | 'dares' | 'routes' | 'rides'
const TABLES: TableName[] = ['profiles', 'checklist', 'locations', 'photos', 'stops', 'dares', 'routes', 'rides']
type RowOf = {
  profiles: Profile
  checklist: ChecklistEntry
  locations: LocationRow
  photos: Photo
  stops: Stop
  dares: Dare
  routes: StageRoute
  rides: RideUpload
}
type Msg =
  | { table: TableName; change: Change<RowOf[TableName]> }
  | { table: 'settings'; settings: GroupSettings }
  | { table: 'info'; edition: Edition; text: string }
/** one row per stop: kinds the server allows only once per user/stop (mirrors checklist_one_per_stop) */
const ONE_PER_STOP = new Set<string>(['gluehwein', 'checkin', 'mass', 'cafe', 'summit', 'finish_drink'])
const EDITIONS: Edition[] = ['christkindl', 'muenchen', 'costablanca']
const INFO_KEY = P + 'info'
const SETTINGS_KEY = P + 'settings'
const CODES_KEY = P + 'codes'
const DEFAULT_CODES = (): Record<Edition, string> => ({ christkindl: config.demoGroupCode, muenchen: 'prost', costablanca: 'vamos' })

const delay = (ms = 150) => new Promise((r) => setTimeout(r, ms + Math.random() * 60))

function persistSession(): boolean {
  try {
    return new URLSearchParams(location.search).get('persist') === '1'
  } catch {
    return false
  }
}
function sessionStore(): Storage {
  return persistSession() ? localStorage : sessionStorage
}

function read<T extends TableName>(t: T): Record<string, RowOf[T]> {
  try {
    return JSON.parse(localStorage.getItem(P + t) || '{}')
  } catch {
    return {}
  }
}
function write<T extends TableName>(t: T, data: Record<string, RowOf[T]>) {
  localStorage.setItem(P + t, JSON.stringify(data))
}
/** stops are a stored table (editable by admin), seeded from SEED_STOPS on first use */
const ALL_SEED = [...SEED_STOPS, ...SEED_BREWERIES, ...SEED_COSTABLANCA]
function readStops(): Record<string, Stop> {
  const seed = () => Object.fromEntries(ALL_SEED.map((x) => [String(x.id), x]))
  try {
    if (localStorage.getItem(P + 'stops') == null) write('stops', seed())
    else {
      // migrate data stored before editions existed: tag old rows, add the breweries
      const rows = read('stops')
      let dirty = false
      for (const x of Object.values(rows)) if (!x.edition) (x.edition = 'christkindl'), (dirty = true)
      for (const b of SEED_BREWERIES) if (!rows[String(b.id)] && !Object.values(rows).some((x) => x.edition === 'muenchen')) (rows[String(b.id)] = b), (dirty = true)
      for (const c of SEED_COSTABLANCA) if (!rows[String(c.id)] && !Object.values(rows).some((x) => x.edition === 'costablanca')) (rows[String(c.id)] = c), (dirty = true)
      if (dirty) write('stops', rows)
    }
  } catch {
    return seed()
  }
  return read('stops')
}
const sortedStops = (rows: Record<string, Stop>) => Object.values(rows).sort((a, b) => a.order - b.order)
const stopsOf = (rows: Record<string, Stop>, ed: Edition) => sortedStops(rows).filter((x) => x.edition === ed)

function readSettings(): GroupSettings {
  try {
    const v = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') as GroupSettings | null
    return { edition: v?.edition === 'muenchen' || v?.edition === 'costablanca' ? v.edition : 'christkindl' }
  } catch {
    return { edition: 'christkindl' }
  }
}
function readCodes(): Record<Edition, string> {
  try {
    return { ...DEFAULT_CODES(), ...(JSON.parse(localStorage.getItem(CODES_KEY) || '{}') as Partial<Record<Edition, string>>) }
  } catch {
    return DEFAULT_CODES()
  }
}
function readInfo(): Partial<Record<Edition, string>> {
  try {
    return JSON.parse(localStorage.getItem(INFO_KEY) || '{}') as Partial<Record<Edition, string>>
  } catch {
    return {}
  }
}
const inEdition = <T extends { edition?: Edition }>(rows: T[], ed: Edition) => rows.filter((r) => (r.edition ?? 'christkindl') === ed)

export function createLocalBackend(): Backend {
  const blobStore = createStore('cmm-demo-photos', 'blobs')
  const urlCache = new Map<string, string>()
  const subs = new Set<SubscribeHandlers>()
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('cmm-demo') : null

  const deliver = (m: Msg) => {
    for (const h of subs) {
      if (m.table === 'settings') {
        h.settings?.(m.settings)
        continue
      }
      if (m.table === 'info') {
        if (m.edition === readSettings().edition) h.info?.(m.text)
        continue
      }
      const fn = h[m.table] as ((c: Change<unknown>) => void) | undefined
      fn?.(m.change)
    }
  }
  channel?.addEventListener('message', (e: MessageEvent<Msg>) => deliver(e.data))
  // fallback for browsers without BroadcastChannel: diff via storage event
  if (!channel && typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === SETTINGS_KEY) return deliver({ table: 'settings', settings: readSettings() })
      if (e.key === INFO_KEY) {
        const ed = readSettings().edition
        return deliver({ table: 'info', edition: ed, text: readInfo()[ed] ?? '' })
      }
      if (!e.key?.startsWith(P)) return
      const table = e.key.slice(P.length) as TableName
      if (!TABLES.includes(table)) return
      const oldV: Record<string, unknown> = JSON.parse(e.oldValue || '{}')
      const newV: Record<string, unknown> = JSON.parse(e.newValue || '{}')
      for (const [k, v] of Object.entries(newV))
        if (JSON.stringify(oldV[k]) !== JSON.stringify(v)) deliver({ table, change: { type: 'upsert', row: v as never } })
      for (const k of Object.keys(oldV)) if (!(k in newV)) deliver({ table, change: { type: 'delete', key: k } })
    })
  }

  const emit = (m: Msg) => {
    deliver(m)
    channel?.postMessage(m)
  }

  const myId = (): string | null => {
    try {
      return sessionStore().getItem(SESSION_KEY)
    } catch {
      return null
    }
  }
  const requireMember = (): string => {
    const id = myId()
    if (!id || !read('profiles')[id]) throw new BackendError('not_member', 'Not a group member')
    return id
  }

  const backend: Backend = {
    mode: 'demo',

    async restore() {
      const id = myId()
      if (!id) return null
      return read('profiles')[id] ?? null
    },

    async join(input) {
      await delay()
      if (input.groupCode.trim().toLowerCase() !== readCodes()[readSettings().edition].trim().toLowerCase())
        throw new BackendError('bad_code', 'Wrong group code')
      let id = myId()
      if (!id) {
        id = uuid()
        sessionStore().setItem(SESSION_KEY, id)
      }
      const profiles = read('profiles')
      const profile: Profile = {
        id,
        display_name: input.displayName.trim().slice(0, 40),
        emoji: input.emoji,
        color: input.color,
        created_at: profiles[id]?.created_at ?? new Date().toISOString(),
      }
      profiles[id] = profile
      write('profiles', profiles)
      emit({ table: 'profiles', change: { type: 'upsert', row: profile } })
      return profile
    },

    async updateProfile(patch) {
      await delay()
      const id = requireMember()
      const profiles = read('profiles')
      const profile = { ...profiles[id], ...patch }
      if (patch.display_name !== undefined) profile.display_name = patch.display_name.trim().slice(0, 40)
      profiles[id] = profile
      write('profiles', profiles)
      emit({ table: 'profiles', change: { type: 'upsert', row: profile } })
      return profile
    },

    async signOut() {
      const id = myId()
      if (id) {
        const locs = read('locations')
        if (locs[id]) {
          delete locs[id]
          write('locations', locs)
          emit({ table: 'locations', change: { type: 'delete', key: id } })
        }
      }
      try {
        sessionStore().removeItem(SESSION_KEY)
      } catch {
        /* ignore */
      }
    },

    async fetchAll() {
      await delay()
      const settings = readSettings()
      const ed = settings.edition
      const norm = <T extends { edition?: Edition }>(rows: T[]) => inEdition(rows, ed).map((r) => ({ ...r, edition: ed }))
      return {
        settings,
        profiles: Object.values(read('profiles')),
        stops: stopsOf(readStops(), ed),
        checklist: norm(Object.values(read('checklist'))),
        locations: Object.values(read('locations')),
        photos: norm(Object.values(read('photos'))),
        dares: norm(Object.values(read('dares'))),
        routes: norm(Object.values(read('routes'))).sort((a, b) => a.day - b.day),
        rides: norm(Object.values(read('rides'))),
        info: readInfo()[ed] ?? '',
      }
    },

    subscribe(h) {
      subs.add(h)
      h.status?.('connecting')
      setTimeout(() => subs.has(h) && h.status?.('connected'), 0)
      return () => {
        subs.delete(h)
      }
    },

    async addChecklistEntry(entry) {
      await delay()
      const id = requireMember()
      if (entry.user_id !== id) throw new BackendError('unknown', 'RLS: can only write own rows')
      const rows = read('checklist')
      if (rows[entry.id]) return rows[entry.id]
      if (entry.kind !== 'treat' && entry.kind !== 'brotzeit' && entry.stop_id == null)
        throw new BackendError('unknown', 'checklist_stop_required')
      const ed = readSettings().edition
      const mine = (r: ChecklistEntry) => r.user_id === id && (r.edition ?? 'christkindl') === (entry.edition ?? ed)
      if (ONE_PER_STOP.has(entry.kind)) {
        const dup = Object.values(rows).find((r) => mine(r) && r.kind === entry.kind && r.stop_id === entry.stop_id)
        if (dup) return dup
      }
      if (entry.kind === 'weissbier') {
        // once per tour: max 2 Weißbier, all at the SAME brewery
        const wb = Object.values(rows).filter((r) => mine(r) && r.kind === 'weissbier')
        if (wb.some((r) => r.stop_id !== entry.stop_id) || wb.length >= 2) throw new BackendError('unknown', 'weissbier_rule')
      }
      const row: ChecklistEntry = { ...entry, edition: entry.edition ?? ed, created_at: entry.created_at ?? new Date().toISOString() }
      rows[row.id] = row
      write('checklist', rows)
      emit({ table: 'checklist', change: { type: 'upsert', row } })
      return row
    },

    async deleteChecklistEntry(entryId) {
      await delay()
      const id = requireMember()
      const rows = read('checklist')
      const row = rows[entryId]
      if (!row) return
      if (row.user_id !== id) throw new BackendError('unknown', 'RLS: can only delete own rows')
      delete rows[entryId]
      write('checklist', rows)
      emit({ table: 'checklist', change: { type: 'delete', key: entryId } })
    },

    async upsertLocation(l) {
      await delay(60)
      const id = requireMember()
      const rows = read('locations')
      const now = new Date().toISOString()
      const row: LocationRow = {
        user_id: id,
        lat: l.lat,
        lng: l.lng,
        accuracy: l.accuracy,
        updated_at: now,
        regroup_at: l.regroup || l.alert ? now : (rows[id]?.regroup_at ?? null),
        alert: l.regroup || l.alert ? (l.alert ?? 'lost') : (rows[id]?.alert ?? null),
      }
      rows[id] = row
      write('locations', rows)
      emit({ table: 'locations', change: { type: 'upsert', row } })
    },

    async deleteLocation() {
      await delay(60)
      const id = myId()
      if (!id) return
      const rows = read('locations')
      if (!rows[id]) return
      delete rows[id]
      write('locations', rows)
      emit({ table: 'locations', change: { type: 'delete', key: id } })
    },

    async uploadPhoto(input) {
      await delay(400)
      const id = requireMember()
      const rows = read('photos')
      if (rows[input.id]) return rows[input.id]
      const storage_path = `${id}/${input.id}.jpg`
      await idbSet(storage_path, input.blob, blobStore)
      const row: Photo = {
        id: input.id,
        user_id: id,
        stop_id: input.stop_id,
        storage_path,
        caption: input.caption,
        width: input.width,
        height: input.height,
        created_at: input.created_at,
        edition: readSettings().edition,
      }
      rows[row.id] = row
      write('photos', rows)
      emit({ table: 'photos', change: { type: 'upsert', row } })
      return row
    },

    async photoUrl(photo) {
      const hit = urlCache.get(photo.id)
      if (hit) return hit
      const blob = await idbGet<Blob>(photo.storage_path, blobStore)
      if (!blob) throw new BackendError('unknown', 'photo blob missing')
      const url = URL.createObjectURL(blob)
      urlCache.set(photo.id, url)
      return url
    },

    async deletePhoto(photo) {
      await delay()
      const id = requireMember()
      if (photo.user_id !== id) throw new BackendError('unknown', 'RLS: can only delete own photos')
      const rows = read('photos')
      delete rows[photo.id]
      write('photos', rows)
      await idbDel(photo.storage_path, blobStore)
      const u = urlCache.get(photo.id)
      if (u) URL.revokeObjectURL(u)
      urlCache.delete(photo.id)
      emit({ table: 'photos', change: { type: 'delete', key: photo.id } })
    },

    // ---- admin (any joined member; mirrors the marathon.admin_* SQL functions) ----
    async adminUpsertStop(id, input) {
      await delay()
      requireMember()
      const rows = readStops()
      const list = Object.values(rows)
      let stop: Stop
      if (id == null) {
        const ed = readSettings().edition
        stop = {
          id: list.reduce((m, x) => Math.max(m, x.id), 0) + 1,
          order: list.filter((x) => x.edition === ed).reduce((m, x) => Math.max(m, x.order), 0) + 1,
          ...input,
          kind: input.kind ?? 'checkpoint',
          day: input.day ?? null,
          foot_lat: input.foot_lat ?? null,
          foot_lng: input.foot_lng ?? null,
          edition: ed,
        }
      } else {
        const cur = rows[String(id)]
        if (!cur) throw new BackendError('unknown', 'stop not found')
        // like admin_upsert_stop: kind is kept when not given, day / foot are set as given (null clears)
        stop = { ...cur, ...input, kind: input.kind ?? cur.kind ?? 'checkpoint', day: input.day ?? null, foot_lat: input.foot_lat ?? null, foot_lng: input.foot_lng ?? null }
      }
      if (stop.day != null && (stop.day < 1 || stop.day > 14)) throw new BackendError('unknown', 'stops_day_check')
      if ((stop.foot_lat == null) !== (stop.foot_lng == null)) throw new BackendError('unknown', 'stops_foot_check')
      rows[String(stop.id)] = stop
      write('stops', rows)
      emit({ table: 'stops', change: { type: 'upsert', row: stop } })
      return stop
    },

    async adminDeleteStop(id) {
      await delay()
      requireMember()
      const rows = readStops()
      const gone = rows[String(id)]
      if (!gone) return
      // entries that need a stop → remove them; treats / Brotzeiten + photos keep stop_id = null
      const entries = read('checklist')
      for (const [k, e] of Object.entries(entries)) {
        if (e.stop_id !== id) continue
        if (e.kind === 'treat' || e.kind === 'brotzeit') {
          entries[k] = { ...e, stop_id: null }
          emit({ table: 'checklist', change: { type: 'upsert', row: entries[k] } })
        } else {
          delete entries[k]
          emit({ table: 'checklist', change: { type: 'delete', key: k } })
        }
      }
      write('checklist', entries)
      const photos = read('photos')
      for (const [k, p] of Object.entries(photos))
        if (p.stop_id === id) {
          photos[k] = { ...p, stop_id: null }
          emit({ table: 'photos', change: { type: 'upsert', row: photos[k] } })
        }
      write('photos', photos)
      delete rows[String(id)]
      emit({ table: 'stops', change: { type: 'delete', key: String(id) } })
      stopsOf(rows, gone.edition).forEach((x, i) => {
        if (x.order !== i + 1) {
          rows[String(x.id)] = { ...x, order: i + 1 }
          emit({ table: 'stops', change: { type: 'upsert', row: rows[String(x.id)] } })
        }
      })
      write('stops', rows)
    },

    async adminReorderStops(ids) {
      await delay()
      requireMember()
      const rows = readStops()
      const keys = stopsOf(rows, readSettings().edition).map((x) => String(x.id)).sort()
      if (ids.length !== keys.length || [...ids].map(String).sort().join() !== keys.join())
        throw new BackendError('unknown', 'reorder must contain every stop exactly once')
      ids.forEach((id, i) => {
        const x = rows[String(id)]
        if (x.order !== i + 1) {
          rows[String(id)] = { ...x, order: i + 1 }
          emit({ table: 'stops', change: { type: 'upsert', row: rows[String(id)] } })
        }
      })
      write('stops', rows)
    },

    async sendDare({ id, to_user, text }) {
      await delay()
      const from_user = requireMember()
      const rows = read('dares')
      if (rows[id]) return rows[id] // idempotent retry
      const body = text.trim()
      if (!body || body.length > 140) throw new BackendError('unknown', 'dare text must be 1–140 chars')
      if (to_user === from_user) throw new BackendError('unknown', 'dares_not_self')
      if (!read('profiles')[to_user]) throw new BackendError('unknown', 'recipient is not a member')
      const cutoff = Date.now() - 30 * 60_000
      if (Object.values(rows).some((d) => d.from_user === from_user && new Date(d.created_at).getTime() > cutoff))
        throw new BackendError('unknown', 'dare_cooldown')
      const row: Dare = { id, from_user, to_user, text: body, created_at: new Date().toISOString(), done_at: null, edition: readSettings().edition }
      rows[id] = row
      write('dares', rows)
      emit({ table: 'dares', change: { type: 'upsert', row } })
      return row
    },

    async completeDare(dareId) {
      await delay()
      const me = requireMember()
      const rows = read('dares')
      const d = rows[dareId]
      if (!d || d.to_user !== me) throw new BackendError('not_member', 'dare_not_yours')
      if (d.done_at) return
      rows[dareId] = { ...d, done_at: new Date().toISOString() }
      write('dares', rows)
      emit({ table: 'dares', change: { type: 'upsert', row: rows[dareId] } })
    },

    async adminSetEdition(edition) {
      await delay()
      requireMember()
      if (!EDITIONS.includes(edition)) throw new BackendError('unknown', 'bad_edition')
      const settings: GroupSettings = { edition }
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      emit({ table: 'settings', settings })
    },

    async adminSetGroupCode(edition, code) {
      await delay()
      requireMember()
      const v = code.trim()
      if (v.length < 3 || v.length > 40) throw new BackendError('unknown', 'bad_code_length')
      localStorage.setItem(CODES_KEY, JSON.stringify({ ...readCodes(), [edition]: v }))
    },

    async adminGetGroupCodes() {
      await delay()
      requireMember()
      return readCodes()
    },

    // ---- costablanca: routes, rides, info ----
    async adminUpsertRoute(r) {
      await delay()
      requireMember()
      const ed = readSettings().edition
      if (r.day < 1 || r.day > 14) throw new BackendError('unknown', 'routes_day_check')
      if (!r.name.trim()) throw new BackendError('unknown', 'routes_name_check')
      const rows = read('routes')
      // edit by id; otherwise the same day of the active edition is replaced (unique edition+day)
      const cur = (r.id ? rows[r.id] : undefined) ?? Object.values(rows).find((x) => x.edition === ed && x.day === r.day)
      const route: StageRoute = {
        id: cur?.id ?? r.id ?? uuid(),
        edition: cur?.edition ?? ed,
        day: r.day,
        name: r.name.trim(),
        source_url: r.source_url?.trim() || null,
        distance_m: r.distance_m,
        elevation_gain_m: r.elevation_gain_m,
        points: r.points,
        created_at: cur?.created_at ?? new Date().toISOString(),
      }
      // moving by id onto a day that already has another route is a unique violation, like in SQL
      if (Object.values(rows).some((x) => x.id !== route.id && x.edition === route.edition && x.day === route.day))
        throw new BackendError('unknown', 'routes_edition_day_key')
      rows[route.id] = route
      write('routes', rows)
      emit({ table: 'routes', change: { type: 'upsert', row: route } })
      return route
    },

    async adminDeleteRoute(id) {
      await delay()
      requireMember()
      const rows = read('routes')
      if (!rows[id]) return
      delete rows[id]
      write('routes', rows)
      emit({ table: 'routes', change: { type: 'delete', key: id } })
    },

    async uploadRide({ gpx, ...r }) {
      await delay(300)
      const me = requireMember()
      const rows = read('rides')
      if (rows[r.id]) return rows[r.id] // idempotent retry
      if (r.day < 1 || r.day > 14) throw new BackendError('unknown', 'rides_day_check')
      if (gpx) await idbSet(`${me}/${r.id}.gpx`, gpx, blobStore)
      const row: RideUpload = {
        id: r.id,
        user_id: me,
        edition: readSettings().edition,
        day: r.day,
        distance_m: r.distance_m,
        elevation_gain_m: r.elevation_gain_m,
        moving_time_s: Math.round(r.moving_time_s),
        started_at: r.started_at,
        climbs: r.climbs,
        source_url: r.source_url,
        created_at: new Date().toISOString(),
      }
      rows[row.id] = row
      write('rides', rows)
      emit({ table: 'rides', change: { type: 'upsert', row } })
      return row
    },

    async deleteRide(id) {
      await delay()
      const me = requireMember()
      const rows = read('rides')
      const row = rows[id]
      if (!row) return
      if (row.user_id !== me) throw new BackendError('unknown', 'RLS: can only delete own rides')
      delete rows[id]
      write('rides', rows)
      await idbDel(`${me}/${id}.gpx`, blobStore).catch(() => {})
      emit({ table: 'rides', change: { type: 'delete', key: id } })
    },

    async adminSetInfo(text) {
      await delay()
      requireMember()
      if (text.length > 20000) throw new BackendError('unknown', 'info_text_check')
      const ed = readSettings().edition
      localStorage.setItem(INFO_KEY, JSON.stringify({ ...readInfo(), [ed]: text }))
      emit({ table: 'info', edition: ed, text })
    },

    async adminDeleteMember(userId) {
      await delay()
      requireMember()
      const rides = read('rides') // cascade like the FK on marathon.rides
      for (const [k, r] of Object.entries(rides))
        if (r.user_id === userId) {
          delete rides[k]
          await idbDel(`${userId}/${k}.gpx`, blobStore).catch(() => {})
          emit({ table: 'rides', change: { type: 'delete', key: k } })
        }
      write('rides', rides)
      const dares = read('dares') // cascade like the FK on marathon.dares
      for (const [k, d] of Object.entries(dares))
        if (d.from_user === userId || d.to_user === userId) {
          delete dares[k]
          emit({ table: 'dares', change: { type: 'delete', key: k } })
        }
      write('dares', dares)
      const photos = read('photos')
      for (const [k, p] of Object.entries(photos))
        if (p.user_id === userId) {
          delete photos[k]
          await idbDel(p.storage_path, blobStore).catch(() => {})
          emit({ table: 'photos', change: { type: 'delete', key: k } })
        }
      write('photos', photos)
      const entries = read('checklist')
      for (const [k, e] of Object.entries(entries))
        if (e.user_id === userId) {
          delete entries[k]
          emit({ table: 'checklist', change: { type: 'delete', key: k } })
        }
      write('checklist', entries)
      const locs = read('locations')
      if (locs[userId]) {
        delete locs[userId]
        write('locations', locs)
        emit({ table: 'locations', change: { type: 'delete', key: userId } })
      }
      const profiles = read('profiles')
      if (profiles[userId]) {
        delete profiles[userId]
        write('profiles', profiles)
        emit({ table: 'profiles', change: { type: 'delete', key: userId } })
      }
    },
  }
  return backend
}
