import { useMemo, useState } from 'react'
import { Pencil } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { backend } from '../lib/backend'
import { SectionHeader } from '../components/ui/SectionHeader'
import { MarkdownBlocks, parseMarkdown } from '../components/info/Markdown'

/** Costa Blanca Classic "Basislager": editable info text (flight, stay, bike rental …) under a poster header. */
export function InfoScreen() {
  const t = useT()
  const info = useApp((s) => s.info)
  const toast = useApp((s) => s.toast)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const text = info.trim() ? info : t('cbcInfoDefault')
  const sections = useMemo(() => parseMarkdown(text), [text])

  async function save() {
    setBusy(true)
    try {
      const st = useApp.getState() as unknown as { adminSetInfo?: (s: string) => Promise<void> }
      if (typeof st.adminSetInfo === 'function') await st.adminSetInfo(draft)
      else {
        await backend.adminSetInfo(draft)
        useApp.setState({ info: draft })
        await useApp.getState().loadAll()
      }
      toast(t('cbcInfoSaved'), 'success')
      setEditing(false)
    } catch (e) {
      toast(t('error', { msg: (e as Error)?.message ?? String(e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="px-4 pb-10 pt-4 md:px-0 md:pt-6" data-testid="info-screen">
      <div className="cbc-poster-head relative overflow-hidden px-5 pb-6 pt-6 md:px-8 md:pb-8 md:pt-8">
        <span aria-hidden className="cbc-rays" />
        <SectionHeader as="h1" index="06" kicker={t('cbcInfoKicker')} title={t('cbcInfoTitle')} lead={t('cbcInfoLead')} className="relative" />
        <div className="relative mt-5 flex h-[10px] flex-col gap-[2px]" aria-hidden>
          <span className="block h-1 bg-[#c8281e]" />
          <span className="block h-1 bg-[#f6c945]" />
        </div>
      </div>

      {editing ? (
        <div className="mt-6 space-y-3">
          <label htmlFor="info-text" className="eyebrow block">{t('cbcInfoHint')}</label>
          <textarea
            id="info-text"
            data-testid="info-textarea"
            className="input !min-h-[22rem] w-full resize-y !py-3 font-mono text-[0.95rem] leading-relaxed"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="flex gap-3">
            <button className="btn-primary flex-1" disabled={busy} onClick={save} data-testid="info-save">{t('save')}</button>
            <button className="btn-outline" disabled={busy} onClick={() => setEditing(false)}>{t('cancel')}</button>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:gap-5" data-testid="info-body">
            {sections.map((s, i) => (
              <section key={i} className="surface-raised stagger p-5" style={{ ['--i' as string]: i }}>
                {s.title && (
                  <h2 className="mb-3 flex items-baseline gap-3 font-display text-[1.35rem] leading-none">
                    <span className="numeral text-[0.85rem] text-race-500">{String(i + 1).padStart(2, '0')}</span>
                    {s.title}
                  </h2>
                )}
                <MarkdownBlocks blocks={s.blocks} />
              </section>
            ))}
          </div>
          <div className="mt-6 flex justify-center">
            <button
              className="btn-outline !h-12 !px-5"
              data-testid="info-edit"
              onClick={() => {
                setDraft(text)
                setEditing(true)
              }}
            >
              <Pencil size={16} /> {t('cbcInfoEdit')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
