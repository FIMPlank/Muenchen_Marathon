import { useEffect, useMemo, useState } from 'react'
import { Trash2, UserX } from 'lucide-react'
import { useAgo, useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { backend } from '../../lib/backend'
import type { Profile } from '../../lib/backend/types'
import { bibNumbers, formatBib } from '../../lib/brand'
import { Avatar } from '../Avatar'
import { ConfirmDialog } from './ConfirmDialog'

const DAY = 24 * 3600_000
const THRESHOLDS = [
  { ms: DAY, key: 'admin24h' },
  { ms: 3 * DAY, key: 'admin3d' },
  { ms: 7 * DAY, key: 'admin7d' },
] as const

const latest = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b)

/** Members with last activity; delete one or all inactive ones. */
export function MembersAdmin() {
  const t = useT()
  const ago = useAgo()
  const profiles = useApp((s) => s.profiles)
  const checklist = useApp((s) => s.checklist)
  const locations = useApp((s) => s.locations)
  const photos = useApp((s) => s.photos)
  const me = useApp((s) => s.me)
  const toast = useApp((s) => s.toast)
  const lang = useApp((s) => s.lang)
  const [now, setNow] = useState(() => Date.now())
  const [target, setTarget] = useState<Profile | null>(null)
  const [bulkMs, setBulkMs] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const bibs = useMemo(() => bibNumbers(profiles), [profiles])
  const rows = useMemo(() => {
    const act: Record<string, { last: string | null; entries: number; photos: number }> = {}
    for (const p of Object.values(profiles)) act[p.id] = { last: locations[p.id]?.updated_at ?? null, entries: 0, photos: 0 }
    for (const c of Object.values(checklist)) if (act[c.user_id]) { act[c.user_id].entries++; act[c.user_id].last = latest(act[c.user_id].last, c.created_at) }
    for (const ph of Object.values(photos)) if (act[ph.user_id]) { act[ph.user_id].photos++; act[ph.user_id].last = latest(act[ph.user_id].last, ph.created_at) }
    return Object.values(profiles)
      .map((p) => ({ p, ...act[p.id], inactive: now - new Date(latest(act[p.id].last, p.created_at)!).getTime() > DAY }))
      .sort((a, b) => (bibs[a.p.id] ?? 0) - (bibs[b.p.id] ?? 0))
  }, [profiles, checklist, locations, photos, bibs, now])

  // join time counts as activity, so brand-new members are never "inactive"
  const stale = (ms: number) => rows.filter((r) => now - new Date(latest(r.last, r.p.created_at)!).getTime() > ms)
  const bulkList = bulkMs == null ? [] : stale(bulkMs)
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: '2-digit', month: 'short' })
  const fail = (e: unknown) => toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')

  async function afterDelete(ids: string[]) {
    if (me && ids.includes(me.id)) {
      await backend.signOut().catch(() => {})
      useApp.getState().setMe(null)
      return
    }
    await useApp.getState().loadAll().catch(() => {})
  }

  async function deleteOne() {
    if (!target) return
    setBusy(true)
    try {
      await backend.adminDeleteMember(target.id)
      toast(t('adminMemberDeleted', { name: target.display_name }), 'success')
      const id = target.id
      setTarget(null)
      await afterDelete([id])
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function deleteBulk() {
    const ids = bulkList.map((r) => r.p.id)
    if (!ids.length) return
    setBusy(true)
    try {
      // others first, yourself last (you get signed out)
      const ordered = [...ids.filter((id) => id !== me?.id), ...ids.filter((id) => id === me?.id)]
      for (const id of ordered) await backend.adminDeleteMember(id)
      toast(t('adminBulkDone', { n: ids.length }), 'success')
      setBulkMs(null)
      await afterDelete(ids)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">{t('adminMembers')}</div>
          <div className="numeral mt-2 text-[2.6rem]">{String(rows.length).padStart(2, '0')}</div>
        </div>
        <span className="font-condensed text-[0.72rem] tracking-[0.12em] text-faint">
          {rows.filter((r) => r.inactive).length} · {t('adminInactive')}
        </span>
      </div>

      <ul className="surface divide-y divide-paper/[0.07] overflow-hidden">
        {rows.map((r) => {
          const self = r.p.id === me?.id
          return (
            <li key={r.p.id} className={`flex items-center gap-3 py-3 pl-4 pr-2 ${self ? 'bg-paper/[0.03]' : ''}`} data-testid={`admin-member-row-${r.p.id}`}>
              <Avatar profile={r.p} size={42} faded={r.inactive} ring={self} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[1.02rem] font-semibold">{r.p.display_name}</span>
                  <span className="numeral shrink-0 text-[0.8rem] text-faint">#{formatBib(bibs[r.p.id])}</span>
                  {self && <span className="shrink-0 rounded-full bg-paper px-2 py-0.5 font-condensed text-[0.6rem] tracking-[0.12em] text-ink-950">{t('adminSelf')}</span>}
                  {r.inactive && <span className="shrink-0 rounded-full border border-gold-400/40 px-2 py-0.5 font-condensed text-[0.6rem] tracking-[0.12em] text-gold-300">{t('adminInactive')}</span>}
                </div>
                <div className="mt-0.5 truncate font-serif text-[0.95rem] text-muted">
                  {r.last ? t('adminLastActive', { time: ago(r.last, now) }) : t('adminNeverActive')} · {t('adminJoined', { date: fmtDate(r.p.created_at) })}
                </div>
                <div className="mt-0.5 font-condensed text-[0.66rem] tracking-[0.1em] text-faint">{t('adminStats', { entries: r.entries, photos: r.photos })}</div>
              </div>
              <button className="icon-btn !h-12 !w-12 shrink-0 !border-transparent !bg-transparent text-race-400 hover:text-race-300" aria-label={t('adminDelete')} onClick={() => setTarget(r.p)} data-testid={`admin-delete-member-${r.p.id}`}>
                <Trash2 size={18} />
              </button>
            </li>
          )
        })}
      </ul>

      {/* bulk clean-up */}
      <div className="surface mt-4 p-4">
        <div className="flex items-center gap-2 font-condensed text-[0.85rem] tracking-[0.1em]">
          <UserX size={17} className="text-race-400" /> {t('adminBulkTitle')}
        </div>
        <p className="mt-1 font-serif text-[1rem] text-muted">{t('adminBulkHint')}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {THRESHOLDS.map((th) => {
            const n = stale(th.ms).length
            return (
              <button key={th.key} className="chip justify-center !min-h-12" onClick={() => setBulkMs(th.ms)} data-testid={`admin-bulk-${th.key}`}>
                {t(th.key)} <span className="numeral text-[0.95rem] text-race-400">{n}</span>
              </button>
            )
          })}
        </div>
      </div>

      <ConfirmDialog
        open={!!target}
        title={t('adminDeleteMemberTitle', { name: target?.display_name ?? '' })}
        confirmLabel={t('remove')}
        busy={busy}
        onConfirm={deleteOne}
        onClose={() => setTarget(null)}
        testId="admin-confirm-delete-member"
      >
        {t('adminDeleteMemberBody')}
        {target?.id === me?.id && <p className="mt-3 font-sans text-[0.95rem] not-italic font-semibold text-race-400">{t('adminDeleteSelfWarn')}</p>}
      </ConfirmDialog>

      <ConfirmDialog
        open={bulkMs != null}
        title={t('adminBulkTitle')}
        confirmLabel={bulkList.length ? t('adminBulkConfirm', { n: bulkList.length }) : t('close')}
        busy={busy}
        onConfirm={bulkList.length ? deleteBulk : () => setBulkMs(null)}
        onClose={() => setBulkMs(null)}
        testId="admin-confirm-bulk"
      >
        {bulkList.length ? (
          <>
            {t('adminDeleteMemberBody')}
            <ul className="mt-3 flex flex-wrap gap-2 font-sans not-italic">
              {bulkList.map((r) => (
                <li key={r.p.id} className="chip !min-h-10 !text-[0.85rem]">
                  <Avatar profile={r.p} size={22} /> {r.p.display_name}
                </li>
              ))}
            </ul>
            {bulkList.some((r) => r.p.id === me?.id) && <p className="mt-3 font-sans text-[0.95rem] not-italic font-semibold text-race-400">{t('adminDeleteSelfWarn')}</p>}
          </>
        ) : (
          t('adminBulkNone')
        )}
      </ConfirmDialog>
    </section>
  )
}
