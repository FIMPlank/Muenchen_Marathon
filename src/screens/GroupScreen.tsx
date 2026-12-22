import { useEffect, useMemo, useState } from 'react'
import { Beer, Check, Cookie, Flag, MapPin, Sandwich, Wine } from 'lucide-react'
import { useAgo, useT } from '../i18n'
import { config } from '../config'
import { useApp, entriesFor, scoreFor, stopStatuses } from '../store/appStore'
import { useKrampusRole } from '../components/krampus/useKrampusRole'
import { KrampusBadge } from '../components/krampus/KrampusBadge'
import { DareRegister } from '../components/krampus/DareRegister'
import { Avatar } from '../components/Avatar'
import { SectionHeader } from '../components/ui/SectionHeader'
import { Podium, type Ranked } from '../components/group/Podium'
import { bibNumbers, formatBib } from '../lib/brand'
import { ArcadeBoard, PixelTrophies } from '../components/group/ArcadeBoard'
import { BossLedger } from '../components/bosses/BossLedger'
import { MiniCard } from '../components/cards/BreweryCard'
import { CbcStandings } from '../components/jerseys/Trikots'

/** WERTUNG: official results sheet — podium, results table, checkpoint matrix. */
export function GroupScreen() {
  const t = useT()
  const ago = useAgo()
  const { krampusId: kid } = useKrampusRole()
  const me = useApp((s) => s.me)
  const profiles = useApp((s) => s.profiles)
  const stops = useApp((s) => s.stops)
  const checklist = useApp((s) => s.checklist)
  const locations = useApp((s) => s.locations)
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const selectStop = useApp((s) => s.selectStop)
  const setTab = useApp((s) => s.setTab)

  // re-render every 30 s so "vor 2 Min." stays fresh
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const sortedStops = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops])
  const myStatuses = useMemo(() => stopStatuses(sortedStops, checklist, me?.id), [sortedStops, checklist, me?.id])
  const people = useMemo(() => {
    const list = Object.values(profiles)
    if (me && !profiles[me.id]) list.push(me)
    return list
  }, [profiles, me])
  const bibs = useMemo(() => bibNumbers(people), [people])
  const DrinkIcon = muc ? Beer : Wine
  const FoodIcon = muc ? Sandwich : Cookie
  const foodGoal = muc ? config.brotzeitGoal : config.treatGoal
  const drinkName = muc ? t('muenchenRuleMass') : t('gluehwein')
  const foodName = muc ? t('muenchenRuleBrotzeit') : t('treats')
  const drinkOf = (s: { gluehwein: number; mass: number; weissbier: number }) => (muc ? s.mass + s.weissbier : s.gluehwein)
  const foodOf = (s: { treats: number; brotzeit: number }) => (muc ? s.brotzeit : s.treats)

  const ranked = useMemo<Ranked[]>(() => {
    const rows = people
      .map((p) => ({ p, s: scoreFor(checklist, p.id, config.treatGoal) }))
      .sort((a, b) => b.s.points - a.s.points || a.p.display_name.localeCompare(b.p.display_name))
    // ties share a rank
    let lastPts = -1
    let lastRank = 0
    return rows.map((r, i) => {
      const rank = r.s.points === lastPts ? lastRank : i + 1
      lastPts = r.s.points
      lastRank = rank
      return { ...r, rank }
    })
  }, [people, checklist])

  const grid = useMemo(() => {
    const m: Record<string, { glueh: Set<number>; mass: Set<number>; wb: Record<number, number>; checkin: Set<number>; treats: number }> = {}
    for (const p of people) {
      const e = entriesFor(checklist, p.id)
      m[p.id] = {
        glueh: new Set(e.filter((c) => c.kind === 'gluehwein' && c.stop_id != null).map((c) => c.stop_id as number)),
        mass: new Set(e.filter((c) => c.kind === 'mass' && c.stop_id != null).map((c) => c.stop_id as number)),
        wb: e.reduce<Record<number, number>>((a, c) => (c.kind === 'weissbier' && c.stop_id != null ? { ...a, [c.stop_id]: (a[c.stop_id] ?? 0) + 1 } : a), {}),
        checkin: new Set(e.filter((c) => c.kind === 'checkin' && c.stop_id != null).map((c) => c.stop_id as number)),
        treats: e.filter((c) => c.kind === (muc ? 'brotzeit' : 'treat')).length,
      }
    }
    return m
  }, [people, checklist, muc])

  const freshness = (userId: string): { text: string; state: 'fresh' | 'stale' | 'none' } => {
    const l = locations[userId]
    if (!l) return { text: '', state: 'none' }
    const stale = now - new Date(l.updated_at).getTime() > config.staleAfterMs
    return { text: ago(l.updated_at, now), state: stale ? 'stale' : 'fresh' }
  }
  const dot = (s: 'fresh' | 'stale' | 'none') => (s === 'fresh' ? 'bg-sky-400' : s === 'stale' ? 'bg-gold-400' : 'bg-faint')

  if (cbc) return <CbcStandings />

  return (
    <section className="px-4 pb-12 pt-3 sm:px-6 lg:pt-6">
      <SectionHeader
        as="h1"
        index="03"
        kicker={t('standingsKicker')}
        title={t('standingsTitle').replace('Ergebnisliste', 'Ergebnis\u00ADliste')}
        lead={t('standingsLead')}
        className="stagger"
        right={
          <div className="text-right">
            <div className="numeral text-[2.6rem] sm:text-[3.4rem]">{String(people.length).padStart(2, '0')}</div>
            <div className="eyebrow mt-1">{t('members', { n: people.length }).replace(/^\d+\s*/, '')}</div>
          </div>
        }
      />

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12 xl:grid-cols-12 xl:gap-14">
        {/* podium */}
        <div className="xl:col-span-5">
          <div className="eyebrow mb-10">Podium</div>
          {ranked.length > 0 && (muc ? <PixelTrophies ranked={ranked} meId={me?.id} /> : <Podium ranked={ranked} bibs={bibs} meId={me?.id} />)}
          <p className="mt-5 border-t border-paper/[0.09] pt-4 font-serif text-[1.02rem] leading-snug text-muted">{muc ? t('muenchenRulePointsExplain') : t('pointsExplain')}</p>
        </div>

        {/* results table */}
        <div className="stagger xl:col-span-7" style={{ ['--i' as string]: 3 }}>
          <div className="eyebrow mb-4">{t('leaderboard')}</div>
          {muc && <ArcadeBoard ranked={ranked} meId={me?.id} krampusId={kid} />}
          {muc && <BossLedger />}
          {!muc && (
          <div className="surface-raised overflow-hidden" data-testid="leaderboard">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="font-condensed text-[0.66rem] tracking-[0.18em] text-faint">
                  <th className="w-12 py-3 pl-4 font-[inherit] sm:pl-5">{t('standingsPlace')}</th>
                  <th className="hidden w-16 py-3 font-[inherit] sm:table-cell">{t('standingsBib')}</th>
                  <th className="py-3 font-[inherit]">{t('standingsRunner')}</th>
                  <th className="hidden w-12 py-3 text-center font-[inherit] md:table-cell" title={drinkName}>
                    <DrinkIcon size={15} className="mx-auto" />
                  </th>
                  <th className="hidden w-12 py-3 text-center font-[inherit] md:table-cell" title={foodName}>
                    <FoodIcon size={15} className="mx-auto" />
                  </th>
                  <th className="hidden w-12 py-3 text-center font-[inherit] md:table-cell" title={t('stageCheckins')}>
                    <MapPin size={15} className="mx-auto" />
                  </th>
                  <th className="w-24 py-3 pr-4 text-right font-[inherit] sm:pr-5">{t('standingsPoints')}</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((r) => {
                  const isMe = r.p.id === me?.id
                  return (
                    <tr key={r.p.id} className={`border-t border-paper/[0.07] ${isMe ? 'bg-race-500/[0.08]' : ''}`}>
                      <td className="relative py-3.5 pl-4 sm:pl-5">
                        {isMe && <span className="absolute inset-y-0 left-0 w-[3px] bg-race-500" aria-hidden />}
                        <span className={`numeral text-[1.6rem] ${r.rank === 1 ? 'text-gold-400' : r.rank <= 3 ? 'text-paper' : 'text-paper/45'}`}>{r.rank}</span>
                      </td>
                      <td className="hidden py-3.5 sm:table-cell">
                        <span className="tnum font-condensed text-[0.86rem] tracking-[0.08em] text-paper-dim">{formatBib(bibs[r.p.id])}</span>
                      </td>
                      <td className="py-3.5 pr-2">
                        <span className="flex min-w-0 items-center gap-3">
                          <Avatar profile={r.p} size={36} ring={isMe} />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">
                              {r.p.display_name}
                              {isMe && <span className="ml-2 font-condensed text-[0.62rem] tracking-[0.16em] text-race-400">{t('you')}</span>}
                              {kid === r.p.id && <KrampusBadge className="ml-2 align-middle" />}
                            </span>
                            <span className="tnum flex items-center gap-3 text-[0.78rem] text-muted md:hidden">
                              <span className="flex items-center gap-1"><DrinkIcon size={11} /> {drinkOf(r.s)}</span>
                              <span className="flex items-center gap-1"><FoodIcon size={11} /> {foodOf(r.s)}</span>
                              <span className="flex items-center gap-1"><MapPin size={11} /> {r.s.checkins}</span>
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="tnum hidden py-3.5 text-center font-semibold md:table-cell">{drinkOf(r.s)}</td>
                      <td className={`tnum hidden py-3.5 text-center font-semibold md:table-cell ${foodOf(r.s) >= foodGoal ? 'text-gold-400' : ''}`}>{Math.min(foodOf(r.s), foodGoal)}</td>
                      <td className="tnum hidden py-3.5 text-center font-semibold md:table-cell">{r.s.checkins}</td>
                      <td className="py-3.5 pr-4 text-right sm:pr-5">
                        <span className="numeral whitespace-nowrap text-[1.25rem]">{t('points', { n: r.s.points })}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>

      {/* checkpoint matrix */}
      <div className="stagger mt-14" style={{ ['--i' as string]: 4 }}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <div className="eyebrow">{t('groupGrid')}</div>
            <h2 className="mt-2 font-display text-[1.9rem]">{muc ? t('fieberCollection') : t('standingsMatrix')}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-condensed text-[0.7rem] tracking-[0.14em] text-muted">
            <span className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-400 text-ink-950"><DrinkIcon size={12} strokeWidth={2.6} /></span>
              {drinkName}
            </span>
            {muc && (
              <span className="flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center gap-px rounded-md bg-gold-400 text-ink-950"><Beer size={9} strokeWidth={2.8} /><Beer size={9} strokeWidth={2.8} /></span>
                {t('muenchenRuleWeissbierDone')}
              </span>
            )}
            <span className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-md border-[1.5px] border-sky-400/70 text-sky-300"><Check size={12} strokeWidth={3} /></span>
              {t('checkedIn')}
            </span>
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.25rem] border border-paper/[0.09] bg-ink-850">
          <div className="fade-x md:[mask-image:none] md:[-webkit-mask-image:none]">
            <div className="no-scrollbar overflow-x-auto overscroll-x-contain" data-testid="group-grid">
              <table className="w-full min-w-max border-separate border-spacing-0 text-center">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 min-w-[9.5rem] bg-ink-850 py-3 pl-4 text-left font-condensed text-[0.66rem] font-normal tracking-[0.18em] text-faint sm:min-w-[12rem] sm:pl-5">
                      {t('standingsRunner')}
                    </th>
                    {sortedStops.map((s, i) => {
                      const isFinish = i === sortedStops.length - 1
                      const current = myStatuses[s.id] === 'current'
                      return (
                        <th key={s.id} className="px-1 py-3 md:w-[7.5%]">
                          <button
                            onClick={() => {
                              selectStop(s.id)
                              setTab('map')
                            }}
                            title={s.name}
                            aria-label={t('stopNumber', { n: s.order }) + ' – ' + s.name}
                            className={`pressable mx-auto flex h-11 w-11 flex-col items-center justify-center rounded-xl leading-none ${
                              current ? 'bg-race-500 text-white' : 'text-paper-dim hover:bg-paper/[0.06]'
                            }`}
                          >
                            <span className={`font-condensed text-[0.5rem] tracking-[0.16em] ${current ? 'text-white/80' : 'text-faint'}`}>{isFinish ? t('finish') : t('stageCp')}</span>
                            {isFinish ? <Flag size={15} strokeWidth={2.4} className="mt-0.5" /> : <span className="numeral mt-0.5 text-[1.05rem]">{String(s.order).padStart(2, '0')}</span>}
                          </button>
                        </th>
                      )
                    })}
                    <th className="px-3 py-3 pr-4 text-race-400 sm:pr-5" title={foodName}>
                      <FoodIcon size={17} className="mx-auto" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ranked.map(({ p }) => {
                    const isMe = p.id === me?.id
                    const g = grid[p.id]
                    const f = freshness(p.id)
                    const treats = g?.treats ?? 0
                    const goal = foodGoal
                    const rowBg = 'bg-ink-850'
                    return (
                      <tr key={p.id}>
                        <th scope="row" className={`sticky left-0 z-10 border-t border-paper/[0.07] py-2.5 pl-4 pr-3 text-left font-normal sm:pl-5 ${rowBg}`}>
                          {isMe && <span className="absolute inset-y-0 left-0 w-[3px] bg-race-500" aria-hidden />}
                          <span className="flex items-center gap-2.5">
                            <span className="relative shrink-0">
                              <Avatar profile={p} size={34} faded={f.state === 'stale'} />
                              <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-ink-850 ${dot(f.state)}`} />
                            </span>
                            <span className="min-w-0">
                              <span className="block max-w-[6rem] truncate text-[0.95rem] font-semibold sm:max-w-[8rem]">{p.display_name}</span>
                              <span className={`flex items-center gap-1 whitespace-nowrap text-[0.72rem] ${f.state === 'stale' ? 'text-gold-400' : 'text-faint'}`}>
                                <span className="tnum font-condensed tracking-[0.08em]">#{formatBib(bibs[p.id])}</span>
                                {f.text && <>· {f.text}</>}
                              </span>
                            </span>
                          </span>
                        </th>
                        {sortedStops.map((s) => {
                          const glueh = muc ? g?.mass.has(s.id) : g?.glueh.has(s.id)
                          const wbN = muc && !glueh ? (g?.wb[s.id] ?? 0) : 0
                          const ci = g?.checkin.has(s.id)
                          return (
                            <td key={s.id} className={`border-t border-paper/[0.07] px-1 py-2.5 ${isMe ? 'bg-race-500/[0.05]' : ''}`}>
                              {muc ? (
                                glueh ? (
                                  <span aria-label={t('gluehweinDone')}><MiniCard stop={s} total={sortedStops.length} state="ok" /><span className="sr-only">🍺</span></span>
                                ) : wbN > 0 ? (
                                  <span aria-label={t('muenchenRuleWeissbierDone')}><MiniCard stop={s} total={sortedStops.length} state={wbN >= 2 ? 'joker' : 'ci'} /><span className="sr-only">🍺</span></span>
                                ) : ci ? (
                                  <span aria-label={t('checkedIn')}><MiniCard stop={s} total={sortedStops.length} state="ci" /></span>
                                ) : (
                                  <span aria-label="–"><MiniCard stop={s} total={sortedStops.length} state="no" /></span>
                                )
                              ) : glueh ? (
                                <span className="mx-auto flex h-10 w-10 animate-pop items-center justify-center rounded-xl bg-sky-400 text-ink-950" aria-label={t('gluehweinDone')}>
                                  {muc ? <Beer size={18} strokeWidth={2.4} /> : <Wine size={18} strokeWidth={2.4} />}
                                  <span className="sr-only">{muc ? '🍺' : '🍷'}</span>
                                </span>
                              ) : wbN > 0 ? (
                                <span
                                  className={`mx-auto flex h-10 w-10 animate-pop items-center justify-center gap-px rounded-xl ${wbN >= 2 ? 'bg-gold-400 text-ink-950' : 'border-[1.5px] border-gold-400/70 text-gold-400'}`}
                                  aria-label={t('muenchenRuleWeissbierDone')}
                                >
                                  <Beer size={14} strokeWidth={2.6} />
                                  {wbN >= 2 ? <Beer size={14} strokeWidth={2.6} /> : <span className="h-3.5 w-3.5" />}
                                  <span className="sr-only">🍺</span>
                                </span>
                              ) : ci ? (
                                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border-[1.5px] border-sky-400/70 text-sky-300" aria-label={t('checkedIn')}>
                                  <Check size={18} strokeWidth={2.8} />
                                </span>
                              ) : (
                                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-paper/[0.025]" aria-label="–">
                                  <span className="h-1 w-1 rounded-full bg-paper/20" />
                                </span>
                              )}
                            </td>
                          )
                        })}
                        <td className={`border-t border-paper/[0.07] px-3 py-2.5 pr-4 sm:pr-5 ${isMe ? 'bg-race-500/[0.05]' : ''}`}>
                          <div className="flex flex-col items-center gap-1.5">
                            <span className={`numeral text-[0.95rem] ${treats >= goal ? 'text-gold-400' : 'text-paper-dim'}`}>
                              {Math.min(treats, goal)}/{goal}
                            </span>
                            <span className="flex gap-0.5">
                              {Array.from({ length: goal }, (_, i) => (
                                <span key={i} className={`h-1 w-2 rounded-full ${i < treats ? (treats >= goal ? 'bg-gold-400' : 'bg-race-500') : 'bg-paper/10'}`} />
                              ))}
                            </span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <DareRegister index="04" />
    </section>
  )
}
