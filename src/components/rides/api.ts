import { useApp } from '../../store/appStore'
import { backend } from '../../lib/backend'
import type { Backend } from '../../lib/backend/types'

type UploadInput = Parameters<Backend['uploadRide']>[0]
type RouteInput = Parameters<Backend['adminUpsertRoute']>[0]
type Actions = Partial<{
  uploadRide: (i: UploadInput) => Promise<unknown>
  deleteRide: (id: string) => Promise<unknown>
  adminUpsertRoute: (r: RouteInput) => Promise<unknown>
  adminDeleteRoute: (id: string) => Promise<unknown>
}>

/** Prefer the store actions (optimistic/refresh built in); fall back to the backend + reload. */
async function run<K extends keyof Actions>(name: K, ...args: Parameters<NonNullable<Actions[K]>>) {
  const st = useApp.getState() as unknown as Actions
  const fn = st[name] as ((...a: unknown[]) => Promise<unknown>) | undefined
  if (typeof fn === 'function') return void (await fn(...args))
  await (backend as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>)[name](...args)
  await useApp.getState().loadAll().catch(() => {})
}
export const uploadRide = (i: UploadInput) => run('uploadRide', i)
export const deleteRide = (id: string) => run('deleteRide', id)
export const upsertRoute = (r: RouteInput) => run('adminUpsertRoute', r)
export const deleteRoute = (id: string) => run('adminDeleteRoute', id)

export const fmtKm = (m: number) => (m / 1000).toFixed(1).replace('.', ',')
export function fmtDuration(s: number) {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = Math.floor(s % 60)
  return h ? `${h}:${String(m).padStart(2, '0')}h` : `${m}:${String(ss).padStart(2, '0')}`
}
export const DAYS = [1, 2, 3, 4, 5, 6, 7]
