import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { backend } from '../../lib/backend'
import type { Edition } from '../../lib/backend/types'
import { ConfirmDialog } from './ConfirmDialog'

const EDITIONS: Edition[] = ['christkindl', 'muenchen', 'costablanca']
const EMPTY: Record<Edition, string> = { christkindl: '', muenchen: '', costablanca: '' }

/** Admin: switch the active edition for the whole group + edit each edition's join code. */
export function EditionAdmin() {
  const t = useT()
  const edition = useApp((s) => s.edition)
  const toast = useApp((s) => s.toast)
  const [pending, setPending] = useState<Edition | null>(null)
  const [busy, setBusy] = useState(false)
  const [codes, setCodes] = useState<Record<Edition, string>>(EMPTY)
  const [saved, setSaved] = useState<Record<Edition, string>>(EMPTY)

  const name = (e: Edition) => t(e === 'muenchen' ? 'adminEditionMuenchen' : e === 'costablanca' ? 'cbcGameAdminEdition' : 'adminEditionChristkindl')
  const fail = (e: unknown) => toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')

  useEffect(() => {
    let alive = true
    backend
      .adminGetGroupCodes()
      .then((c) => {
        if (!alive) return
        const v = { christkindl: c.christkindl ?? '', muenchen: c.muenchen ?? '', costablanca: c.costablanca ?? '' }
        setCodes(v)
        setSaved(v)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  async function confirmSwitch() {
    if (!pending) return
    setBusy(true)
    try {
      await backend.adminSetEdition(pending)
      await useApp.getState().loadAll().catch(() => {})
      if (useApp.getState().edition !== pending) useApp.setState({ edition: pending })
      toast(t('adminEditionSwitched', { name: name(pending) }), 'success')
      setPending(null)
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  async function saveCodes() {
    setBusy(true)
    try {
      for (const e of EDITIONS) {
        const v = codes[e].trim()
        if (v && v !== saved[e]) await backend.adminSetGroupCode(e, v)
      }
      setSaved({ ...codes })
      toast(t('adminEditionCodesSaved'), 'success', { ttl: 1800 })
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }
  const dirty = EDITIONS.some((e) => codes[e].trim() && codes[e].trim() !== saved[e])

  return (
    <section data-testid="admin-edition" className="space-y-5">
      <div>
        <div className="eyebrow">{t('adminEditionTitle')}</div>
        <p className="mt-2 font-serif text-[1.05rem] leading-snug text-muted">{t('adminEditionLead')}</p>
      </div>
      <div className="grid grid-cols-1 gap-1 rounded-3xl border border-paper/15 p-1 sm:grid-cols-3 sm:rounded-full" role="group">
        {EDITIONS.map((e) => (
          <button
            key={e}
            data-testid={`admin-edition-${e}`}
            aria-pressed={edition === e}
            onClick={() => edition !== e && setPending(e)}
            className={`pressable flex min-h-12 items-center justify-center gap-2 rounded-full px-4 font-condensed text-[0.85rem] tracking-[0.12em] ${edition === e ? 'bg-paper text-ink-950' : 'text-muted'}`}
          >
            {edition === e && <Check size={16} strokeWidth={3} />}
            {name(e)}
          </button>
        ))}
      </div>

      <div className="surface-raised space-y-3 p-4">
        <div className="eyebrow">{t('adminEditionCodes')}</div>
        <p className="font-serif text-[0.98rem] text-muted">{t('adminEditionCodesLead')}</p>
        {EDITIONS.map((e) => (
          <label key={e} className="block">
            <span className="mb-1 block font-condensed text-[0.7rem] tracking-[0.14em] text-faint">{name(e)}</span>
            <input
              data-testid={`admin-code-${e}`}
              className="input"
              value={codes[e]}
              onChange={(ev) => setCodes((c) => ({ ...c, [e]: ev.target.value }))}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>
        ))}
        <button data-testid="admin-save-codes" className={`${dirty ? 'btn-primary' : 'btn-outline'} w-full`} disabled={!dirty || busy} onClick={saveCodes}>
          {t('adminEditionSaveCodes')}
        </button>
      </div>

      <ConfirmDialog
        open={!!pending}
        title={pending ? t('adminEditionConfirmTitle', { name: name(pending) }) : ''}
        confirmLabel={t('adminEditionConfirm')}
        busy={busy}
        onConfirm={confirmSwitch}
        onClose={() => setPending(null)}
        testId="admin-edition-confirm"
      >
        {t('adminEditionConfirmBody')}
      </ConfirmDialog>
    </section>
  )
}
