import { useMemo, useRef } from 'react'
import { Camera, Check, Coffee, Flag, GlassWater, MapPin, Mountain, Timer } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp, entriesFor, stopStatuses } from '../../store/appStore'
import { SectionHeader } from '../ui/SectionHeader'
import { Stat } from '../ui/Stat'
import { BossEncounter } from '../bosses/BossEncounter'
import { RideUpload } from '../rides/RideUpload'
import { computeJerseys, formatClimb } from '../../lib/jerseys'
import { enqueuePhotos } from '../../lib/uploadQueue'
import { clock } from '../../lib/brand'
import type { Stop } from '../../lib/backend/types'

/** Costa Blanca "Rennbuch": stops grouped by stage day, one action per stop kind, plus my rides. */
export function Rennbuch() {
  const t = useT()
  const me = useApp((s) => s.me)
  const stops = useApp((s) => s.stops)
  const checklist = useApp((s) => s.checklist)
  const rides = useApp((s) => s.rides)
  const photos = useApp((s) => s.photos)
  const profiles = useApp((s) => s.profiles)
  const toggleCafe = useApp((s) => s.toggleCafe)
  const toggleSummit = useApp((s) => s.toggleSummit)
  const toggleFinishDrink = useApp((s) => s.toggleFinishDrink)
  const checkIn = useApp((s) => s.checkIn)
  const selectStop = useApp((s) => s.selectStop)
  const setTab = useApp((s) => s.setTab)

  const sorted = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops])
  const statuses = useMemo(() => stopStatuses(sorted, checklist, me?.id), [sorted, checklist, me?.id])
  const mine = useMemo(() => (me ? entriesFor(checklist, me.id) : []), [checklist, me])
  const has = (kind: string, id: number) => mine.find((c) => (c.kind as string) === kind && c.stop_id === id)
  const people = useMemo(() => (me ? { ...profiles, [me.id]: profiles[me.id] ?? me } : profiles), [profiles, me])
  const res = useMemo(() => computeJerseys({ profiles: people, checklist, rides, photos, stops }), [people, checklist, rides, photos, stops])
  const row = res.rows.find((r) => r.userId === me?.id)

  const groups = useMemo(() => {
    const m = new Map<number, Stop[]>()
    for (const s of sorted) {
      const d = s.day && s.day >= 1 && s.day <= 7 ? s.day : 0
      m.set(d, [...(m.get(d) ?? []), s])
    }
    return [...m.entries()].sort((a, b) => (a[0] || 99) - (b[0] || 99))
  }, [sorted])

  const fileRef = useRef<HTMLInputElement>(null)
  const pendingSummit = useRef<Stop | null>(null)
  async function onSelfie(files: FileList | null) {
    const s = pendingSummit.current
    pendingSummit.current = null
    if (!files?.length || !s) return
    await enqueuePhotos([...files], s.name)
    if (!has('summit', s.id)) await toggleSummit(s.id)
    if (fileRef.current) fileRef.current.value = ''
  }

  if (!me) return null
  const bestFor = (id: number) => res.climbs[id]?.find((c) => c.userId === me.id)?.seconds
  const doneCount = sorted.filter((s) => statuses[s.id] === 'done').length

  return (
    <section className="px-4 pb-12 pt-3 sm:px-6 lg:pt-6" data-testid="rennbuch">
      <SectionHeader as="h1" index="02" kicker={t('stageKicker')} title={t('cbcGameRennbuch')} lead={t('cbcGameRennbuchLead')} className="stagger" />
      <input ref={fileRef} type="file" accept="image/*" capture="user" className="hidden" data-testid="summit-camera" onChange={(e) => void onSelfie(e.target.files)} />

      <div className="stagger mt-8 grid grid-cols-4 border-y border-paper/[0.09]" style={{ ['--i' as string]: 1 }}>
        <Stat value={row?.cafes ?? 0} label="Café" tone="race" className="py-5 pr-3" />
        <Stat value={row?.summits ?? 0} label={t('cbcGameSummitShort')} tone="gold" className="border-l border-paper/[0.09] py-5 pl-4 pr-3" />
        <Stat value={Math.round(row?.km ?? 0)} label="km" tone="paper" className="border-l border-paper/[0.09] py-5 pl-4 pr-3" />
        <Stat value={row?.points ?? 0} label={t('standingsPoints')} tone="sky" className="border-l border-paper/[0.09] py-5 pl-4" />
      </div>
      <p className="mt-3 font-condensed text-[0.7rem] tracking-[0.14em] text-faint">{doneCount} / {sorted.length}</p>

      <div className="mt-10 space-y-10">
        {groups.map(([day, list]) => (
          <div key={day} data-testid={`rennbuch-day-${day}`}>
            <h2 className="mb-3 flex items-center gap-3">
              <span className="font-display text-[1.6rem]">{day ? t('cbcGameStage', { n: day }) : t('cbcGameNoDay')}</span>
              <span className="h-px flex-1 bg-paper/10" />
            </h2>
            <ol className="surface-raised divide-y divide-paper/[0.07] overflow-hidden">
              {list.map((s) => {
                const kind = s.kind ?? 'checkpoint'
                const ci = has('checkin', s.id)
                const best = bestFor(s.id)
                return (
                  <li key={s.id} className="p-4" data-testid={`rennbuch-stop-${s.id}`}>
                    <div className="flex items-center gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${statuses[s.id] === 'done' ? 'bg-sky-400 text-ink-950' : 'border border-paper/25 text-muted'}`}>
                        {statuses[s.id] === 'done' ? <Check size={18} strokeWidth={3} /> : kind === 'summit' ? <Mountain size={17} /> : kind === 'cafe' ? <Coffee size={17} /> : kind === 'finish' ? <Flag size={17} /> : <MapPin size={17} />}
                      </span>
                      <button className="min-w-0 flex-1 text-left" onClick={() => { selectStop(s.id); setTab('map') }}>
                        <span className="block truncate text-[1.05rem] font-semibold">{s.name}</span>
                        {s.subtitle && <span className="block truncate font-serif text-[0.95rem] text-muted">{s.subtitle}</span>}
                      </button>
                      {ci && <span className="numeral text-[0.95rem] text-sky-300">{clock(ci.created_at)}</span>}
                    </div>

                    {kind === 'summit' && (
                      <div className="mt-3 space-y-3">
                        <BossEncounter stop={s} variant="compact" onClick={() => selectStop(s.id)} />
                        <div className="flex flex-wrap items-center gap-2">
                          <button data-testid={`cbc-summit-${s.id}`} aria-pressed={!!has('summit', s.id)} onClick={() => { navigator.vibrate?.(12); void toggleSummit(s.id) }} className={`pressable chip ${has('summit', s.id) ? 'chip-on' : ''}`}>
                            <Mountain size={16} /> {t('cbcGameSummit')}
                          </button>
                          <button data-testid={`cbc-selfie-${s.id}`} onClick={() => { pendingSummit.current = s; fileRef.current?.click() }} className="pressable chip">
                            <Camera size={16} /> {t('cbcGameSelfie')}
                          </button>
                          {best != null && (
                            <span className="numeral flex items-center gap-1.5 text-[1.05rem] text-gold-400" data-testid={`best-climb-${s.id}`}>
                              <Timer size={16} /> {t('cbcGameBestClimb', { time: formatClimb(best) })}
                            </span>
                          )}
                        </div>
                        <p className="font-serif text-[0.92rem] text-muted">{t('cbcGameSummitHint')}</p>
                      </div>
                    )}
                    {kind === 'cafe' && (
                      <div className="mt-3">
                        <button data-testid={`cbc-cafe-${s.id}`} aria-pressed={!!has('cafe', s.id)} onClick={() => { navigator.vibrate?.(12); void toggleCafe(s.id) }} className={`pressable chip ${has('cafe', s.id) ? 'chip-on' : ''}`}>
                          <Coffee size={16} /> {t('cbcGameCafe')}
                        </button>
                      </div>
                    )}
                    {kind === 'finish' && (
                      <div className="mt-3">
                        <button data-testid={`cbc-finish-${s.id}`} aria-pressed={!!has('finish_drink', s.id)} onClick={() => { navigator.vibrate?.(12); void toggleFinishDrink(s.id) }} className={`pressable chip ${has('finish_drink', s.id) ? 'chip-on' : ''}`}>
                          <GlassWater size={16} /> {t('cbcGameFinishDrink')}
                        </button>
                        <p className="mt-2 font-serif text-[0.92rem] text-muted">{t('cbcGameFinishHint')}</p>
                      </div>
                    )}
                    {kind === 'checkpoint' && !ci && (
                      <div className="mt-3">
                        <button data-testid={`cbc-checkin-${s.id}`} onClick={() => void checkIn(s.id)} className="pressable chip">
                          <MapPin size={16} /> {t('checkInManually')}
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </div>

      <div className="mt-12" data-testid="my-rides">
        <div className="mb-4">
          <div className="eyebrow">{t('cbcGameMyRidesKicker')}</div>
          <h2 className="mt-2 font-display text-[1.9rem]">{t('cbcGameMyRides')}</h2>
        </div>
        <RideUpload />
      </div>
    </section>
  )
}
