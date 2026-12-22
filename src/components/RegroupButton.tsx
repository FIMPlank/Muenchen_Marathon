import { useEffect, useState } from 'react'
import { Siren } from 'lucide-react'
import { useApp } from '../store/appStore'
import { backend } from '../lib/backend'
import { useT } from '../i18n'
import { RideAlerts } from './safety/RideAlerts'

const ARM_MS = 3000

/** SOS · "I'm lost": first tap arms (3 s, countdown ring), second tap broadcasts my position to everyone */
export function RegroupButton({ className = '' }: { className?: string }) {
  const t = useT()
  const [armed, setArmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const cbc = useApp((s) => s.edition) === 'costablanca'

  useEffect(() => {
    if (!armed) return
    const id = setTimeout(() => setArmed(false), ARM_MS)
    return () => clearTimeout(id)
  }, [armed])

  async function onTap() {
    const s = useApp.getState()
    if (!s.myPosition) {
      s.toast(t('regroupNeedsPosition'), 'error')
      return
    }
    if (!armed) {
      setArmed(true)
      navigator.vibrate?.(50)
      return
    }
    setArmed(false)
    setBusy(true)
    navigator.vibrate?.([80, 60, 80])
    try {
      const p = s.myPosition
      await backend.upsertLocation({ lat: p.lat, lng: p.lng, accuracy: Math.round(p.accuracy), regroup: true })
      s.toast(t('regroupSent'), 'success')
    } catch (e) {
      s.toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const R = 22
  const C = 2 * Math.PI * R
  const sos = (
    <button
      data-testid="btn-regroup"
      onClick={onTap}
      disabled={busy}
      aria-label={t('regroup')}
      className={`relative flex h-[60px] items-center overflow-hidden rounded-full bg-race-500 text-white ring-2 ring-paper/90 transition-[width,box-shadow,background-color] duration-300 ease-[var(--ease-out-expo)] hover:bg-race-400 active:scale-95 disabled:opacity-60 ${
        armed ? 'w-[min(292px,calc(100vw-24px))] shadow-[0_0_0_7px_rgba(255,61,46,.22),0_18px_36px_-12px_rgba(255,61,46,.95)]' : 'w-[60px] shadow-[0_16px_32px_-12px_rgba(255,61,46,.9)]'
      } ${className}`}
    >
      <span className="relative flex h-[60px] w-[60px] shrink-0 flex-col items-center justify-center gap-0.5">
        {armed && (
          <svg className="absolute inset-[5px]" viewBox="0 0 50 50" aria-hidden>
            <circle cx="25" cy="25" r={R} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="2.5" />
            <circle
              cx="25"
              cy="25"
              r={R}
              fill="none"
              stroke="#fff"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={C}
              transform="rotate(-90 25 25)"
              style={{ animation: `cmm-countdown ${ARM_MS}ms linear forwards` }}
            />
          </svg>
        )}
        <Siren size={armed ? 22 : 20} strokeWidth={2.3} className={armed ? 'animate-pulse' : ''} />
        {!armed && <span className="font-condensed text-[0.6rem] leading-none tracking-[0.16em]">SOS</span>}
      </span>
      <span className={`min-w-0 pr-5 text-left leading-tight transition-opacity duration-200 ${armed ? 'opacity-100' : 'opacity-0'}`}>
        <span className="block truncate font-condensed text-[0.92rem] tracking-[0.06em]">{t('regroupConfirm')}</span>
        <span className="block truncate font-serif text-[0.9rem] text-white/85">{t('regroup')}</span>
      </span>
      <style>{`@keyframes cmm-countdown { from { stroke-dashoffset: 0 } to { stroke-dashoffset: ${C} } }`}</style>
    </button>
  )
  if (!cbc) return sos
  return (
    <div className="flex items-center gap-2">
      {sos}
      {!armed && <RideAlerts />}
    </div>
  )
}
