import { useMemo } from 'react'
import { Camera, Coffee, Flag, Mountain, Bike } from 'lucide-react'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { Avatar } from '../Avatar'
import { SectionHeader } from '../ui/SectionHeader'
import { JerseyIcon } from './JerseyIcon'
import { JERSEY_IDS, computeJerseys, formatClimb, type JerseyId } from '../../lib/jerseys'
import type { Profile } from '../../lib/backend/types'

const KEYS: Record<JerseyId, { name: string; hint: string }> = {
  rojo: { name: 'cbcGameJerseyRojo', hint: 'cbcGameJerseyRojoHint' },
  lunares: { name: 'cbcGameJerseyLunares', hint: 'cbcGameJerseyLunaresHint' },
  verde: { name: 'cbcGameJerseyVerde', hint: 'cbcGameJerseyVerdeHint' },
  blanco: { name: 'cbcGameJerseyBlanco', hint: 'cbcGameJerseyBlancoHint' },
  farolillo: { name: 'cbcGameJerseyFarolillo', hint: 'cbcGameJerseyFarolilloHint' },
}

/** Costa Blanca: WERTUNG with jerseys, full standings and a climb leaderboard per summit. */
export function CbcStandings() {
  const t = useT()
  const me = useApp((s) => s.me)
  const profiles = useApp((s) => s.profiles)
  const checklist = useApp((s) => s.checklist)
  const rides = useApp((s) => s.rides)
  const photos = useApp((s) => s.photos)
  const stops = useApp((s) => s.stops)

  const people = useMemo(() => {
    const m: Record<string, Profile> = { ...profiles }
    if (me && !m[me.id]) m[me.id] = me
    return m
  }, [profiles, me])
  const res = useMemo(() => computeJerseys({ profiles: people, checklist, rides, photos, stops }), [people, checklist, rides, photos, stops])
  const summits = useMemo(() => stops.filter((s) => s.kind === 'summit').sort((a, b) => a.order - b.order), [stops])
  const rowOf = (id: string | null) => (id ? res.rows.find((r) => r.userId === id) : undefined)
  const tick = (id: JerseyId, r: NonNullable<ReturnType<typeof rowOf>>) =>
    id === 'rojo' ? t('points', { n: r.points }) : id === 'lunares' ? t('cbcGamePtsShort', { n: r.climbPoints }) : id === 'verde' ? t('cbcGamePtsShort', { n: r.greenPoints }) : id === 'blanco' ? t('cbcGamePhotosN', { n: r.photos }) : t('points', { n: r.points })

  return (
    <section className="px-4 pb-12 pt-3 sm:px-6 lg:pt-6" data-testid="cbc-standings">
      <SectionHeader as="h1" index="03" kicker={t('standingsKicker')} title={t('cbcGameJerseys')} lead={t('cbcGameJerseysLead')} className="stagger" />

      <div className="stagger mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" data-testid="jerseys" style={{ ['--i' as string]: 2 }}>
        {JERSEY_IDS.map((id) => {
          const holder = rowOf(res.holders[id])
          const p = holder ? people[holder.userId] : null
          return (
            <article key={id} data-testid={`jersey-${id}`} className="surface-raised flex flex-col items-center gap-2 p-4 text-center">
              <JerseyIcon id={id} size={104} />
              <div className="font-display text-[1.05rem] leading-tight">{t(KEYS[id].name as 'cbcGameJerseyRojo')}</div>
              <div className="font-serif text-[0.88rem] leading-tight text-muted">{t(KEYS[id].hint as 'cbcGameJerseyRojoHint')}</div>
              {p && holder ? (
                <div className="mt-1 flex items-center gap-2 rounded-full bg-paper/[0.07] py-1 pl-1 pr-3" data-testid={`jersey-${id}-holder`}>
                  <Avatar profile={p} size={30} />
                  <span className="min-w-0 text-left">
                    <span className="block max-w-[7rem] truncate text-[0.92rem] font-semibold">{p.display_name}</span>
                    <span className="tnum block text-[0.72rem] text-muted">{tick(id, holder)}</span>
                  </span>
                </div>
              ) : (
                <div className="mt-1 font-condensed text-[0.7rem] tracking-[0.14em] text-faint">{t('cbcGameNobody')}</div>
              )}
            </article>
          )
        })}
      </div>

      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-12 xl:grid-cols-12 xl:gap-14">
        <div className="xl:col-span-7">
          <div className="eyebrow mb-4">{t('leaderboard')}</div>
          <div className="surface-raised overflow-hidden" data-testid="leaderboard">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="font-condensed text-[0.66rem] tracking-[0.18em] text-faint">
                  <th className="w-12 py-3 pl-4 font-[inherit] sm:pl-5">{t('standingsPlace')}</th>
                  <th className="py-3 font-[inherit]">{t('standingsRunner')}</th>
                  <th className="hidden w-12 py-3 text-center font-[inherit] md:table-cell" title="Café"><Coffee size={15} className="mx-auto" /></th>
                  <th className="hidden w-12 py-3 text-center font-[inherit] md:table-cell" title="Gipfel"><Mountain size={15} className="mx-auto" /></th>
                  <th className="hidden w-12 py-3 text-center font-[inherit] md:table-cell" title="Ziel"><Flag size={15} className="mx-auto" /></th>
                  <th className="hidden w-14 py-3 text-center font-[inherit] md:table-cell" title="km"><Bike size={15} className="mx-auto" /></th>
                  <th className="hidden w-12 py-3 text-center font-[inherit] md:table-cell" title="Fotos"><Camera size={15} className="mx-auto" /></th>
                  <th className="w-24 py-3 pr-4 text-right font-[inherit] sm:pr-5">{t('standingsPoints')}</th>
                </tr>
              </thead>
              <tbody>
                {res.rows.map((r) => {
                  const p = people[r.userId]
                  const isMe = r.userId === me?.id
                  const owned = JERSEY_IDS.filter((j) => res.holders[j] === r.userId)
                  return (
                    <tr key={r.userId} className={`border-t border-paper/[0.07] ${isMe ? 'bg-race-500/[0.08]' : ''}`}>
                      <td className="relative py-3.5 pl-4 sm:pl-5">
                        {isMe && <span className="absolute inset-y-0 left-0 w-[3px] bg-race-500" aria-hidden />}
                        <span className={`numeral text-[1.6rem] ${r.rank === 1 ? 'text-gold-400' : r.rank <= 3 ? 'text-paper' : 'text-paper/45'}`}>{r.rank}</span>
                      </td>
                      <td className="py-3.5 pr-2">
                        <span className="flex min-w-0 items-center gap-3">
                          <Avatar profile={p} size={36} ring={isMe} />
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5 truncate font-semibold">
                              <span className="truncate">{p.display_name}</span>
                              {isMe && <span className="font-condensed text-[0.62rem] tracking-[0.16em] text-race-400">{t('you')}</span>}
                              {owned.map((j) => <JerseyIcon key={j} id={j} size={20} />)}
                            </span>
                            <span className="tnum flex items-center gap-3 text-[0.78rem] text-muted md:hidden">
                              <span className="flex items-center gap-1"><Coffee size={11} /> {r.cafes}</span>
                              <span className="flex items-center gap-1"><Mountain size={11} /> {r.summits}</span>
                              <span className="flex items-center gap-1"><Bike size={11} /> {Math.round(r.km)} km</span>
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="tnum hidden py-3.5 text-center font-semibold md:table-cell">{r.cafes}</td>
                      <td className="tnum hidden py-3.5 text-center font-semibold md:table-cell">{r.summits}</td>
                      <td className="tnum hidden py-3.5 text-center font-semibold md:table-cell">{r.finishes}</td>
                      <td className="tnum hidden py-3.5 text-center font-semibold md:table-cell">{Math.round(r.km)}</td>
                      <td className="tnum hidden py-3.5 text-center font-semibold md:table-cell">{r.photos}</td>
                      <td className="py-3.5 pr-4 text-right sm:pr-5">
                        <span className="numeral whitespace-nowrap text-[1.25rem]">{t('points', { n: r.points })}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 border-t border-paper/[0.09] pt-4 font-serif text-[1.02rem] leading-snug text-muted">{t('cbcGameExplain')}</p>
        </div>

        <div className="xl:col-span-5" data-testid="climb-board">
          <div className="eyebrow mb-4">{t('cbcGameClimbBoard')}</div>
          {summits.length === 0 && <p className="font-serif text-[1.1rem] text-muted">{t('cbcGameNoSummits')}</p>}
          <div className="space-y-4">
            {summits.map((s) => {
              const list = res.climbs[s.id] ?? []
              return (
                <div key={s.id} className="surface-raised p-4" data-testid={`climb-${s.id}`}>
                  <div className="mb-2 flex items-center gap-2 font-display text-[1.15rem]">
                    <Mountain size={18} className="text-race-400" /> <span className="truncate">{s.name}</span>
                  </div>
                  {list.length === 0 ? (
                    <p className="font-serif text-[0.98rem] text-muted">{t('cbcGameNoClimbs')}</p>
                  ) : (
                    <ol className="divide-y divide-paper/[0.07]">
                      {list.map((c, i) => {
                        const p = people[c.userId]
                        if (!p) return null
                        return (
                          <li key={c.userId} className="flex items-center gap-3 py-2">
                            <span className={`numeral w-6 text-[1.3rem] ${i === 0 ? 'text-gold-400' : 'text-paper/50'}`}>{i + 1}</span>
                            <Avatar profile={p} size={28} />
                            <span className="min-w-0 flex-1 truncate font-semibold">{p.display_name}</span>
                            <span className="numeral text-[1.2rem]">{formatClimb(c.seconds)}</span>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
