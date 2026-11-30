import { useState } from 'react'
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { backend } from '../../lib/backend'
import type { Stop } from '../../lib/backend/types'
import { StopEditor } from './StopEditor'
import { ConfirmDialog } from './ConfirmDialog'

/** Ordered checkpoint list: reorder, edit, delete, add. */
export function StopsAdmin() {
  const t = useT()
  const stops = useApp((s) => s.stops)
  const toast = useApp((s) => s.toast)
  const sorted = [...stops].sort((a, b) => a.order - b.order)
  const [editing, setEditing] = useState<Stop | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [deleting, setDeleting] = useState<Stop | null>(null)
  const [busy, setBusy] = useState(false)

  const fail = (e: unknown) => toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')

  async function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= sorted.length || busy) return
    const ids = sorted.map((s) => s.id)
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
    navigator.vibrate?.(8)
    setBusy(true)
    try {
      await backend.adminReorderStops(ids)
      await useApp.getState().loadAll().catch(() => {})
      toast(t('adminOrderSaved'), 'success', { ttl: 1600 })
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete() {
    if (!deleting) return
    setBusy(true)
    try {
      await backend.adminDeleteStop(deleting.id)
      await useApp.getState().loadAll().catch(() => {})
      toast(t('adminStopDeleted'), 'success')
      setDeleting(null)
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
          <div className="eyebrow">{t('adminMarkets')}</div>
          <div className="numeral mt-2 text-[2.6rem]">{String(sorted.length).padStart(2, '0')}</div>
        </div>
        <button
          className="btn-primary"
          data-testid="admin-add-stop"
          onClick={() => {
            setEditing(null)
            setEditorOpen(true)
          }}
        >
          <Plus size={19} strokeWidth={2.6} /> {t('adminAddStop')}
        </button>
      </div>

      <ol className="surface divide-y divide-paper/[0.07] overflow-hidden">
        {sorted.map((s, i) => {
          const last = i === sorted.length - 1
          return (
            <li key={s.id} className="flex items-center gap-3 py-2.5 pl-4 pr-2" data-testid={`admin-stop-row-${s.id}`}>
              <span className={`numeral w-9 shrink-0 text-[1.5rem] ${last ? 'text-race-500' : 'text-paper-dim'}`}>{String(i + 1).padStart(2, '0')}</span>
              <button
                className="min-w-0 flex-1 py-1 text-left"
                onClick={() => {
                  setEditing(s)
                  setEditorOpen(true)
                }}
              >
                <div className="truncate text-[1.02rem] font-semibold">{s.name}</div>
                <div className="truncate font-serif text-[0.98rem] text-muted">
                  {s.subtitle || '—'} · <span className="tnum font-sans text-[0.8rem] not-italic text-faint">{s.radius_m} m</span>
                </div>
              </button>
              <div className="flex shrink-0 items-center gap-1">
                <div className="flex flex-col">
                  <button className="pressable flex h-7 w-11 items-center justify-center rounded-t-xl text-muted hover:text-paper disabled:opacity-25" onClick={() => move(i, -1)} disabled={i === 0 || busy} aria-label={t('adminMoveUp')}>
                    <ChevronUp size={20} />
                  </button>
                  <button className="pressable flex h-7 w-11 items-center justify-center rounded-b-xl text-muted hover:text-paper disabled:opacity-25" onClick={() => move(i, 1)} disabled={last || busy} aria-label={t('adminMoveDown')}>
                    <ChevronDown size={20} />
                  </button>
                </div>
                <button
                  className="icon-btn !hidden !h-12 !w-12 !border-transparent !bg-transparent text-muted hover:text-paper sm:!inline-flex"
                  aria-label={t('adminEdit')}
                  onClick={() => {
                    setEditing(s)
                    setEditorOpen(true)
                  }}
                >
                  <Pencil size={18} />
                </button>
                <button className="icon-btn !h-12 !w-12 !border-transparent !bg-transparent text-race-400 hover:text-race-300" aria-label={t('adminDelete')} onClick={() => setDeleting(s)} data-testid={`admin-delete-stop-${s.id}`}>
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          )
        })}
      </ol>

      <StopEditor open={editorOpen} stop={editing} onClose={() => setEditorOpen(false)} />
      <ConfirmDialog
        open={!!deleting}
        title={t('adminDeleteStopTitle', { name: deleting?.name ?? '' })}
        confirmLabel={t('adminDelete')}
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
        testId="admin-confirm-delete-stop"
      >
        {t('adminDeleteStopBody')}
      </ConfirmDialog>
    </section>
  )
}
