import { useMemo, useState } from 'react'
import { Beer, Camera, Check, Clock3, MapPin, Navigation, Plus, Wine, X } from 'lucide-react'
import { BottomSheet } from './BottomSheet'
import { WeissbierJoker } from './checklist/WeissbierJoker'
import { Avatar } from './Avatar'
import { BreweryCard } from './cards/BreweryCard'
import { BossEncounter } from './bosses/BossEncounter'
import { NavChooser } from './map/NavChooser'
import { CbcStopActions } from './rennbuch/CbcStopActions'
import { useT } from '../i18n'
import { stopStatuses, useApp } from '../store/appStore'
import { distanceM, formatDistance } from '../lib/geo'
import { bibNumbers, clock, formatBib } from '../lib/brand'
import { usePhotoUrl } from '../hooks/usePhotoUrl'
import type { Photo, Profile } from '../lib/backend/types'

/** Checkpoint detail: editorial header, hero Verpflegung (Glühwein) toggle, check-in split, treats, runners, photos. */
export function StopSheet() {
  const t = useT()
  const stopId = useApp((s) => s.selectedStopId)
  const stops = useApp((s) => s.stops)
  const me = useApp((s) => s.me)
  const checklist = useApp((s) => s.checklist)
  const photos = useApp((s) => s.photos)
  const profiles = useApp((s) => s.profiles)
  const myPos = useApp((s) => s.myPosition)
  const selectStop = useApp((s) => s.selectStop)
  const toggleGluehwein = useApp((s) => s.toggleGluehwein)
  const checkIn = useApp((s) => s.checkIn)
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const toggleMass = useApp((s) => s.toggleMass)
  const addTreat = useApp((s) => (s.edition === 'muenchen' ? s.addBrotzeit : s.addTreat))
  const removeEntry = useApp((s) => s.removeEntry)
  const setTab = useApp((s) => s.setTab)
  const [navOpen, setNavOpen] = useState(false)
  const [custom, setCustom] = useState('')

  const stop = stops.find((s) => s.id === stopId) ?? null
  const status = useMemo(() => stopStatuses(stops, checklist, me?.id), [stops, checklist, me?.id])
  const bibs = useMemo(() => bibNumbers(profiles), [profiles])

  const here = useMemo(() => Object.values(checklist).filter((c) => c.stop_id === stopId), [checklist, stopId])
  const mine = here.filter((c) => c.user_id === me?.id)
  const myGluehwein = mine.find((c) => c.kind === (muc ? 'mass' : 'gluehwein'))
  const myCheckin = mine.find((c) => c.kind === 'checkin')
  const myTreats = mine.filter((c) => c.kind === (muc ? 'brotzeit' : 'treat'))
  const visitors = useMemo(() => {
    const ids = [...new Set(here.map((c) => c.user_id))]
    return ids.map((id) => profiles[id]).filter(Boolean) as Profile[]
  }, [here, profiles])
  const stopPhotos = useMemo(
    () => Object.values(photos).filter((p) => p.stop_id === stopId).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [photos, stopId],
  )

  if (!stop) return null
  const st = status[stop.id]
  const isFinish = stop.order === Math.max(...stops.map((s) => s.order))
  const presets = t(muc ? 'muenchenRuleBrotzeitPresets' : 'treatPresets').split(',')
  const foodName = muc ? t('muenchenRuleBrotzeit') : t('treats')
  const statusLabel = st === 'done' ? t('stopDone') : st === 'current' ? t('stopCurrent') : t('stopUpcoming')
  const statusTone = st === 'done' ? 'text-sky-300' : st === 'current' ? 'text-race-400' : 'text-muted'
  const dist = myPos ? distanceM(myPos, stop) : null
  const num = String(stop.order).padStart(2, '0')

  const toggle = () => {
    navigator.vibrate?.(12)
    if (muc) toggleMass(stop.id)
    else toggleGluehwein(stop.id)
  }

  return (
    <>
      <BottomSheet
        open={!navOpen}
        onClose={() => selectStop(null)}
        testId="stop-sheet"
        eyebrow={
          <span className="flex items-center gap-2 text-muted">
            <span>{isFinish ? t('mapFinish') : `${t('mapCheckpoint')} ${num}`}</span>
            <span className="h-1 w-1 rounded-full bg-paper/30" />
            <span className={statusTone}>{statusLabel}</span>
          </span>
        }
        title={<span className="block">{stop.name}</span>}
      >
        <div className="flex flex-col gap-6 pb-2">
          {(muc || (cbc && stop.kind === 'summit')) && <BossEncounter stop={stop} variant="full" />}

          {/* lead + race stats */}
          <div>
            {stop.subtitle && <p className="pt-0.5 font-serif text-[1.2rem] leading-snug text-paper-dim">{stop.subtitle}</p>}
            <div className="mt-4 grid grid-cols-3 divide-x divide-paper/10 border-y border-paper/10 py-3">
              <Fact label={t('mapCheckpoint')} value={isFinish ? '★' : num} />
              <Fact label={t('mapDistance')} value={dist != null ? formatDistance(dist) : '—'} />
              <Fact label={t('mapWalk')} value={dist != null ? t('minutesShort', { n: Math.max(1, Math.round(dist / 80)) }) : '—'} />
            </div>
          </div>

          {/* München: the brewery as a big collectible card with the Maß button */}
          {muc && (
            <BreweryCard stop={stop} total={stops.length} status={st} has={!!myGluehwein} faceUp big toggleTestId="stop-mass-toggle" onToggle={toggle}>
              <WeissbierJoker stopId={stop.id} compact />
            </BreweryCard>
          )}

          {/* hero: Verpflegung / Glühwein */}
          {cbc && <CbcStopActions stop={stop} />}

          {!muc && !cbc && (
          <button
            data-testid={muc ? 'stop-mass-toggle' : 'stop-gluehwein-toggle'}
            aria-pressed={!!myGluehwein}
            onClick={toggle}
            className={`pressable relative flex min-h-[108px] w-full items-center gap-4 overflow-hidden rounded-[1.4rem] px-5 text-left ${
              myGluehwein ? 'bg-sky-400 text-ink-950 shadow-[0_20px_40px_-20px_rgba(62,155,247,.9)]' : 'surface-raised ring-accent'
            }`}
          >
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${myGluehwein ? 'bg-ink-950/10' : 'bg-race-500 text-white'}`}>
              {muc ? <Beer size={28} strokeWidth={2} /> : <Wine size={28} strokeWidth={2} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`eyebrow block !tracking-[0.18em] ${myGluehwein ? '!text-ink-700' : '!text-race-400'}`}>{t('mapRefreshment')}</span>
              <span className="mt-1.5 block font-display text-[1.3rem]">{muc ? t('muenchenRuleMass') : t('gluehwein')}</span>
              <span className={`mt-1 block font-serif text-[0.98rem] leading-snug ${myGluehwein ? 'text-ink-700' : 'text-muted'}`}>{muc ? t('muenchenRuleMassHint') : t('gluehweinHint')}</span>
            </span>
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                myGluehwein ? 'animate-pop bg-ink-950 text-sky-300' : 'border-2 border-dashed border-paper/30'
              }`}
            >
              {myGluehwein && <Check size={24} strokeWidth={3} />}
            </span>
          </button>
          )}

          {/* check-in split */}
          {myCheckin ? (
            <div className="flex items-center gap-3 rounded-2xl border border-sky-400/30 bg-sky-500/10 px-4 py-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-400 text-ink-950">
                <Check size={18} strokeWidth={3} />
              </span>
              <span className="flex-1 font-condensed text-[0.95rem] tracking-[0.08em] text-sky-200">{t('checkedIn')}</span>
              <span className="numeral flex items-center gap-1.5 text-[1.3rem] text-sky-300">
                <Clock3 size={16} strokeWidth={2.4} /> {clock(myCheckin.created_at)}
              </span>
            </div>
          ) : (
            <button className="btn-outline w-full" onClick={() => checkIn(stop.id)} data-testid="stop-checkin">
              <MapPin size={19} className="text-sky-400" /> {t('checkInManually')}
            </button>
          )}

          {/* treats */}
          {!cbc && <section>
            <Label>{foodName}</Label>
            {myTreats.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {myTreats.map((c) => (
                  <button key={c.id} className="chip chip-on animate-pop" onClick={() => removeEntry(c.id)} aria-label={`${t('remove')}: ${c.label ?? ''}`}>
                    {c.label ?? foodName} <X size={15} strokeWidth={2.6} className="opacity-60" />
                  </button>
                ))}
              </div>
            )}
            <div className="no-scrollbar fade-x -mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
              {presets.map((p) => (
                <button key={p} className="chip shrink-0" onClick={() => addTreat(p, stop.id)}>
                  <Plus size={15} strokeWidth={2.6} className="text-race-400" /> {p}
                </button>
              ))}
            </div>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!custom.trim()) return
                addTreat(custom, stop.id)
                setCustom('')
              }}
            >
              <input className="input flex-1" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t('treatLabelPlaceholder')} maxLength={40} enterKeyHint="done" />
              <button className={`${custom.trim() ? 'btn-paper' : 'btn-outline'} !w-14 !px-0`} type="submit" disabled={!custom.trim()} aria-label={t('add')}>
                <Plus size={22} strokeWidth={2.6} />
              </button>
            </form>
          </section>}

          {/* runners who passed here */}
          {visitors.length > 0 && (
            <section>
              <Label>{t('whoWasHere')}</Label>
              <div className="flex flex-wrap gap-2">
                {visitors.map((p) => (
                  <span key={p.id} className={`flex items-center gap-2 rounded-full py-1 pl-1 pr-3 ${p.id === me?.id ? 'bg-paper text-ink-950' : 'bg-paper/[0.06]'}`}>
                    <Avatar profile={p} size={30} />
                    <span className={`numeral text-[0.82rem] ${p.id === me?.id ? 'text-race-600' : 'text-faint'}`}>{formatBib(bibs[p.id])}</span>
                    <span className="font-condensed text-[0.85rem] tracking-[0.06em]">{p.id === me?.id ? t('you') : p.display_name}</span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* photos */}
          <section>
            <Label>{t('stopPhotos')}</Label>
            {stopPhotos.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-dashed border-paper/15 px-4 py-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-paper/5 text-muted">
                  <Camera size={19} />
                </span>
                <span className="font-serif text-[1.05rem] text-muted">{t('noPhotosHere')}</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {stopPhotos.slice(0, 9).map((p) => (
                  <Thumb
                    key={p.id}
                    photo={p}
                    onClick={() => {
                      selectStop(null)
                      setTab('photos')
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          <button className="btn-primary !min-h-16 w-full" onClick={() => setNavOpen(true)}>
            <Navigation size={20} strokeWidth={2.4} /> {t('navigateNext')}
          </button>
        </div>
      </BottomSheet>
      {navOpen && <NavChooser stop={stop} onClose={() => setNavOpen(false)} />}
    </>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-3 first:pl-0 last:pr-0">
      <div className="numeral truncate text-[1.45rem]">{value}</div>
      <div className="eyebrow mt-1.5 truncate !text-[0.62rem]">{label}</div>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-3 flex items-center gap-3">
      <span className="eyebrow">{children}</span>
      <span className="h-px flex-1 bg-paper/10" />
    </h3>
  )
}

function Thumb({ photo, onClick }: { photo: Photo; onClick: () => void }) {
  const url = usePhotoUrl(photo)
  return (
    <button onClick={onClick} className="pressable aspect-square overflow-hidden rounded-xl bg-ink-800">
      {url ? (
        <img src={url} alt={photo.caption ?? ''} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <span className="flex h-full items-center justify-center text-faint">
          <Camera size={22} />
        </span>
      )}
    </button>
  )
}
