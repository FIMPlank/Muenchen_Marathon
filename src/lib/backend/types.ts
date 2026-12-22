export interface Profile {
  id: string
  display_name: string
  emoji: string
  color: string
  created_at: string
}

/** The two tours this app can run. Switched group-wide by an admin. */
export type Edition = 'christkindl' | 'muenchen' | 'costablanca'

/** costablanca checkpoint types; other editions use 'checkpoint' */
export type StopKind = 'checkpoint' | 'cafe' | 'summit' | 'finish'

export interface Stop {
  id: number
  order: number
  name: string
  subtitle: string | null
  lat: number
  lng: number
  radius_m: number
  edition: Edition
  /** costablanca: what this checkpoint is (default 'checkpoint') */
  kind?: StopKind
  /** costablanca: stage day 1..7 (null = not assigned) */
  day?: number | null
  /** costablanca summits: foot of the climb, for timed climbs from uploaded GPX */
  foot_lat?: number | null
  foot_lng?: number | null
}

/** gluehwein: one per user per stop · treat: any stop, goal = 4 total · checkin: auto/ manual arrival */
/**
 * christkindl: gluehwein (1/stop) · treat (goal 4) · checkin
 * muenchen:    mass (1/stop) · weissbier (2 at ONE stop replace that stop's Maß, once per tour) · brotzeit (goal 3) · checkin
 */
export type ChecklistKind = 'gluehwein' | 'treat' | 'checkin' | 'mass' | 'weissbier' | 'brotzeit' | 'cafe' | 'summit' | 'finish_drink'

export interface ChecklistEntry {
  id: string // client-generated uuid (optimistic UI)
  user_id: string
  stop_id: number | null
  kind: ChecklistKind
  label: string | null
  created_at: string
  edition: Edition
}

export interface LocationRow {
  user_id: string
  lat: number
  lng: number
  accuracy: number | null
  updated_at: string
  /** set when the user hits "I'm lost / regroup" (or flat / wait alert) */
  regroup_at: string | null
  /** costablanca: which alert regroup_at belongs to */
  alert?: LocationAlert | null
}

export type LocationAlert = 'lost' | 'flat' | 'wait'

/** costablanca: planned route of a stage (uploaded GPX, simplified on the client) */
export interface StageRoute {
  id: string
  edition: Edition
  day: number
  name: string
  /** optional Komoot / Strava / Garmin link to open the original */
  source_url: string | null
  distance_m: number
  elevation_gain_m: number
  /** simplified track [lat, lng, ele] (≤ ~1500 points) */
  points: [number, number, number][]
  created_at: string
}

/** costablanca: a rider's uploaded ride (GPX from Garmin/Strava/Komoot export) */
export interface RideUpload {
  id: string
  user_id: string
  edition: Edition
  day: number
  distance_m: number
  elevation_gain_m: number
  moving_time_s: number
  started_at: string | null
  /** timed climbs: summit stop id + seconds foot→summit */
  climbs: { stop_id: number; seconds: number }[]
  source_url: string | null
  created_at: string
}

export interface Photo {
  id: string // client-generated uuid → idempotent uploads
  user_id: string
  stop_id: number | null
  storage_path: string
  caption: string | null
  width: number | null
  height: number | null
  created_at: string
  edition: Edition
}

/** Krampus penalty dare: sent by the current Krampus (last place) to another member */
export interface Dare {
  id: string // client uuid
  from_user: string
  to_user: string
  text: string
  created_at: string
  done_at: string | null
  edition: Edition
}

export type Change<T> = { type: 'upsert'; row: T } | { type: 'delete'; key: string }

/** group-wide settings (readable by members) */
export interface GroupSettings {
  edition: Edition
}

export interface Snapshot {
  settings: GroupSettings
  routes: StageRoute[]
  rides: RideUpload[]
  /** free-text info per edition (flight, accommodation, rentals…), markdown-ish */
  info: string
  profiles: Profile[]
  stops: Stop[]
  checklist: ChecklistEntry[]
  locations: LocationRow[]
  photos: Photo[]
  dares: Dare[]
}

export interface SubscribeHandlers {
  profiles?: (c: Change<Profile>) => void
  /** key for delete = String(stop.id) */
  stops?: (c: Change<Stop>) => void
  checklist?: (c: Change<ChecklistEntry>) => void
  /** key for delete = user_id */
  locations?: (c: Change<LocationRow>) => void
  photos?: (c: Change<Photo>) => void
  dares?: (c: Change<Dare>) => void
  settings?: (s: GroupSettings) => void
  routes?: (c: Change<StageRoute>) => void
  rides?: (c: Change<RideUpload>) => void
  info?: (text: string) => void
  status?: (s: 'connected' | 'connecting' | 'disconnected') => void
}

export interface JoinInput {
  displayName: string
  emoji: string
  color: string
  groupCode: string
}

export class BackendError extends Error {
  code: 'bad_code' | 'not_member' | 'network' | 'unknown'
  constructor(code: BackendError['code'], message?: string) {
    super(message ?? code)
    this.code = code
  }
}

export interface UploadPhotoInput {
  id: string
  blob: Blob
  stop_id: number | null
  caption: string | null
  width: number
  height: number
  created_at: string
}

/** admin: editable fields of a checkpoint (id/order are managed by the backend) */
export interface StopInput {
  name: string
  subtitle: string | null
  lat: number
  lng: number
  radius_m: number
  kind?: StopKind
  day?: number | null
  foot_lat?: number | null
  foot_lng?: number | null
}

export interface Backend {
  mode: 'supabase' | 'demo'
  /** returns the current member profile if a session exists on this device AND the user has joined */
  restore(): Promise<Profile | null>
  /** signs in anonymously (if needed) and joins the group; throws BackendError('bad_code') */
  join(input: JoinInput): Promise<Profile>
  updateProfile(patch: Partial<Pick<Profile, 'display_name' | 'emoji' | 'color'>>): Promise<Profile>
  signOut(): Promise<void>

  fetchAll(): Promise<Snapshot>
  /** realtime; returns unsubscribe */
  subscribe(h: SubscribeHandlers): () => void

  /** idempotent on entry.id */
  addChecklistEntry(entry: Omit<ChecklistEntry, 'created_at'> & { created_at?: string }): Promise<ChecklistEntry>
  deleteChecklistEntry(id: string): Promise<void>

  upsertLocation(l: { lat: number; lng: number; accuracy: number | null; regroup?: boolean; alert?: LocationAlert }): Promise<void>
  /** pause sharing → remove my row so nobody sees a stale position */
  deleteLocation(): Promise<void>

  /** idempotent on input.id (safe to retry) */
  uploadPhoto(input: UploadPhotoInput): Promise<Photo>
  /** displayable URL (signed URL in supabase, object URL in demo) */
  photoUrl(photo: Photo): Promise<string>
  deletePhoto(photo: Photo): Promise<void>

  // ---- Krampus dares ----
  /** sender = me; rate limit: max 1 dare per sender per 30 min (server-enforced, error 'dare_cooldown') */
  sendDare(d: { id: string; to_user: string; text: string }): Promise<Dare>
  /** only the recipient can mark it done */
  completeDare(id: string): Promise<void>

  // ---- costablanca: routes, rides, info ----
  /** admin: create/replace the route of a stage day (active edition) */
  adminUpsertRoute(r: { id?: string; day: number; name: string; source_url: string | null; distance_m: number; elevation_gain_m: number; points: [number, number, number][] }): Promise<StageRoute>
  adminDeleteRoute(id: string): Promise<void>
  /** a rider uploads their own ride (stats/climbs computed on the client); raw GPX optional, stored privately */
  uploadRide(r: { id: string; day: number; distance_m: number; elevation_gain_m: number; moving_time_s: number; started_at: string | null; climbs: { stop_id: number; seconds: number }[]; source_url: string | null; gpx?: Blob }): Promise<RideUpload>
  deleteRide(id: string): Promise<void>
  /** admin: info text for the active edition */
  adminSetInfo(text: string): Promise<void>

  // ---- admin (no extra login: any joined member may use these) ----
  /** id null = append a new checkpoint at the end of the route */
  adminUpsertStop(id: number | null, input: StopInput): Promise<Stop>
  /** removes the checkpoint + its Glühwein/check-in entries; photos/treats keep stop_id = null; order is re-compacted */
  adminDeleteStop(id: number): Promise<void>
  /** ids in the new route order (must contain every stop id) */
  adminReorderStops(ids: number[]): Promise<void>
  /** switch the active edition for the whole group (live to all phones) */
  adminSetEdition(edition: Edition): Promise<void>
  /** set the join code for an edition (join uses the ACTIVE edition's code) */
  adminSetGroupCode(edition: Edition, code: string): Promise<void>
  /** current codes (admin view only) */
  adminGetGroupCodes(): Promise<Record<Edition, string | null>>
  /** removes a member's profile and ALL their data (entries, location, photo rows + files) */
  adminDeleteMember(userId: string): Promise<void>
}
