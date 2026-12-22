import { useEffect, useState } from 'react'
import { Clock, Wrench } from 'lucide-react'
import { useApp } from '../../store/appStore'
import { backend } from '../../lib/backend'
import { useT } from '../../i18n'
import type { LocationAlert } from '../../lib/backend/types'

/** Costa Blanca: "Platten!" / "Warten!" – two big buttons next to SOS. Tap once to arm, tap again to send. */
export function RideAlerts() {
  return (
    <div className="flex items-center gap-2" data-testid="ride-alerts">
      <AlertButton kind="flat" />
      <AlertButton kind="wait" />
    </div>
  )
}

function AlertButton({ kind }: { kind: Extract<LocationAlert, 'flat' | 'wait'> }) {
  const t = useT()
  const [armed, setArmed] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!armed) return
    const id = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(id)
  }, [armed])

  async function onTap() {
    const s = useApp.getState()
    if (!s.myPosition) return s.toast(t('regroupNeedsPosition'), 'error')
    if (!armed) {
      setArmed(true)
      navigator.vibrate?.(40)
      return
    }
    setArmed(false)
    setBusy(true)
    navigator.vibrate?.([80, 60, 80])
    try {
      const p = s.myPosition
      await backend.upsertLocation({ lat: p.lat, lng: p.lng, accuracy: Math.round(p.accuracy), regroup: true, alert: kind })
      s.toast(t(kind === 'flat' ? 'cbcGameFlatSent' : 'cbcGameWaitSent'), 'success')
    } catch (e) {
      s.toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }
  const Icon = kind === 'flat' ? Wrench : Clock
  return (
    <button
      data-testid={`btn-alert-${kind}`}
      onClick={onTap}
      disabled={busy}
      className={`pressable flex h-[60px] items-center gap-2 rounded-full px-4 font-condensed text-[0.9rem] tracking-[0.06em] text-white ring-2 ring-paper/90 transition-colors disabled:opacity-60 ${
        armed ? 'bg-race-500 shadow-[0_0_0_6px_rgba(255,61,46,.22)]' : kind === 'flat' ? 'bg-gold-600' : 'bg-sky-600'
      }`}
    >
      <Icon size={20} strokeWidth={2.3} className={armed ? 'animate-pulse' : ''} />
      <span className="whitespace-nowrap">{armed ? t('cbcGameSure') : t(kind === 'flat' ? 'cbcGameFlat' : 'cbcGameWait')}</span>
    </button>
  )
}
