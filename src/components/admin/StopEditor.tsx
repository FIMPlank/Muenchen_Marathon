import { useEffect, useState } from 'react'
import { Crosshair, Loader2, MapPin } from 'lucide-react'
import { BottomSheet } from '../BottomSheet'
import { LocationPicker } from './LocationPicker'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { backend } from '../../lib/backend'
import type { Stop, StopKind } from '../../lib/backend/types'

const MARIENPLATZ = { lat: 48.1373, lng: 11.5755 }

/** Add (stop = null) or edit a checkpoint. */
export function StopEditor({ open, stop, onClose }: { open: boolean; stop: Stop | null; onClose: () => void }) {
  const t = useT()
  const myPosition = useApp((s) => s.myPosition)
  const toast = useApp((s) => s.toast)
  const [name, setName] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [radius, setRadius] = useState(75)
  const [pos, setPos] = useState(MARIENPLATZ)
  const [busy, setBusy] = useState(false)
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const [kind, setKind] = useState<StopKind>('checkpoint')
  const [day, setDay] = useState<number | null>(null)
  const [foot, setFoot] = useState<{ lat: number; lng: number } | null>(null)
  const [footPick, setFootPick] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(stop?.name ?? '')
    setSubtitle(stop?.subtitle ?? '')
    setRadius(stop?.radius_m ?? 75)
    setKind(stop?.kind ?? 'checkpoint')
    setDay(stop?.day ?? null)
    setFoot(stop?.foot_lat != null && stop?.foot_lng != null ? { lat: stop.foot_lat, lng: stop.foot_lng } : null)
    setFootPick(false)
    setPos(stop ? { lat: stop.lat, lng: stop.lng } : myPosition ? { lat: myPosition.lat, lng: myPosition.lng } : useApp.getState().edition === 'costablanca' ? { lat: 38.8408, lng: 0.1057 } : MARIENPLATZ)
  }, [open, stop]) // eslint-disable-line react-hooks/exhaustive-deps

  const valid = name.trim().length > 0 && Number.isFinite(pos.lat) && Number.isFinite(pos.lng) && Math.abs(pos.lat) <= 90 && Math.abs(pos.lng) <= 180

  async function save() {
    if (!valid) return
    setBusy(true)
    try {
      await backend.adminUpsertStop(stop?.id ?? null, { name: name.trim(), subtitle: subtitle.trim() || null, lat: pos.lat, lng: pos.lng, radius_m: radius, ...(cbc ? { kind, day, foot_lat: kind === 'summit' && foot ? foot.lat : null, foot_lng: kind === 'summit' && foot ? foot.lng : null } : {}) })
      await useApp.getState().loadAll().catch(() => {})
      toast(t('adminStopSaved'), 'success')
      onClose()
    } catch (e) {
      toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const num = (v: string, fallback: number) => {
    const n = parseFloat(v.replace(',', '.'))
    return Number.isFinite(n) ? n : fallback
  }

  return (
    <BottomSheet open={open} onClose={onClose} tall eyebrow={stop ? `CP ${String(stop.order).padStart(2, '0')}` : t('adminMarkets')} title={stop ? t('adminEditStop') : t('adminAddStop')}>
      <div className="space-y-5 pb-3">
        <label className="block">
          <span className="eyebrow mb-2 block">{t('adminName')}</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Sendlinger Tor" maxLength={60} data-testid="admin-stop-name" />
        </label>
        <label className="block">
          <span className="eyebrow mb-2 block">{t('adminSubtitle')}</span>
          <input className="input" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Weihnachtsmarkt …" maxLength={80} />
        </label>

        {cbc && (
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="eyebrow mb-2 block">{t('cbcGameAdminKind')}</span>
              <select className="input" value={kind} onChange={(e) => setKind(e.target.value as StopKind)} data-testid="admin-stop-kind">
                <option value="checkpoint">{t('cbcGameKindCheckpoint')}</option>
                <option value="cafe">{t('cbcGameKindCafe')}</option>
                <option value="summit">{t('cbcGameKindSummit')}</option>
                <option value="finish">{t('cbcGameKindFinish')}</option>
              </select>
            </label>
            <label className="block">
              <span className="eyebrow mb-2 block">{t('cbcGameAdminDay')}</span>
              <select className="input" value={day ?? ''} onChange={(e) => setDay(e.target.value ? Number(e.target.value) : null)} data-testid="admin-stop-day">
                <option value="">{t('cbcGameAdminNoDay')}</option>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>{t('cbcGameStage', { n: d })}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="eyebrow flex items-center gap-1.5">
              <MapPin size={13} /> {t('adminLocation')}
            </span>
            {myPosition && (
              <button type="button" className="pressable flex min-h-10 items-center gap-1.5 rounded-full border border-sky-400/40 px-3 font-condensed text-[0.7rem] tracking-[0.1em] text-sky-300" onClick={() => setPos({ lat: +myPosition.lat.toFixed(6), lng: +myPosition.lng.toFixed(6) })}>
                <Crosshair size={14} /> {t('adminUseMyPos')}
              </button>
            )}
          </div>
          {open && <LocationPicker value={pos} radius={radius} onChange={setPos} />}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label>
              <span className="eyebrow mb-1.5 block">{t('adminLat')}</span>
              <input className="input tnum !min-h-12" inputMode="decimal" value={pos.lat} onChange={(e) => setPos((p) => ({ ...p, lat: num(e.target.value, p.lat) }))} />
            </label>
            <label>
              <span className="eyebrow mb-1.5 block">{t('adminLng')}</span>
              <input className="input tnum !min-h-12" inputMode="decimal" value={pos.lng} onChange={(e) => setPos((p) => ({ ...p, lng: num(e.target.value, p.lng) }))} />
            </label>
          </div>
        </div>

        {cbc && kind === 'summit' && (
          <div data-testid="admin-foot">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="eyebrow flex items-center gap-1.5">
                <MapPin size={13} /> {t('cbcGameAdminFoot')}
              </span>
              <button type="button" className="pressable min-h-10 rounded-full border border-sky-400/40 px-3 font-condensed text-[0.7rem] tracking-[0.1em] text-sky-300" onClick={() => { setFoot(foot ?? { lat: +pos.lat.toFixed(6), lng: +pos.lng.toFixed(6) }); setFootPick(true) }} data-testid="admin-foot-set">
                {foot ? t('cbcGameAdminFootMove') : t('cbcGameAdminFootSet')}
              </button>
            </div>
            <p className="mb-2 font-serif text-[0.95rem] text-muted">{t('cbcGameAdminFootHint')}</p>
            {foot && footPick && open && <LocationPicker value={foot} radius={60} onChange={setFoot} />}
            {foot && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <input className="input tnum !min-h-12" inputMode="decimal" value={foot.lat} onChange={(e) => setFoot((p) => ({ lat: num(e.target.value, p?.lat ?? 0), lng: p?.lng ?? 0 }))} aria-label={t('adminLat')} />
                <input className="input tnum !min-h-12" inputMode="decimal" value={foot.lng} onChange={(e) => setFoot((p) => ({ lat: p?.lat ?? 0, lng: num(e.target.value, p?.lng ?? 0) }))} aria-label={t('adminLng')} />
              </div>
            )}
          </div>
        )}

        <label className="block">
          <span className="mb-2 flex items-baseline justify-between">
            <span className="eyebrow">{t('adminRadius')}</span>
            <span className="numeral text-[1.4rem] text-sky-400">
              {radius}
              <span className="ml-1 text-[0.6em] text-faint">m</span>
            </span>
          </span>
          <input type="range" min={25} max={300} step={5} value={radius} onChange={(e) => setRadius(+e.target.value)} className="h-11 w-full accent-[#3e9bf7]" />
        </label>

        <button className="btn-primary w-full" onClick={save} disabled={!valid || busy} data-testid="admin-save-stop">
          {busy && <Loader2 size={18} className="animate-spin" />}
          {t('save')}
        </button>
      </div>
    </BottomSheet>
  )
}
