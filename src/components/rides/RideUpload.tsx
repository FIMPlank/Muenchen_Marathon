import { useMemo, useRef, useState } from 'react'
import { FileUp, HelpCircle, Loader2, Trash2 } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { uuid } from '../../lib/geo'
import { parseGpx, rideStats, timeClimb, type GpxPoint } from '../../lib/gpx'
import { DAYS, deleteRide, fmtDuration, fmtKm, uploadRide } from './api'

interface Parsed {
  file: File
  points: GpxPoint[]
  stats: ReturnType<typeof rideStats>
}

/** Costa Blanca: upload a GPX/TCX ride (no props). */
export function RideUpload() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const stops = useApp((s) => s.stops)
  const rides = useApp((s) => s.rides)
  const me = useApp((s) => s.me)
  const fileRef = useRef<HTMLInputElement>(null)
  const [parsed, setParsed] = useState<Parsed | null>(null)
  const [link, setLink] = useState('')
  const [day, setDay] = useState(1)
  const [busy, setBusy] = useState(false)

  const summits = useMemo(() => stops.filter((s) => s.kind === 'summit' && s.foot_lat != null && s.foot_lng != null), [stops])
  const climbs = useMemo(() => {
    if (!parsed) return []
    return summits.flatMap((s) => {
      const sec = timeClimb(parsed.points, { lat: s.foot_lat!, lng: s.foot_lng! }, s, Math.max(60, Math.min(s.radius_m || 60, 150)))
      return sec != null ? [{ stop_id: s.id, name: s.name, seconds: sec }] : []
    })
  }, [parsed, summits])

  const mine = Object.values(rides)
    .filter((r) => r.user_id === me?.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))

  async function pick(file: File | undefined) {
    if (!file) return
    try {
      const { points } = parseGpx(await file.text())
      const stats = rideStats(points)
      setParsed({ file, points, stats })
    } catch {
      setParsed(null)
      toast(t('rideParseError'), 'error')
    }
  }

  async function save() {
    if (!parsed || busy) return
    setBusy(true)
    try {
      await uploadRide({
        id: uuid(),
        day,
        distance_m: parsed.stats.distance_m,
        elevation_gain_m: parsed.stats.elevation_gain_m,
        moving_time_s: parsed.stats.moving_time_s,
        started_at: parsed.stats.started_at,
        climbs: climbs.map((c) => ({ stop_id: c.stop_id, seconds: c.seconds })),
        source_url: link.trim() || null,
        gpx: parsed.file,
      })
      toast(t('rideSaved'), 'success')
      setParsed(null)
      setLink('')
      if (fileRef.current) fileRef.current.value = ''
    } catch (e) {
      toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="chrome rounded-[1.5rem] p-4" data-testid="ride-upload">
      <h3 className="font-display text-[1.3rem]">{t('rideTitle')}</h3>
      <p className="mt-1 font-serif text-[0.95rem] text-muted">{t('rideLead')}</p>

      <input ref={fileRef} type="file" accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" className="sr-only" data-testid="ride-file" onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" className="pressable mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-paper/20 px-4 font-condensed text-[0.8rem] tracking-[0.1em]" onClick={() => fileRef.current?.click()}>
        <FileUp size={16} /> {parsed ? `${t('rideFileChange')} · ${parsed.file.name}` : t('rideFile')}
      </button>

      {parsed && (
        <div className="mt-4 space-y-4" data-testid="ride-preview">
          <div className="grid grid-cols-3 divide-x divide-paper/10 border-y border-paper/10 py-3">
            <Stat value={fmtKm(parsed.stats.distance_m)} unit="km" label={t('rideStatKm')} />
            <Stat value={String(parsed.stats.elevation_gain_m)} unit="m" label={t('rideStatHm')} />
            <Stat value={parsed.stats.moving_time_s ? fmtDuration(parsed.stats.moving_time_s) : '—'} label={t('rideStatTime')} />
          </div>

          {summits.length > 0 && (
            <div>
              <span className="eyebrow mb-1.5 block">{t('rideClimbs')}</span>
              {climbs.length ? (
                <ul className="space-y-1">
                  {climbs.map((c) => (
                    <li key={c.stop_id} className="flex justify-between gap-3 text-[0.95rem]">
                      <span className="truncate">{c.name}</span>
                      <b className="numeral text-gold-400">{fmtDuration(c.seconds)}</b>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="font-serif text-[0.95rem] text-muted">{t('rideClimbNone')}</p>
              )}
            </div>
          )}

          <div>
            <span className="eyebrow mb-1.5 block">{t('rideDay')}</span>
            <div className="flex flex-wrap gap-1.5">
              {DAYS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDay(d)}
                  data-testid={`ride-day-${d}`}
                  className={`numeral h-11 w-11 rounded-full border text-[1rem] ${d === day ? 'border-race-500 bg-race-500 text-white' : 'border-paper/20 text-paper-dim'}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="eyebrow mb-1.5 block">{t('rideLink')}</span>
            <input className="input" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder={t('rideLinkPh')} maxLength={300} data-testid="ride-link" />
          </label>

          <button className="btn-primary w-full" onClick={save} disabled={busy} data-testid="ride-save">
            {busy && <Loader2 size={16} className="animate-spin" />} {t('rideSave')}
          </button>
        </div>
      )}

      <details className="mt-4 text-[0.9rem] text-muted">
        <summary className="flex cursor-pointer items-center gap-1.5 font-condensed text-[0.72rem] tracking-[0.1em] text-paper-dim">
          <HelpCircle size={14} /> {t('rideHelpTitle')}
        </summary>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 font-serif">
          <li>{t('rideHelpGarmin')}</li>
          <li>{t('rideHelpStrava')}</li>
          <li>{t('rideHelpKomoot')}</li>
        </ul>
      </details>

      <div className="mt-5 border-t border-paper/10 pt-3">
        <span className="eyebrow mb-2 block">{t('rideMine')}</span>
        {mine.length === 0 ? (
          <p className="font-serif text-[0.95rem] text-muted">{t('rideNone')}</p>
        ) : (
          <ul className="space-y-2" data-testid="ride-list">
            {mine.map((r) => (
              <li key={r.id} className="flex items-center gap-3 text-[0.95rem]">
                <span className="numeral w-14 shrink-0 text-race-400">{t('routeStage', { n: r.day })}</span>
                <span className="tnum min-w-0 flex-1 truncate">
                  {fmtKm(r.distance_m)} km · {Math.round(r.elevation_gain_m)} m{r.moving_time_s ? ` · ${fmtDuration(r.moving_time_s)}` : ''}
                </span>
                {r.source_url && /^https?:\/\//.test(r.source_url) && (
                  <a className="text-sky-300 underline" href={r.source_url} target="_blank" rel="noreferrer noopener">
                    {t('rideOpenLink')}
                  </a>
                )}
                <button
                  type="button"
                  className="pressable p-2 text-faint"
                  aria-label={t('rideDelete')}
                  onClick={() => deleteRide(r.id).then(() => toast(t('rideDeleted'), 'info'), (e) => toast(t('error', { msg: String(e?.message ?? e) }), 'error'))}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function Stat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <div className="min-w-0 px-3 first:pl-0">
      <div className="numeral truncate text-[1.4rem]">
        {value}
        {unit && <span className="ml-1 text-[0.55em] tracking-normal text-faint">{unit}</span>}
      </div>
      <div className="eyebrow mt-1 truncate !text-[0.58rem]">{label}</div>
    </div>
  )
}
