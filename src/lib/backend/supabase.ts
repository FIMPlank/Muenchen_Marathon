import { createClient, type PostgrestError, type RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { config } from '../../config'
import type { Database } from '../database.types'
import {
  BackendError,
  type Backend,
  type Change,
  type ChecklistEntry,
  type ChecklistKind,
  type LocationRow,
  type Photo,
  type Dare,
  type Edition,
  type GroupSettings,
  type Profile,
  type Stop,
} from './types'

/** all app data lives in its own Postgres schema, separate from other apps in the project */
const SCHEMA = 'marathon'
const BUCKET = 'marathon-photos'
const PROFILE_CACHE = 'cmm.profile'
const SIGNED_URL_TTL_S = 3600

type Tbl = Database['marathon']['Tables']

function toError(e: PostgrestError | Error | { message?: string } | null | unknown): BackendError {
  if (e instanceof BackendError) return e
  const msg = (e as { message?: string })?.message ?? String(e)
  if (msg.includes('bad_code')) return new BackendError('bad_code', msg)
  if (/fetch|network|Load failed|timed? ?out/i.test(msg)) return new BackendError('network', msg)
  if (/row-level security|permission denied/i.test(msg)) return new BackendError('not_member', msg)
  return new BackendError('unknown', msg)
}

function cacheProfile(p: Profile | null) {
  try {
    if (p) localStorage.setItem(PROFILE_CACHE, JSON.stringify(p))
    else localStorage.removeItem(PROFILE_CACHE)
  } catch {
    /* private mode */
  }
}
function cachedProfile(uid: string): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_CACHE) ?? 'null') as Profile | null
    return p && p.id === uid ? p : null
  } catch {
    return null
  }
}

const asEntry = (r: Tbl['checklist_entries']['Row']): ChecklistEntry => ({
  ...r,
  kind: r.kind as ChecklistKind,
  edition: r.edition as Edition,
})
const asEdition = (e: string | null | undefined): Edition => (e === 'muenchen' ? 'muenchen' : 'christkindl')

export function createSupabaseBackend(): Backend {
  const sb = createClient<Database, typeof SCHEMA>(config.supabaseUrl, config.supabaseAnonKey, {
    db: { schema: SCHEMA },
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cmm.auth', detectSessionInUrl: false },
    realtime: { params: { eventsPerSecond: 10 } },
  })

  let uid: string | null = null
  /** last known active edition (fetchAll / realtime) – used for rows the backend creates itself */
  let activeEdition: Edition | null = null
  sb.auth.onAuthStateChange((_evt, session) => {
    uid = session?.user.id ?? null
  })

  async function requireUid(): Promise<string> {
    if (uid) return uid
    const { data } = await sb.auth.getSession()
    uid = data.session?.user.id ?? null
    if (!uid) throw new BackendError('not_member', 'no session')
    return uid
  }

  async function currentEdition(): Promise<Edition> {
    if (activeEdition) return activeEdition
    const st = await sb.from('settings').select('edition').eq('id', 1).maybeSingle()
    activeEdition = asEdition(st.data?.edition)
    return activeEdition
  }

  return {
    mode: 'supabase',

    async restore() {
      const { data } = await sb.auth.getSession()
      const session = data.session
      if (!session) return null
      uid = session.user.id
      const { data: p, error } = await sb.from('profiles').select('*').eq('id', uid).maybeSingle()
      if (error) {
        // offline at app start → trust the cached profile so the app still opens
        const cached = cachedProfile(uid)
        if (cached) return cached
        throw toError(error)
      }
      cacheProfile(p)
      return p
    },

    async join({ displayName, emoji, color, groupCode }) {
      const { data: s } = await sb.auth.getSession()
      if (!s.session) {
        const { data, error } = await sb.auth.signInAnonymously()
        if (error) throw toError(error)
        uid = data.user?.id ?? null
      } else uid = s.session.user.id
      const { data, error } = await sb.rpc('join_group', {
        p_code: groupCode,
        p_display_name: displayName,
        p_emoji: emoji,
        p_color: color,
      })
      if (error) throw toError(error)
      cacheProfile(data)
      return data
    },

    async updateProfile(patch) {
      const id = await requireUid()
      const { data, error } = await sb.from('profiles').update(patch).eq('id', id).select().single()
      if (error) throw toError(error)
      cacheProfile(data)
      return data
    },

    async signOut() {
      cacheProfile(null)
      await sb.removeAllChannels()
      const { error } = await sb.auth.signOut()
      uid = null
      if (error) throw toError(error)
    },

    async fetchAll() {
      const st = await sb.from('settings').select('*').eq('id', 1).maybeSingle()
      if (st.error) throw toError(st.error)
      const edition = asEdition(st.data?.edition)
      activeEdition = edition
      const [profiles, stops, checklist, locations, photos, dares] = await Promise.all([
        sb.from('profiles').select('*'),
        sb.from('stops').select('*').eq('edition', edition).order('order'),
        sb.from('checklist_entries').select('*').eq('edition', edition),
        sb.from('locations').select('*'),
        sb.from('photos').select('*').eq('edition', edition).order('created_at', { ascending: false }),
        sb.from('dares').select('*').eq('edition', edition).order('created_at', { ascending: false }),
      ])
      for (const r of [profiles, stops, checklist, locations, photos, dares]) if (r.error) throw toError(r.error)
      return {
        settings: { edition },
        profiles: profiles.data ?? [],
        stops: (stops.data ?? []) as Stop[],
        checklist: (checklist.data ?? []).map(asEntry),
        locations: (locations.data ?? []) as LocationRow[],
        photos: (photos.data ?? []) as Photo[],
        dares: (dares.data ?? []) as Dare[],
      }
    },

    subscribe(h) {
      let closed = false
      function map<R extends Record<string, unknown>, T>(
        p: RealtimePostgresChangesPayload<R>,
        key: keyof R,
        conv: (r: R) => T,
      ): Change<T> | null {
        if (p.eventType === 'DELETE') {
          const k = (p.old as Partial<R>)[key]
          return k == null ? null : { type: 'delete', key: String(k) }
        }
        return { type: 'upsert', row: conv(p.new as R) }
      }
      const emit = <T,>(cb: ((c: Change<T>) => void) | undefined, c: Change<T> | null) => c && cb?.(c)

      h.status?.('connecting')
      const ch = sb
        .channel('cmm-db')
        .on<Tbl['settings']['Row']>('postgres_changes', { event: '*', schema: SCHEMA, table: 'settings' }, (p) => {
          if (p.eventType === 'DELETE') return
          const settings: GroupSettings = { edition: asEdition((p.new as Tbl['settings']['Row']).edition) }
          activeEdition = settings.edition
          h.settings?.(settings)
        })
        .on<Tbl['profiles']['Row']>('postgres_changes', { event: '*', schema: SCHEMA, table: 'profiles' }, (p) =>
          emit(h.profiles, map(p, 'id', (r) => r)),
        )
        .on<Tbl['stops']['Row']>('postgres_changes', { event: '*', schema: SCHEMA, table: 'stops' }, (p) =>
          emit(h.stops, map(p, 'id', (r) => r as Stop)),
        )
        .on<Tbl['checklist_entries']['Row']>('postgres_changes', { event: '*', schema: SCHEMA, table: 'checklist_entries' }, (p) =>
          emit(h.checklist, map(p, 'id', asEntry)),
        )
        .on<Tbl['locations']['Row']>('postgres_changes', { event: '*', schema: SCHEMA, table: 'locations' }, (p) =>
          emit(h.locations, map(p, 'user_id', (r) => r as LocationRow)),
        )
        .on<Tbl['photos']['Row']>('postgres_changes', { event: '*', schema: SCHEMA, table: 'photos' }, (p) =>
          emit(h.photos, map(p, 'id', (r) => r as Photo)),
        )
        .on<Tbl['dares']['Row']>('postgres_changes', { event: '*', schema: SCHEMA, table: 'dares' }, (p) =>
          emit(h.dares, map(p, 'id', (r) => r as Dare)),
        )
        .subscribe((status) => {
          if (closed) return
          if (status === 'SUBSCRIBED') h.status?.('connected')
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') h.status?.('disconnected')
        })

      return () => {
        closed = true
        sb.removeChannel(ch)
      }
    },

    async addChecklistEntry(entry) {
      const user_id = await requireUid()
      const row = { ...entry, user_id, edition: entry.edition }
      const { data, error } = await sb
        .from('checklist_entries')
        .upsert(row, { onConflict: 'id', ignoreDuplicates: true })
        .select()
      if (error) {
        // same Glühwein/check-in already logged from another device → return that row
        if (error.code === '23505' && entry.stop_id != null) {
          const { data: existing } = await sb
            .from('checklist_entries')
            .select('*')
            .eq('user_id', user_id)
            .eq('stop_id', entry.stop_id)
            .eq('edition', entry.edition)
            .eq('kind', entry.kind)
            .maybeSingle()
          if (existing) return asEntry(existing)
        }
        throw toError(error)
      }
      if (data && data.length) return asEntry(data[0])
      // ignored duplicate (retry after a lost response) → read it back
      const { data: again, error: e2 } = await sb.from('checklist_entries').select('*').eq('id', entry.id).single()
      if (e2) throw toError(e2)
      return asEntry(again)
    },

    async deleteChecklistEntry(id) {
      const { error } = await sb.from('checklist_entries').delete().eq('id', id)
      if (error) throw toError(error)
    },

    async upsertLocation({ lat, lng, accuracy, regroup }) {
      const user_id = await requireUid()
      const row: Tbl['locations']['Insert'] = { user_id, lat, lng, accuracy }
      if (regroup) row.regroup_at = new Date().toISOString()
      const { error } = await sb.from('locations').upsert(row, { onConflict: 'user_id' })
      if (error) throw toError(error)
    },

    async deleteLocation() {
      const user_id = await requireUid()
      const { error } = await sb.from('locations').delete().eq('user_id', user_id)
      if (error) throw toError(error)
    },

    async uploadPhoto({ id, blob, stop_id, caption, width, height, created_at }) {
      const user_id = await requireUid()
      const storage_path = `${user_id}/${id}.jpg`
      const up = await sb.storage.from(BUCKET).upload(storage_path, blob, {
        upsert: true,
        contentType: 'image/jpeg',
        cacheControl: '31536000',
      })
      if (up.error) throw toError(up.error)
      const edition = await currentEdition()
      const { data, error } = await sb
        .from('photos')
        .upsert({ id, user_id, stop_id, caption, width, height, created_at, storage_path, edition }, { onConflict: 'id' })
        .select()
        .single()
      if (error) throw toError(error)
      return data as Photo
    },

    async photoUrl(photo) {
      const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(photo.storage_path, SIGNED_URL_TTL_S)
      if (error) throw toError(error)
      return data.signedUrl
    },

    async deletePhoto(photo) {
      const { error } = await sb.from('photos').delete().eq('id', photo.id)
      if (error) throw toError(error)
      const rm = await sb.storage.from(BUCKET).remove([photo.storage_path])
      if (rm.error) console.warn('storage remove failed', rm.error)
    },

    // ---- admin: any joined member (checked server-side by marathon.is_member()) ----
    async adminUpsertStop(id, input) {
      const { data, error } = await sb.rpc('admin_upsert_stop', {
        p_id: id,
        p_name: input.name,
        p_subtitle: input.subtitle,
        p_lat: input.lat,
        p_lng: input.lng,
        p_radius: input.radius_m,
      })
      if (error) throw toError(error)
      return data as Stop
    },
    async adminDeleteStop(id) {
      const { error } = await sb.rpc('admin_delete_stop', { p_id: id })
      if (error) throw toError(error)
    },
    async adminReorderStops(ids) {
      const { error } = await sb.rpc('admin_reorder_stops', { p_ids: ids })
      if (error) throw toError(error)
    },
    async sendDare({ id, to_user, text }) {
      const from_user = await requireUid()
      const edition = await currentEdition()
      const { data, error } = await sb.from('dares').insert({ id, from_user, to_user, text: text.trim(), edition }).select().single()
      if (error) throw toError(error)
      return data as Dare
    },

    async completeDare(id) {
      const { error } = await sb.rpc('complete_dare', { p_id: id })
      if (error) throw toError(error)
    },

    async adminSetEdition(edition) {
      const { error } = await sb.rpc('admin_set_edition', { p: edition })
      if (error) throw toError(error)
      activeEdition = edition
    },
    async adminSetGroupCode(edition, code) {
      const { error } = await sb.rpc('admin_set_group_code', { p_edition: edition, p_code: code })
      if (error) throw toError(error)
    },
    async adminGetGroupCodes() {
      const { data, error } = await sb.rpc('admin_get_group_codes')
      if (error) throw toError(error)
      const j = (data ?? {}) as Record<string, string | null>
      return { christkindl: j.christkindl ?? null, muenchen: j.muenchen ?? null }
    },

    async adminDeleteMember(userId) {
      // photo files first (best effort), then the profile; rows cascade server-side
      try {
        const { data } = await sb.storage.from(BUCKET).list(userId, { limit: 1000 })
        const paths = (data ?? []).map((o) => `${userId}/${o.name}`)
        if (paths.length) {
          const rm = await sb.storage.from(BUCKET).remove(paths)
          if (rm.error) console.warn('storage cleanup failed', rm.error)
        }
      } catch (e) {
        console.warn('storage cleanup failed', e)
      }
      const { error } = await sb.rpc('admin_delete_member', { p_user: userId })
      if (error) throw toError(error)
    },
  }
}
