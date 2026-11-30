import { useMemo, useState } from 'react'
import { Flame, Loader2 } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { BottomSheet } from '../BottomSheet'
import { Avatar } from '../Avatar'
import { DARE_PRESETS } from '../../lib/krampus'
import { bibNumbers, formatBib } from '../../lib/brand'
import { useDareSheet } from './useKrampusRole'
import { LOEWEN_DARE_PRESETS } from '../loewen/dares'

/** Krampus picks a victim + a punishment and sends it */
export function DareSheet() {
  const t = useT()
  const open = useDareSheet((s) => s.open)
  const setOpen = useDareSheet((s) => s.setOpen)
  const me = useApp((s) => s.me)
  const lang = useApp((s) => s.lang)
  const profiles = useApp((s) => s.profiles)
  const sendDare = useApp((s) => s.sendDare)
  const toast = useApp((s) => s.toast)
  const [victim, setVictim] = useState<string | null>(null)
  const [preset, setPreset] = useState<number | null>(null)
  const [custom, setCustom] = useState('')
  const [busy, setBusy] = useState(false)
  const bibs = useMemo(() => bibNumbers(profiles), [profiles])
  const others = Object.values(profiles).filter((p) => p.id !== me?.id)
  const muc = useApp((s) => s.edition) === 'muenchen'
  const bank = muc ? LOEWEN_DARE_PRESETS : DARE_PRESETS
  const presets = bank[lang] ?? bank.de
  const text = custom.trim() || (preset != null ? presets[preset] : '')

  const send = async () => {
    if (!victim || !text) return
    setBusy(true)
    try {
      await sendDare(victim, text.slice(0, 140))
      toast(t('krampusSent', { name: profiles[victim]?.display_name ?? '?' }), 'success')
      navigator.vibrate?.([60, 40, 120])
      setOpen(false)
      setVictim(null)
      setPreset(null)
      setCustom('')
    } catch (e) {
      const msg = String((e as Error)?.message ?? e)
      toast(/cooldown/i.test(msg) ? t('krampusCooldown') : t('error', { msg }), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} eyebrow={t('krampusYouAre')} title={t('krampusSendDare')} tall testId="dare-sheet">
      <p className="font-serif text-[1.1rem] text-paper-dim">{t('krampusYouAreLead')}</p>

      <div className="eyebrow mt-6">{t('krampusPickVictim')}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {others.map((p) => (
          <button key={p.id} onClick={() => setVictim(p.id)} className={`chip !min-h-12 !pl-1.5 ${victim === p.id ? 'chip-on' : ''}`} aria-pressed={victim === p.id}>
            <Avatar profile={p} size={34} ring={victim === p.id} />
            <span className="font-semibold">{p.display_name}</span>
            <span className="numeral text-[0.8rem] opacity-60">#{formatBib(bibs[p.id])}</span>
          </button>
        ))}
      </div>

      <div className="eyebrow mt-7">{t('krampusPickDare')}</div>
      <div className="mt-3 flex flex-col gap-2">
        {presets.map((d, i) => (
          <button
            key={i}
            onClick={() => {
              setPreset(i)
              setCustom('')
            }}
            aria-pressed={preset === i && !custom}
            className={`pressable flex min-h-12 items-center gap-3 rounded-2xl border px-4 py-2.5 text-left text-[0.98rem] ${
              preset === i && !custom ? 'border-race-500 bg-race-500/15 text-paper' : 'border-paper/10 bg-ink-850 text-paper-dim'
            }`}
          >
            <span className="numeral w-6 text-[0.8rem] text-race-400">{String(i + 1).padStart(2, '0')}</span>
            <span className="flex-1">{d}</span>
          </button>
        ))}
      </div>

      <label className="eyebrow mt-7 block" htmlFor="dare-custom">
        {t('krampusCustomDare')}
      </label>
      <textarea
        id="dare-custom"
        value={custom}
        maxLength={140}
        onChange={(e) => setCustom(e.target.value)}
        rows={2}
        className="input mt-3 !min-h-20 py-3"
      />

      <div className="sticky bottom-0 -mx-6 mt-4 bg-gradient-to-t from-ink-900 via-ink-900 to-transparent px-6 pb-2 pt-6">
        <button className="btn-primary w-full" disabled={!victim || !text || busy} onClick={send} data-testid="dare-send">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Flame size={18} />} {t('krampusSend')}
        </button>
      </div>
    </BottomSheet>
  )
}
