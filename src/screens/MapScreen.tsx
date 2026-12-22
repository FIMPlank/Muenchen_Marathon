import { BossEncounter } from '../components/bosses/BossEncounter'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, LocateFixed, Navigation, Route, Users } from 'lucide-react'
import L from 'leaflet'
import { createPortal } from 'react-dom'
import { AttributionControl, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'
import '../components/map/map.css'
import { useApp, stopStatuses, type StopStatus } from '../store/appStore'
import { useAgo, useT } from '../i18n'
import { fetchWalkingRoute, type LatLng } from '../lib/route'
import { distanceM, formatDistance } from '../lib/geo'
import { bibNumbers, clock, courseKm, formatKm } from '../lib/brand'
import { config } from '../config'
import { useWide, useMediaQuery } from '../hooks/useMediaQuery'
import { StopMarker } from '../components/map/StopMarker'
import { MiniCard } from '../components/cards/BreweryCard'
import { PersonMarker } from '../components/map/PersonMarker'
import { MyPositionMarker } from '../components/map/MyPositionMarker'
import { RouteLine } from '../components/map/RouteLine'
import { NavChooser } from '../components/map/NavChooser'
import { StopSheet } from '../components/StopSheet'
import { RegroupButton } from '../components/RegroupButton'
import { GroupSpread } from '../components/safety/GroupSpread'
import { ElevationProfile } from '../components/map/ElevationProfile'
import { StageDayChips, StageRouteLayer, type StageDay } from '../components/map/StageRouteLayer'
import type { Stop } from '../lib/backend/types'

const MUNICH: LatLng = [48.1372, 11.5795]
const two = (n: number) => String(n).padStart(2, '0')

/** "Strecke": live race-course broadcast view. Phone = floating card; ≥768px = race panel inside the map. */
export function MapScreen() {
  const t = useT()
  const ago = useAgo()
  const wide = useWide()
  const large = useMediaQuery('(min-width: 1024px)')
  const stops = useApp((s) => s.stops)
  const checklist = useApp((s) => s.checklist)
  const me = useApp((s) => s.me)
  const profiles = useApp((s) => s.profiles)
  const locations = useApp((s) => s.locations)
  const myPos = useApp((s) => s.myPosition)
  const mapFocus = useApp((s) => s.mapFocus)
  const tab = useApp((s) => s.tab)
  const selectStop = useApp((s) => s.selectStop)
  const toast = useApp((s) => s.toast)

  const [map, setMap] = useState<L.Map | null>(null)
  const [route, setRoute] = useState<{ points: LatLng[]; fallback: boolean }>({ points: [], fallback: false })
  const [navStop, setNavStop] = useState<Stop | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [zoom, setZoom] = useState(14)
  const fitted = useRef(false)

  const panelW = large ? 384 : 316
  const fitPadding = useMemo(
    () =>
      wide
        ? { paddingTopLeft: [panelW + 56, 56] as L.PointTuple, paddingBottomRight: [96, 56] as L.PointTuple }
        : { paddingTopLeft: [28, 130] as L.PointTuple, paddingBottomRight: [88, 320] as L.PointTuple },
    [wide, panelW],
  )

  // tick for "vor 2 Min." labels + stale fading
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  const sortedStops = useMemo(() => [...stops].sort((a, b) => a.order - b.order), [stops])
  const status = useMemo(() => stopStatuses(sortedStops, checklist, me?.id), [sortedStops, checklist, me?.id])
  const finishId = sortedStops[sortedStops.length - 1]?.id
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const [stageDay, setStageDay] = useState<StageDay>('all')
  const nextStop = sortedStops.find((s) => status[s.id] === 'current') ?? null
  const doneCount = sortedStops.filter((s) => status[s.id] === 'done').length
  const bibs = useMemo(() => bibNumbers(profiles), [profiles])
  const km = useMemo(() => courseKm(sortedStops), [sortedStops])
  // my split per checkpoint: first check-in / Glühwein time
  const splits = useMemo(() => {
    const out: Record<number, string> = {}
    for (const c of Object.values(checklist)) {
      if (c.user_id !== me?.id || c.kind === 'treat' || c.stop_id == null) continue
      if (!out[c.stop_id] || c.created_at < out[c.stop_id]) out[c.stop_id] = c.created_at
    }
    return out
  }, [checklist, me?.id])

  // route: fetch once per stop set
  const stopsKey = sortedStops.map((s) => `${s.lat},${s.lng}`).join(';')
  useEffect(() => {
    let alive = true
    setRoute({ points: sortedStops.map((s) => [s.lat, s.lng]), fallback: true })
    fetchWalkingRoute(sortedStops).then((r) => alive && setRoute(r))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopsKey])

  // initial fit to all stops
  useEffect(() => {
    if (!map || fitted.current || !sortedStops.length) return
    fitted.current = true
    map.fitBounds(L.latLngBounds(sortedStops.map((s) => [s.lat, s.lng] as LatLng)), fitPadding)
  }, [map, sortedStops, fitPadding])

  // external focus requests (regroup "show", lists)
  useEffect(() => {
    if (!map || !mapFocus) return
    map.flyTo([mapFocus.lat, mapFocus.lng], mapFocus.zoom ?? 17, { duration: 0.8 })
  }, [map, mapFocus])

  // map lives in a hidden container while other tabs are open; layout also changes at breakpoints
  useEffect(() => {
    if (map && tab === 'map') setTimeout(() => map.invalidateSize(), 50)
  }, [map, tab, wide])

  const people = useMemo(
    () =>
      Object.values(locations)
        .filter((l) => profiles[l.user_id])
        .filter((l) => !(l.user_id === me?.id && myPos)) // I'm the blue dot when I have a live fix
        .map((l) => ({ loc: l, profile: profiles[l.user_id]! })),
    [locations, profiles, me?.id, myPos],
  )
  const liveRunners = Object.values(locations).filter((l) => now - new Date(l.updated_at).getTime() < config.staleAfterMs).length

  function centerOnMe() {
    if (!map) return
    const mine = myPos ?? (me ? locations[me.id] : undefined)
    if (!mine) return toast(t('noPosition'), 'info')
    map.flyTo([mine.lat, mine.lng], Math.max(map.getZoom(), 17), { duration: 0.7 })
  }

  function showEveryone() {
    if (!map) return
    const pts: LatLng[] = sortedStops.map((s) => [s.lat, s.lng])
    for (const l of Object.values(locations)) pts.push([l.lat, l.lng])
    if (myPos) pts.push([myPos.lat, myPos.lng])
    if (pts.length) map.flyToBounds(L.latLngBounds(pts), { ...fitPadding, duration: 0.7 })
  }

  const openNav = (s: Stop) => {
    navigator.vibrate?.(10)
    setNavStop(s)
  }
  const dist = nextStop && myPos ? distanceM(myPos, nextStop) : null
  const walk = dist != null ? t('minutesShort', { n: Math.max(1, Math.round(dist / 80)) }) : null

  return (
    <div className="cmm-map absolute inset-0" data-testid="map">
      <MapContainer ref={setMap} center={MUNICH} zoom={14} zoomControl={false} attributionControl={false} className="h-full w-full">
        <TileLayer
          /* standard OpenStreetMap tiles: no API key; darkened by .map-tiles-premium (index.css) */
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          className="map-tiles-premium"
          maxZoom={19}
        />
        <AttributionControl key={wide ? 'w' : 'n'} position={wide ? 'bottomright' : 'topleft'} prefix={false} />
        {cbc && <StageRouteLayer day={stageDay} padding={fitPadding} />}
        <RouteLine points={route.points} stops={sortedStops} currentStopId={nextStop?.id ?? null} />
        {sortedStops.map((s) => (
          <StopMarker key={s.id} stop={s} status={status[s.id] ?? 'upcoming'} isFinish={s.id === finishId} onSelect={selectStop} compact={zoom < 15} finishLabel={t('mapFinish')} />
        ))}
        {people.map(({ loc, profile }) => (
          <PersonMarker key={loc.user_id} loc={loc} profile={profile} now={now} agoLabel={ago(loc.updated_at, now)} isMe={profile.id === me?.id} bib={bibs[profile.id]} />
        ))}
        <MyPositionMarker />
        <ZoomWatcher onZoom={setZoom} />
      </MapContainer>

      {/* vignettes so floating chrome reads well over the map */}
      <div className="pointer-events-none absolute inset-0 z-[400] bg-[radial-gradient(120%_90%_at_60%_45%,transparent_55%,rgba(5,7,11,.6)_100%)]" />
      {!wide && <div className="pointer-events-none absolute inset-x-0 top-0 z-[400] h-36 bg-gradient-to-b from-ink-950/75 to-transparent" />}
      {!wide && <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[400] h-80 bg-gradient-to-t from-ink-950/85 via-ink-950/35 to-transparent" />}
      {wide && <div className="pointer-events-none absolute inset-y-0 left-0 z-[400] w-[440px] bg-gradient-to-r from-ink-950/70 to-transparent" />}

      {/* map controls: top-right */}
      <div
        className="chrome absolute right-3 z-[900] flex flex-col rounded-[1.25rem] p-1 md:right-6"
        style={wide ? { bottom: 40 } : { top: 'calc(var(--chrome-top) + 8px)' }}
      >
        <MapButton testId="btn-center-me" icon={<LocateFixed size={21} strokeWidth={2.1} />} label={t('centerOnMe')} onClick={centerOnMe} />
        <div className="mx-3 h-px bg-paper/10" />
        <MapButton testId="btn-show-all" icon={<Users size={21} strokeWidth={2.1} />} label={t('showEveryone')} onClick={showEveryone} />
      </div>

      {cbc && wide && (
        <div className="pointer-events-none absolute z-[900] flex max-w-[440px] flex-col gap-2" style={{ left: panelW + 48, right: 96, bottom: 28 }}>
          <div className="pointer-events-auto"><StageDayChips day={stageDay} onChange={setStageDay} /></div>
          <ElevationProfile day={stageDay} />
        </div>
      )}

      {wide ? (
        <RacePanel
          width={panelW}
          stops={sortedStops}
          status={status}
          splits={splits}
          nextStop={nextStop}
          finishId={finishId}
          doneCount={doneCount}
          km={km}
          runners={liveRunners}
          dist={dist}
          walk={walk}
          fallback={route.fallback && route.points.length > 1}
          onSelect={selectStop}
          onNavigate={openNav}
        />
      ) : (
        <>
          {route.fallback && route.points.length > 1 && (
            <div
              className="pointer-events-none absolute left-3 z-[900] flex items-center gap-1.5 rounded-full bg-ink-950/70 px-2.5 py-1 font-condensed text-[0.62rem] tracking-[0.12em] text-faint backdrop-blur-md"
              style={{ top: 'calc(var(--chrome-top) + 30px)' }}
            >
              <Route size={11} /> {t('routeFallback')}
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 z-[900] mx-auto flex max-w-xl flex-col gap-3 px-3" style={{ bottom: 'calc(var(--chrome-bottom) + 2px)' }}>
            <div className="pointer-events-auto self-start">
              <RegroupButton />
            </div>
            <GroupSpread />
            {cbc && (
              <>
                <div className="pointer-events-auto"><StageDayChips day={stageDay} onChange={setStageDay} /></div>
                <ElevationProfile day={stageDay} />
              </>
            )}
            <div className="chrome pointer-events-auto overflow-hidden rounded-[1.5rem]">
              <Segments stops={sortedStops} status={status} />
              {muc && nextStop && (
                <div className="px-3 pt-2" data-testid="next-boss">
                  <BossEncounter stop={nextStop} variant="compact" onClick={() => selectStop(nextStop.id)} />
                </div>
              )}
              {nextStop ? (
                <div className="flex items-stretch gap-3 p-3 pl-4">
                  <button className="pressable flex min-w-0 flex-1 items-center gap-3.5 text-left" onClick={() => selectStop(nextStop.id)} data-testid="next-stop">
                    {muc ? (
                      <span className="fb w-[3.1rem] shrink-0">
                        <MiniCard stop={nextStop} total={sortedStops.length} state="ok" className="!h-[4.1rem] !w-[3.1rem]" />
                      </span>
                    ) : (
                      <span className="flex w-[3.4rem] shrink-0 flex-col items-start">
                        <span className="font-condensed text-[0.6rem] tracking-[0.18em] text-race-400">CP</span>
                        <span className="numeral text-[2.7rem] text-paper">{nextStop.id === finishId ? '★' : two(nextStop.order)}</span>
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className={`eyebrow block !text-[0.62rem] ${muc ? 'whitespace-normal !tracking-[0.06em] !text-[0.55rem]' : 'truncate'}`}>{muc ? t('fieberNextLevel') : t('mapNextCheckpoint')}</span>
                      <span className={`mt-1 block font-display ${muc ? 'line-clamp-2 break-words text-[0.95rem] leading-[1.15]' : 'truncate text-[1.3rem]'}`}>{nextStop.name}</span>
                      <span className="mt-1 block truncate text-[0.85rem] text-muted">
                        {dist != null ? (
                          <span className="tnum">
                            <b className="font-semibold text-paper">{formatDistance(dist)}</b> · {walk}
                          </span>
                        ) : (
                          <span className="font-serif text-[0.98rem]">{nextStop.subtitle}</span>
                        )}
                      </span>
                    </span>
                  </button>
                  <button
                    className="btn-primary !h-auto !min-h-[60px] shrink-0 !rounded-[1.1rem] !px-4 max-[429px]:!w-[60px] max-[429px]:!px-0"
                    onClick={() => openNav(nextStop)}
                    data-testid="btn-navigate"
                    aria-label={t('navigateTo', { name: nextStop.name })}
                  >
                    <Navigation size={19} strokeWidth={2.4} />
                    <span className="max-[429px]:hidden">{t('navigateNext')}</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-3 px-4 py-5">
                  <span className="text-2xl">★</span>
                  <span className="font-display text-[1.3rem] text-gold-400">{t('tourDone')}</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* sheets render on <body> so they sit above the rail / header / dock */}
      {createPortal(
        <>
          <StopSheet />
          {navStop && <NavChooser stop={navStop} onClose={() => setNavStop(null)} />}
        </>,
        document.body,
      )}
    </div>
  )
}

/** 9-segment course progress strip */
function Segments({ stops, status, className = '' }: { stops: Stop[]; status: Record<number, StopStatus>; className?: string }) {
  return (
    <div className={`flex gap-[3px] ${className}`} aria-hidden>
      {stops.map((s) => (
        <span
          key={s.id}
          className={`h-[3px] flex-1 transition-colors duration-500 ${status[s.id] === 'done' ? 'bg-sky-400' : status[s.id] === 'current' ? 'bg-race-500' : 'bg-paper/12'}`}
        />
      ))}
    </div>
  )
}

/** ≥768px: race panel floating at the left of the map */
function RacePanel({
  width,
  stops,
  status,
  splits,
  nextStop,
  finishId,
  doneCount,
  km,
  runners,
  dist,
  walk,
  fallback,
  onSelect,
  onNavigate,
}: {
  width: number
  stops: Stop[]
  status: Record<number, StopStatus>
  splits: Record<number, string>
  nextStop: Stop | null
  finishId: number | undefined
  doneCount: number
  km: number
  runners: number
  dist: number | null
  walk: string | null
  fallback: boolean
  onSelect: (id: number) => void
  onNavigate: (s: Stop) => void
}) {
  const t = useT()
  const muc = useApp((s) => s.edition) === 'muenchen'
  return (
    <section
      className="chrome absolute left-6 z-[900] flex animate-rise flex-col overflow-hidden rounded-[1.6rem]"
      style={{ width, top: 'max(24px, calc(var(--chrome-top) - 4px))', maxHeight: 'calc(100% - max(24px, calc(var(--chrome-top) - 4px)) - 24px)' }}
      aria-label={t('mapCourse')}
    >
      {/* header */}
      <div className="px-5 pt-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 eyebrow !text-paper-dim">
            <span className="relative flex h-2 w-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-race-500 opacity-75" />
              <span className="relative h-2 w-2 rounded-full bg-race-500" />
            </span>
            {t('mapLive')}
          </span>
          <BroadcastClock />
        </div>
        <div className="mt-4 grid grid-cols-3 divide-x divide-paper/10 border-y border-paper/10 py-3">
          <PanelStat value={`${doneCount}`} of={`${stops.length}`} label={t('mapCheckpoints')} />
          <PanelStat value={`${formatKm(km)}`} unit="km" label={t('mapCourse')} />
          <PanelStat value={`${runners}`} label={t('mapRunners')} />
        </div>
      </div>

      {/* next checkpoint */}
      <div className="px-5 pb-5 pt-4">
        <Segments stops={stops} status={status} className="mb-4" />
        {muc && nextStop && (
          <div className="mb-4" data-testid="next-boss">
            <BossEncounter stop={nextStop} variant="compact" onClick={() => onSelect(nextStop.id)} />
          </div>
        )}
        {nextStop ? (
          <>
            <button className="pressable flex w-full items-start gap-4 text-left" onClick={() => onSelect(nextStop.id)} data-testid="next-stop">
              {muc ? (
                <span className="fb shrink-0">
                  <MiniCard stop={nextStop} total={stops.length} state="ok" className="!h-[5.6rem] !w-[4.2rem]" />
                </span>
              ) : (
                <span className="flex shrink-0 flex-col">
                  <span className="font-condensed text-[0.62rem] tracking-[0.2em] text-race-400">CP</span>
                  <span className="numeral text-[3rem] lg:text-[3.6rem]">{nextStop.id === finishId ? '★' : two(nextStop.order)}</span>
                </span>
              )}
              <span className="min-w-0 flex-1 pt-1">
                <span className={`eyebrow block !text-[0.62rem] ${muc ? 'whitespace-normal !tracking-[0.06em] !text-[0.55rem]' : ''}`}>{muc ? t('fieberNextLevel') : t('mapNextCheckpoint')}</span>
                <span className={`mt-1.5 block font-display leading-[0.95] ${muc ? 'break-words text-[1rem] leading-[1.15]' : 'text-[1.45rem]'}`}>{nextStop.name}</span>
                {nextStop.subtitle && <span className="mt-1.5 block truncate font-serif text-[1.02rem] text-paper-dim">{nextStop.subtitle}</span>}
              </span>
            </button>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex min-w-0 flex-1 gap-4 lg:gap-5">
                <div className="whitespace-nowrap">
                  <div className="numeral text-[1.1rem] lg:text-[1.25rem]">{dist != null ? formatDistance(dist) : '—'}</div>
                  <div className="eyebrow mt-1 !text-[0.58rem]">{t('mapDistance')}</div>
                </div>
                <div className="whitespace-nowrap">
                  <div className="numeral text-[1.1rem] lg:text-[1.25rem]">{walk ?? '—'}</div>
                  <div className="eyebrow mt-1 !text-[0.58rem]">{t('mapWalk')}</div>
                </div>
              </div>
              <button className="btn-primary !min-h-[54px] shrink-0 !px-4 lg:!px-5" onClick={() => onNavigate(nextStop)} data-testid="btn-navigate" aria-label={t('navigateTo', { name: nextStop.name })}>
                <Navigation size={18} strokeWidth={2.4} /> {t('navigateNext')}
              </button>
            </div>
          </>
        ) : (
          <div className="py-2">
            <div className="font-display text-[1.6rem] text-gold-400">{t('tourDone')}</div>
            <div className="mt-1 font-serif text-[1.05rem] text-paper-dim">{t('mapAllDone')}</div>
          </div>
        )}
      </div>

      {/* checkpoint list */}
      <ol className="min-h-0 flex-1 overflow-y-auto border-t border-paper/10 py-1.5">
        {stops.map((s) => {
          const st = status[s.id]
          const isFinish = s.id === finishId
          return (
            <li key={s.id}>
              <button
                onClick={() => onSelect(s.id)}
                className={`group flex w-full items-center gap-3.5 px-5 py-2.5 text-left transition-colors hover:bg-paper/[0.04] ${st === 'current' ? 'bg-race-500/[0.08]' : ''}`}
              >
                <span className={`numeral w-6 text-[0.8rem] ${st === 'current' ? 'text-race-400' : 'text-faint'}`}>{two(s.order)}</span>
                <Lozenge status={st} finish={isFinish} />
                <span className="min-w-0 flex-1">
                  <span className={`block truncate text-[0.95rem] font-semibold ${st === 'done' ? 'text-paper-dim' : 'text-paper'}`}>{s.name}</span>
                  <span className="block truncate font-serif text-[0.9rem] text-muted">{s.subtitle}</span>
                </span>
                {st === 'done' ? (
                  <span className="numeral flex items-center gap-1 text-[0.85rem] text-sky-300">
                    <Check size={13} strokeWidth={3} />
                    {splits[s.id] ? clock(splits[s.id]) : ''}
                  </span>
                ) : st === 'current' ? (
                  <span className="rounded-md bg-race-500 px-1.5 py-0.5 font-condensed text-[0.6rem] tracking-[0.14em] text-white">{t('stopCurrent')}</span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ol>

      {/* footer: SOS */}
      <div className="flex flex-wrap items-center gap-3 border-t border-paper/10 px-5 py-3.5">
        <RegroupButton />
        <div className="basis-full empty:hidden"><GroupSpread /></div>
        <div className="min-w-0 flex-1">
          <div className="font-condensed text-[0.78rem] tracking-[0.12em]">{t('mapLost')}</div>
          <div className="truncate font-serif text-[0.95rem] text-muted">{fallback ? t('routeFallback') : t('regroup')}</div>
        </div>
      </div>
    </section>
  )
}

function PanelStat({ value, of, unit, label }: { value: string; of?: string; unit?: string; label: string }) {
  return (
    <div className="min-w-0 px-3 first:pl-0">
      <div className="numeral truncate text-[1.5rem]">
        {value}
        {of && <span className="ml-0.5 text-[0.55em] tracking-normal text-faint">/{of}</span>}
        {unit && <span className="ml-1 text-[0.55em] tracking-normal text-faint">{unit}</span>}
      </div>
      <div className="eyebrow mt-1.5 truncate !text-[0.58rem]">{label}</div>
    </div>
  )
}

/** live race clock (HH:MM, ticking colon) */
function BroadcastClock() {
  const [d, setD] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setD(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return (
    <span className="numeral text-[0.95rem] text-paper-dim" aria-label={`${hh}:${mm}`}>
      {hh}
      <span className={d.getSeconds() % 2 ? 'opacity-30' : ''}>:</span>
      {mm}
    </span>
  )
}

function Lozenge({ status, finish }: { status: StopStatus | undefined; finish: boolean }) {
  const cls =
    status === 'done'
      ? 'bg-sky-400'
      : status === 'current'
        ? 'bg-race-500 shadow-[0_0_0_3px_rgba(255,61,46,.25)]'
        : finish
          ? 'bg-[repeating-conic-gradient(#0a0d13_0%_25%,#f3eee4_0%_50%)] bg-[length:6px_6px] ring-1 ring-paper/70'
          : 'bg-ink-950 ring-1 ring-paper/50'
  return <span className={`h-2.5 w-2.5 shrink-0 rotate-45 rounded-[2px] ${cls}`} aria-hidden />
}

function ZoomWatcher({ onZoom }: { onZoom: (z: number) => void }) {
  const map = useMapEvents({ zoomend: () => onZoom(map.getZoom()) })
  useEffect(() => onZoom(map.getZoom()), [map, onZoom])
  return null
}

function MapButton({ icon, label, onClick, testId }: { icon: ReactNode; label: string; onClick: () => void; testId: string }) {
  return (
    <button
      onClick={onClick}
      data-testid={testId}
      aria-label={label}
      className="flex h-[60px] w-[62px] flex-col items-center justify-center gap-1.5 rounded-[1rem] text-paper transition hover:bg-paper/[0.06] active:scale-90"
    >
      {icon}
      <span className="max-w-[58px] truncate font-condensed text-[0.56rem] leading-none tracking-[0.1em] text-muted">{label}</span>
    </button>
  )
}
