import { useMemo, useState } from 'react'
import { ChevronDown, Cookie, MapPin, Plus, Trophy, X } from 'lucide-react'
import { useT } from '../i18n'
import { config } from '../config'
import { useApp, entriesFor, scoreFor, stopStatuses } from '../store/appStore'
import { distanceM } from '../lib/geo'
import { courseKm, formatKm } from '../lib/brand'
import { ProgressBar } from '../components/ProgressBar'
import { SplitRow, splitOf } from '../components/checklist/SplitRow'
import { WeissbierJoker } from '../components/checklist/WeissbierJoker'
import { SectionHeader } from '../components/ui/SectionHeader'
import { Stat } from '../components/ui/Stat'
import { CoursePoster } from '../components/brand/CoursePoster'
import { BossEncounter } from '../components/bosses/BossEncounter'
import { BreweryCard } from '../components/cards/BreweryCard'
import { ScoreHud } from '../components/cards/ScoreHud'
import { BrotzeitSlots, FoodPickup } from '../components/cards/BrotzeitInventory'
import { comboOf } from '../components/cards/palette'
import type { ChecklistEntry, Stop } from '../lib/backend/types'
import { Rennbuch } from '../components/rennbuch/Rennbuch'

/** ETAPPEN: personal race passport — stats, split sheet, fuel (treats). */
export function ChecklistScreen() {
  const t = useT()
  const me = useApp((s) => s.me)
  const stops = useApp((s) => s.stops)
  const checklist = useApp((s) => s.checklist)
  const myPosition = useApp((s) => s.myPosition)
  const toggleGluehwein = useApp((s) => s.toggleGluehwein)
  const edition = useApp((s) => s.edition)
  const muc = edition === 'muenchen'
  const addTreat = useApp((s) => (s.edition === 'muenchen' ? s.addBrotzeit : s.addTreat))
  const toggleMass = useApp((s) => s.toggleMass)
  const removeEntry = useApp((s) => s.removeEntry)
  const selectStop = useApp((s) => s.selectStop)
  const setTab = useApp((s) => s.setTab)
  const toast = useApp((s) => s.toast)

  const sorted = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops])
  const mine = useMemo(() => (me ? entriesFor(checklist, me.id) : []), [checklist, me])
  const statuses = useMemo(() => stopStatuses(sorted, checklist, me?.id), [sorted, checklist, me?.id])

  const gluehweinStops = new Set(mine.filter((c) => c.kind === 'gluehwein').map((c) => c.stop_id))
  const checkinStops = new Set(mine.filter((c) => c.kind === 'checkin').map((c) => c.stop_id))
  const foodKind = muc ? 'brotzeit' : 'treat'
  const goal = muc ? config.brotzeitGoal : config.treatGoal
  const massStops = new Set(mine.filter((c) => c.kind === 'mass').map((c) => c.stop_id))
  const weissbierCount: Record<number, number> = {}
  for (const c of mine) if (c.kind === 'weissbier' && c.stop_id != null) weissbierCount[c.stop_id] = (weissbierCount[c.stop_id] ?? 0) + 1
  const drinkStops = muc ? new Set([...massStops, ...Object.keys(weissbierCount).filter((k) => weissbierCount[Number(k)] >= 2).map(Number)]) : gluehweinStops
  const treats = mine.filter((c) => c.kind === foodKind).sort((a, b) => b.created_at.localeCompare(a.created_at))

  // split = first time I logged anything (check-in / Glühwein) at that checkpoint
  const splits = useMemo(() => {
    const m: Record<number, string> = {}
    for (const c of mine) {
      if (c.kind === 'treat' || c.kind === 'brotzeit' || c.stop_id == null) continue
      if (!m[c.stop_id] || c.created_at < m[c.stop_id]) m[c.stop_id] = c.created_at
    }
    return m
  }, [mine])

  const points = useMemo(() => (me ? scoreFor(checklist, me.id, config.treatGoal).points : 0), [checklist, me])
  const doneCount = sorted.filter((s) => statuses[s.id] === 'done').length
  const combo = comboOf(sorted, (id) => statuses[id] === 'done')

  const total = useMemo(() => courseKm(sorted), [sorted])
  const covered = useMemo(() => {
    let last = -1
    sorted.forEach((s, i) => statuses[s.id] === 'done' && (last = i))
    return last > 0 ? courseKm(sorted.slice(0, last + 1)) : 0
  }, [sorted, statuses])

  // default stop for a new treat: nearest within 300 m, else the current stop
  const defaultStopId = useMemo<number | null>(() => {
    if (myPosition) {
      let best: { s: Stop; d: number } | null = null
      for (const s of sorted) {
        const d = distanceM(myPosition, s)
        if (!best || d < best.d) best = { s, d }
      }
      if (best && best.d <= 300) return best.s.id
    }
    return sorted.find((s) => statuses[s.id] === 'current')?.id ?? null
  }, [myPosition, sorted, statuses])

  const [stopChoice, setStopChoice] = useState<string>('auto')
  const [label, setLabel] = useState('')
  const treatStopId = stopChoice === 'auto' ? defaultStopId : stopChoice === 'none' ? null : Number(stopChoice)

  const foodName = muc ? t('muenchenRuleBrotzeit') : t('treats')
  const stopName = (id: number | null) => (id == null ? null : (sorted.find((s) => s.id === id)?.name ?? null))
  const presets = t(muc ? 'muenchenRuleBrotzeitPresets' : 'treatPresets').split(',').map((p) => p.trim()).filter(Boolean)

  const submitTreat = (text: string) => {
    const v = text.trim()
    if (!v) return
    navigator.vibrate?.(10)
    addTreat(v, treatStopId)
    setLabel('')
  }

  const removeTreat = (e: ChecklistEntry) => {
    removeEntry(e.id)
    toast(t('checklistTreatRemoved', { label: e.label ?? foodName }), 'info', {
      action: { label: t('undo'), run: () => addTreat(e.label ?? '', e.stop_id) },
      ttl: 6000,
    })
  }

  if (!me) return null
  if (edition === 'costablanca') return <Rennbuch />
  const treatCount = Math.min(treats.length, goal)
  const fuelDone = treatCount >= goal

  return (
    <section className="px-4 pb-12 pt-3 sm:px-6 xl:grid xl:grid-cols-12 xl:gap-14 lg:pt-6 [&>*]:min-w-0">
      {/* ── left: header · stats · course ── */}
      <div className="xl:sticky xl:top-0 xl:col-span-5 xl:self-start xl:pt-2">
        <SectionHeader as="h1" index="02" kicker={t('stageKicker')} title={t('stageTitle')} lead={t('stageLead')} className="stagger" />

        {muc && (
          <div className="stagger mt-6" style={{ ['--i' as string]: 1 }}>
            <ScoreHud points={points} done={doneCount} total={sorted.length} combo={combo} />
          </div>
        )}

        {muc && (() => {
          const cur = sorted.find((s) => statuses[s.id] === 'current') ?? sorted[sorted.length - 1]
          return cur ? (
            <div className="stagger mt-6" style={{ ['--i' as string]: 1 }} data-testid="boss-current">
              <BossEncounter stop={cur} variant="full" />
            </div>
          ) : null
        })()}

        <div className="lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)] lg:items-center lg:gap-10 xl:block">
        <div>
        <div className="stagger mt-8 grid grid-cols-3 border-y border-paper/[0.09] lg:mt-0 xl:mt-8" style={{ ['--i' as string]: 1 }}>
          <Stat value={drinkStops.size} of={sorted.length} label={muc ? t('muenchenRuleMass') : t('gluehwein')} tone="race" className="py-5 pr-3" />
          <Stat value={treatCount} of={goal} label={foodName} tone={fuelDone ? 'gold' : 'paper'} className="border-l border-paper/[0.09] py-5 pl-4 pr-3" />
          <Stat value={checkinStops.size} of={sorted.length} label={t('stageCheckins')} tone="sky" className="border-l border-paper/[0.09] py-5 pl-4" />
        </div>

        {/* course progress: one segment per checkpoint */}
        <div className="stagger mt-6" style={{ ['--i' as string]: 2 }}>
          <div className="flex items-baseline justify-between">
            <span className="eyebrow">{t('myProgress')}</span>
            <span className="numeral text-[1.15rem]">
              {formatKm(covered)} <span className="text-faint">/ {formatKm(total)} {t('stageKm')}</span>
            </span>
          </div>
          <div className="mt-3 flex gap-1" aria-hidden>
            {sorted.map((s) => (
              <span key={s.id} className={`h-1.5 flex-1 rounded-full ${statuses[s.id] === 'done' ? 'bg-sky-400' : statuses[s.id] === 'current' ? 'bg-race-500' : 'bg-paper/10'}`} />
            ))}
          </div>
        </div>

        </div>
        <div className="stagger surface relative mt-8 hidden overflow-hidden md:block lg:mt-0 xl:mt-8" style={{ ['--i' as string]: 3 }}>
          <CoursePoster stops={sorted} statuses={statuses} className="mx-auto block h-auto w-full max-w-[420px] md:max-h-[320px] xl:max-h-[46vh]" />
        </div>
        </div>
      </div>

      {/* ── right: split sheet · fuel ── */}
      <div className="mt-12 space-y-12 xl:col-span-7 xl:mt-2">
        {muc && (
          <div className="stagger" data-testid="bestiary">
            <div className="mb-4">
              <div className="eyebrow">{sorted.length} {t('bossBestiary')}</div>
              <h2 className="mt-2 font-display text-[1.9rem]">{t('bossBestiary')}</h2>
              <p className="mt-1 font-serif text-[1.05rem] leading-tight text-muted">{t('bossBestiaryLead')}</p>
            </div>
            <div className="flex flex-col gap-2">
              {sorted.map((s) => (
                <BossEncounter
                  key={s.id}
                  stop={s}
                  variant="compact"
                  onClick={() => {
                    selectStop(s.id)
                    setTab('map')
                  }}
                />
              ))}
            </div>
          </div>
        )}
        <div className="stagger" style={{ ['--i' as string]: 2 }}>
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <div className="eyebrow">{sorted.length} Checkpoints</div>
              <h2 className="mt-2 font-display text-[1.9rem]">{t('stageSplits')}</h2>
            </div>
            <p className="hidden max-w-[14rem] text-right font-serif text-[1.05rem] leading-tight text-muted sm:block">{t('stageSplitsLead')}</p>
          </div>
          {muc ? (
            <>
              <p className="mb-3 font-condensed text-[0.7rem] tracking-[0.18em] text-muted sm:hidden">{t('fieberHand')}</p>
              <div className="fb-hand" data-testid="fieber-hand">
                {sorted.map((s, i) => (
                  <BreweryCard
                    key={s.id}
                    stop={s}
                    total={sorted.length}
                    status={statuses[s.id]}
                    has={drinkStops.has(s.id)}
                    toggleTestId={`checklist-mass-${s.id}`}
                    fan={((i % 3) - 1) * 1.2}
                    onOpen={() => {
                      selectStop(s.id)
                      setTab('map')
                    }}
                    onToggle={() => toggleMass(s.id)}
                  >
                    <WeissbierJoker stopId={s.id} compact />
                  </BreweryCard>
                ))}
              </div>
            </>
          ) : (
            <ol className="surface-raised divide-y divide-paper/[0.07] overflow-hidden">
            {sorted.map((s, i) => (
              <SplitRow
                key={s.id}
                stop={s}
                status={statuses[s.id]}
                isFinish={i === sorted.length - 1}
                has={drinkStops.has(s.id)}
                mass={muc}
                extra={muc ? <WeissbierJoker stopId={s.id} /> : undefined}
                checked={checkinStops.has(s.id)}
                split={splitOf(splits[s.id])}
                onOpen={() => {
                  selectStop(s.id)
                  setTab('map')
                }}
                onToggle={() => {
                  navigator.vibrate?.(12)
                  if (muc) toggleMass(s.id)
                  else toggleGluehwein(s.id)
                }}
              />
            ))}
            </ol>
          )}
        </div>

        {/* fuel / treats */}
        <div className="stagger" style={{ ['--i' as string]: 3 }}>
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <div className="eyebrow">{foodName}</div>
              <h2 className="mt-2 font-display text-[1.9rem]">{muc ? t('muenchenRuleBrotzeit') : t('stageFuel')}</h2>
            </div>
            {fuelDone ? (
              <span className="flex items-center gap-1.5 rounded-full bg-gold-400 px-3 py-1.5 font-condensed text-[0.7rem] tracking-[0.14em] text-ink-950">
                <Trophy size={14} strokeWidth={2.5} /> {t('stageFuelDone')}
              </span>
            ) : (
              <p className="hidden max-w-[15rem] text-right font-serif text-[1.05rem] leading-tight text-muted sm:block">{muc ? t('muenchenRuleBrotzeitLead') : t('stageFuelLead')}</p>
            )}
          </div>

          <div className="surface-raised space-y-5 p-5 sm:p-6">
            <ProgressBar value={treatCount} max={goal} colour="race" label={muc ? t('muenchenRuleBrotzeitProgress', { n: treats.length, goal }) : t('treatsProgress', { n: treats.length, goal })} testId="treats-progress" />

            {muc && <BrotzeitSlots items={treats} goal={goal} label={foodName} />}

            <div className="-mx-5 fade-x sm:-mx-6">
              <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-1 sm:flex-wrap sm:px-6">
                {presets.map((p) =>
                  muc ? (
                    <FoodPickup key={p} label={p} onPick={() => submitTreat(p)} />
                  ) : (
                    <button key={p} className="chip shrink-0" onClick={() => submitTreat(p)}>
                      <Plus size={15} className="text-race-400" strokeWidth={2.6} />
                      {p}
                    </button>
                  ),
                )}
              </div>
            </div>

            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                submitTreat(label)
              }}
            >
              <div className="relative min-w-0 flex-1">
                <Cookie size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  data-testid="treat-input"
                  className="input !pl-11"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={t('treatLabelPlaceholder')}
                  maxLength={60}
                  enterKeyHint="done"
                />
              </div>
              <button data-testid="treat-add" type="submit" className={`${label.trim() ? 'btn-primary' : 'btn-outline !text-faint'} shrink-0 !px-5`} disabled={!label.trim()} aria-label={t('add')}>
                <Plus size={20} strokeWidth={2.8} />
                <span className="hidden min-[400px]:inline">{t('add')}</span>
              </button>
            </form>

            <label className="relative block">
              <span className="sr-only">{t('treatStopLabel')}</span>
              <MapPin size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sky-400" />
              <select className="input appearance-none !pl-11 !pr-10 text-[0.98rem]" value={stopChoice} onChange={(e) => setStopChoice(e.target.value)} aria-label={t('treatStopLabel')}>
                <option value="auto">{defaultStopId != null ? t('treatAtStop', { stop: stopName(defaultStopId) ?? '' }) : t('treatNoStop')}</option>
                {sorted.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {String(s.order).padStart(2, '0')} · {s.name}
                  </option>
                ))}
                <option value="none">{t('treatNoStop')}</option>
              </select>
              <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-faint" />
            </label>

            {treats.length > 0 ? (
              <ul className="divide-y divide-paper/[0.07] border-t border-paper/[0.07]">
                {treats.map((e, i) => (
                  <li key={e.id} className="flex animate-fade-in items-center gap-4 py-3">
                    <span className={`numeral w-8 shrink-0 text-[1.5rem] ${treats.length - i <= goal ? 'text-race-500' : 'text-faint'}`}>{String(treats.length - i).padStart(2, '0')}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[1.04rem] font-semibold">{e.label ?? foodName}</span>
                      <span className="block truncate font-serif text-[0.98rem] text-muted">
                        {e.stop_id != null ? t('treatAtStop', { stop: stopName(e.stop_id) ?? '' }) : t('treatNoStop')}
                      </span>
                    </span>
                    <button className="icon-btn !h-12 !w-12 shrink-0 !border-transparent !bg-transparent text-faint hover:text-paper" onClick={() => removeTreat(e)} aria-label={t('remove')}>
                      <X size={19} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-paper/[0.07] pt-4 font-serif text-[1.1rem] text-muted">{muc ? t('muenchenRuleBrotzeitEmpty') : t('stageEmptyTreats')}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
