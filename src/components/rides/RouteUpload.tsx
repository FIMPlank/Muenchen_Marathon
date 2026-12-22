import { useRef, useState } from 'react'
import { FileUp, Loader2, Trash2 } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { parseGpx, rideStats, simplify, toTuples } from '../../lib/gpx'
import { DAYS, deleteRoute, fmtKm, upsertRoute } from './api'

/** Admin (Costa Blanca): upload / replace the route of a stage day (no props). */
export function RouteUpload() {
  const t = useT()
  const toast = useApp((s) => s.toast)
  const routes = useApp((s) => s.routes)
  const fileRef = useRef<HTMLInputElement>(null)
  const [day, setDay] = useState(1)
  const [name, setName] = useState('')
  const [link, setLink] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [data, setData] = useState<ReturnType<typeof read> | null>(null)
  const [busy, setBusy] = useState(false)

  function read(text: string) {
    const parsed = parseGpx(text)
    const st = rideStats(parsed.points)
    return { name: parsed.name, st, pts: toTuples(simplify(parsed.points, 1500)) }
  }

  async function pick(file: File | undefined) {
    if (!file) return
    try {
      const d = read(await file.text())
      setData(d)
      setFileName(file.name)
      if (!name.trim() && d.name) setName(d.name.slice(0, 60))
    } catch {
      setData(null)
      setFileName(null)
      toast(t('rideParseError'), 'error')
    }
  }

  async function save() {
    if (!data || busy) return
    setBusy(true)
    try {
      const existing = Object.values(routes).find((r) => r.day === day)
      await upsertRoute({
        id: existing?.id,
        day,
        name: name.trim() || t('routeStage', { n: day }),
        source_url: link.trim() || null,
        distance_m: data.st.distance_m,
        elevation_gain_m: data.st.elevation_gain_m,
        points: data.pts,
      })
      toast(t('routeSaved'), 'success')
      setData(null)
      setFileName(null)
      setName('')
      setLink('')
      if (fileRef.current) fileRef.current.value = ''
    } catch (e) {
      toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const list = Object.values(routes).sort((a, b) => a.day - b.day)

  return (
    <section className="space-y-4" data-testid="route-upload">
      <div>
        <h3 className="font-display text-[1.3rem]">{t('routeAdminTitle')}</h3>
        <p className="mt-1 font-serif text-[0.95rem] text-muted">{t('routeLead')}</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {DAYS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDay(d)}
            data-testid={`route-day-${d}`}
            className={`numeral h-11 w-11 rounded-full border text-[1rem] ${d === day ? 'border-race-500 bg-race-500 text-white' : 'border-paper/20 text-paper-dim'}`}
          >
            {d}
          </button>
        ))}
      </div>

      <input ref={fileRef} type="file" accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml" className="sr-only" data-testid="route-file" onChange={(e) => pick(e.target.files?.[0])} />
      <button type="button" className="pressable flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-paper/20 px-4 font-condensed text-[0.8rem] tracking-[0.1em]" onClick={() => fileRef.current?.click()}>
        <FileUp size={16} /> {fileName ?? t('rideFile')}
      </button>
      {data && (
        <p className="tnum text-[0.95rem] text-paper-dim" data-testid="route-preview">
          {fmtKm(data.st.distance_m)} km · {data.st.elevation_gain_m} m · {data.pts.length} pts
        </p>
      )}

      <label className="block">
        <span className="eyebrow mb-1.5 block">{t('routeName')}</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('routeNamePh')} maxLength={60} data-testid="route-name" />
      </label>
      <label className="block">
        <span className="eyebrow mb-1.5 block">{t('routeLink')}</span>
        <input className="input" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder={t('rideLinkPh')} maxLength={300} data-testid="route-link" />
      </label>
      <button className="btn-primary w-full" disabled={!data || busy} onClick={save} data-testid="route-save">
        {busy && <Loader2 size={16} className="animate-spin" />} {t('routeSave')}
      </button>

      {list.length === 0 ? (
        <p className="font-serif text-[0.95rem] text-muted">{t('routeNone')}</p>
      ) : (
        <ul className="divide-y divide-paper/10" data-testid="route-list">
          {list.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2.5 text-[0.95rem]">
              <span className="numeral w-14 shrink-0 text-race-400">{t('routeStage', { n: r.day })}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{r.name}</span>
                <span className="tnum block text-muted">
                  {fmtKm(r.distance_m)} km · {Math.round(r.elevation_gain_m)} m
                </span>
              </span>
              <button
                type="button"
                className="pressable p-2 text-faint"
                aria-label={t('routeDelete')}
                onClick={() => deleteRoute(r.id).then(() => toast(t('routeDeleted'), 'info'), (e) => toast(t('error', { msg: String(e?.message ?? e) }), 'error'))}
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
