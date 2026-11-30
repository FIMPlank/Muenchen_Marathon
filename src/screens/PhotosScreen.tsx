import { useEffect, useMemo, useRef, useState } from 'react'
import { Camera, CloudUpload, PenLine, RotateCw } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { useUploads } from '../store/uploadStore'
import { enqueuePhotos } from '../lib/uploadQueue'
import { bibNumbers, formatBib } from '../lib/brand'
import { Avatar } from '../components/Avatar'
import { PhotoViewer } from '../components/PhotoViewer'
import { Spinner } from '../components/photos/PhotoTile'
import { Gallery, useGalleryGroups } from '../components/photos/Gallery'
import { SectionHeader } from '../components/ui/SectionHeader'

export function PhotosScreen() {
  const t = useT()
  const photosById = useApp((s) => s.photos)
  const stops = useApp((s) => s.stops)
  const profiles = useApp((s) => s.profiles)
  const input = useRef<HTMLInputElement>(null)
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false)
  const [stopFilter, setStopFilter] = useState<number | null>(null)
  const [personFilter, setPersonFilter] = useState<string | null>(null)
  const [viewer, setViewer] = useState<number | null>(null)

  const bibs = useMemo(() => bibNumbers(profiles), [profiles])
  const total = Object.keys(photosById).length
  const filtered = useMemo(
    () => Object.values(photosById).filter((p) => (stopFilter == null || p.stop_id === stopFilter) && (personFilter == null || p.user_id === personFilter)),
    [photosById, stopFilter, personFilter],
  )
  const { groups, order } = useGalleryGroups(filtered, stops)
  const people = useMemo(() => {
    const ids = new Set(Object.values(photosById).map((p) => p.user_id))
    return Object.values(profiles)
      .filter((p) => ids.has(p.id))
      .sort((a, b) => (bibs[a.id] ?? 0) - (bibs[b.id] ?? 0))
  }, [photosById, profiles, bibs])
  const countByStop = useMemo(() => {
    const m: Record<number, number> = {}
    for (const p of Object.values(photosById)) if (p.stop_id != null) m[p.stop_id] = (m[p.stop_id] ?? 0) + 1
    return m
  }, [photosById])

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    navigator.vibrate?.(10)
    try {
      const n = await enqueuePhotos([...files], caption)
      if (n) setCaption('')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <section className="px-4 pb-10 pt-2 md:px-4 md:pt-4">
      <SectionHeader
        as="h1"
        index="04"
        kicker={
          <>
            {t('photoKicker')}
            <span className="hidden md:inline lg:hidden">
              {' '}· {total} {t('photoCount')}
            </span>
          </>
        }
        title={t('photoTitle')}
        lead={t('photoLead')}
        className="stagger"
        right={
          <div className="text-right md:hidden lg:block">
            <div className="numeral text-[clamp(2.6rem,9vw,5.2rem)] text-paper">{String(total).padStart(2, '0')}</div>
            <div className="eyebrow mt-1.5">{t('photoCount')}</div>
          </div>
        }
      />

      <div className="mt-7 grid items-start gap-4 md:mt-10 lg:grid-cols-12 lg:gap-6">
        {/* capture module */}
        <div className="stagger surface-raised space-y-3 p-3 lg:col-span-5" style={{ ['--i' as string]: 1 }}>
          <input ref={input} type="file" accept="image/*" capture="environment" multiple className="hidden" data-testid="camera-input" onChange={(e) => onFiles(e.target.files)} />
          <button
            className="pressable group relative flex min-h-[92px] w-full items-center gap-4 overflow-hidden rounded-[1rem] bg-race-500 px-4 text-left text-white shadow-[0_1px_0_rgba(255,255,255,.25)_inset,0_18px_36px_-16px_rgba(255,61,46,.85)] hover:bg-race-400 disabled:opacity-60"
            onClick={() => input.current?.click()}
            disabled={busy}
            data-testid="camera-button"
          >
            {/* speed lines */}
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-25 [background:repeating-linear-gradient(115deg,transparent_0_14px,rgba(255,255,255,.5)_14px_16px)] [mask-image:linear-gradient(90deg,transparent,#000)]" />
            <span className="relative flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-paper text-race-600 shadow-[0_8px_20px_-8px_rgba(0,0,0,.6)] transition-transform group-active:scale-90">
              {busy ? <Spinner size={28} /> : <Camera size={28} strokeWidth={2.2} />}
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="block font-display text-[1.25rem] leading-[0.95] [font-stretch:100%] sm:text-[1.4rem] sm:[font-stretch:118%] lg:text-[1.25rem] lg:[font-stretch:100%] xl:text-[1.4rem] xl:[font-stretch:118%]">{busy ? t('uploading') : t('takePhotoLong')}</span>
              <span className="mt-1.5 block font-serif text-[0.98rem] leading-tight text-white/80">{t('photoCaptureHint')}</span>
            </span>
          </button>
          <label className="relative block">
            <PenLine size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
            <input className="input !pl-11" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder={t('captionPlaceholder')} maxLength={140} enterKeyHint="done" />
          </label>
          <UploadStatus />
        </div>

        {/* filters */}
        <div className="stagger min-w-0 space-y-4 lg:col-span-7 lg:pt-1" style={{ ['--i' as string]: 2 }}>
          <FilterRow label={t('filterAllStops')}>
            <Chip active={stopFilter == null} onClick={() => setStopFilter(null)}>
              {t('filterAllStops')}
            </Chip>
            {[...stops]
              .sort((a, b) => a.order - b.order)
              .map((s) => {
                const on = stopFilter === s.id
                const n = countByStop[s.id] ?? 0
                return (
                  <Chip key={s.id} active={on} onClick={() => setStopFilter(on ? null : s.id)} dim={!n && !on} title={s.name}>
                    <span className={`numeral text-[0.95rem] ${on ? 'text-race-600' : 'text-race-500'}`}>{String(s.order).padStart(2, '0')}</span>
                    <span className="max-w-[9rem] truncate">{s.name}</span>
                    {n > 0 && <span className={`numeral text-[0.78rem] ${on ? 'text-ink-700' : 'text-faint'}`}>{n}</span>}
                  </Chip>
                )
              })}
          </FilterRow>
          {people.length > 0 && (
            <FilterRow label={t('filterAllPeople')}>
              <Chip active={personFilter == null} onClick={() => setPersonFilter(null)}>
                {t('filterAllPeople')}
              </Chip>
              {people.map((p) => {
                const on = personFilter === p.id
                return (
                  <Chip key={p.id} active={on} onClick={() => setPersonFilter(on ? null : p.id)} avatar>
                    <Avatar profile={p} size={30} />
                    <span className="max-w-[8rem] truncate">{p.display_name}</span>
                    <span className={`numeral text-[0.78rem] ${on ? 'text-ink-700' : 'text-faint'}`}>#{formatBib(bibs[p.id])}</span>
                  </Chip>
                )
              })}
            </FilterRow>
          )}
        </div>
      </div>

      <div className="mt-10 md:mt-14">
        {order.length === 0 ? (
          <Empty onShoot={() => input.current?.click()} filtered={total > 0} />
        ) : (
          <Gallery groups={groups} order={order} bibs={bibs} onOpen={setViewer} />
        )}
      </div>

      {viewer != null && <PhotoViewer photos={order} index={viewer} onIndex={setViewer} onClose={() => setViewer(null)} />}
    </section>
  )
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="-mx-4 md:mx-0" role="group" aria-label={label}>
      <div className="no-scrollbar fade-x flex gap-2 overflow-x-auto px-4 py-0.5 md:flex-wrap md:overflow-visible md:px-0 md:[mask-image:none]">{children}</div>
    </div>
  )
}

function Chip({ active, onClick, avatar = false, dim = false, title, children }: { active: boolean; onClick: () => void; avatar?: boolean; dim?: boolean; title?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} title={title} className={`chip shrink-0 ${avatar ? '!pl-1.5' : ''} ${active ? 'chip-on' : ''} ${dim ? 'opacity-55' : ''}`}>
      {children}
    </button>
  )
}

function Empty({ onShoot, filtered }: { onShoot: () => void; filtered: boolean }) {
  const t = useT()
  return (
    <div className="stagger relative overflow-hidden rounded-[1.5rem] border border-dashed border-paper/15 px-6 py-14 text-center md:py-20">
      <div aria-hidden className="bg-rauten pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(60%_60%_at_50%_50%,#000,transparent)]" />
      <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full ring-1 ring-paper/20">
        <span className="absolute inset-2 rounded-full ring-1 ring-race-500/50" />
        <Camera size={30} className="text-paper" />
      </div>
      <p className="relative mx-auto mt-6 max-w-md font-serif text-[clamp(1.7rem,5vw,2.4rem)] leading-[1.05] text-paper">{filtered ? t('noPhotos') : t('photoEmptyTitle')}</p>
      <p className="relative mt-3 font-condensed text-[0.8rem] tracking-[0.16em] text-muted">{t('photoEmptyLead')}</p>
      <button className="btn-primary relative mt-7" onClick={onShoot}>
        <Camera size={18} /> {t('takePhoto')}
      </button>
    </div>
  )
}

function UploadStatus() {
  const t = useT()
  const items = useUploads((s) => s.items)
  const retryNow = useUploads((s) => s.retryNow)
  const [now, setNow] = useState(Date.now())
  const failing = items.filter((i) => i.status === 'failed')
  useEffect(() => {
    if (!failing.length) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [failing.length])
  if (!items.length) return null
  const uploading = items.some((i) => i.status === 'uploading')
  const nextRetry = failing.length ? Math.max(0, Math.ceil((Math.min(...failing.map((f) => f.nextAttemptAt)) - now) / 1000)) : 0
  const showFail = failing.length > 0 && !uploading
  return (
    <div className={`relative flex animate-fade-in items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 ${showFail ? 'border-race-500/40 bg-race-700/20' : 'border-paper/10 bg-ink-950/60'}`} data-testid="upload-status" aria-live="polite">
      {uploading && <span aria-hidden className="absolute inset-x-0 bottom-0 h-[2px] animate-shimmer bg-[linear-gradient(90deg,transparent,#3e9bf7,transparent)] bg-[length:200%_100%]" />}
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${showFail ? 'bg-race-500/20 text-race-300' : 'bg-sky-500/15 text-sky-300'}`}>
        {uploading ? <Spinner size={20} /> : <CloudUpload size={18} />}
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="font-condensed text-[0.82rem] tracking-[0.12em] text-paper">{t('uploadQueue', { n: items.length })}</div>
        <div className={`tnum mt-0.5 text-[0.82rem] ${showFail ? 'text-race-300' : 'text-muted'}`}>{showFail ? t('uploadFailedRetry', { s: nextRetry }) : t('uploading')}</div>
      </div>
      {failing.length > 0 && (
        <button className="btn-paper !min-h-11 shrink-0 !px-4 !text-[0.78rem]" onClick={retryNow}>
          <RotateCw size={15} strokeWidth={2.4} /> {t('uploadRetryNow')}
        </button>
      )}
    </div>
  )
}
