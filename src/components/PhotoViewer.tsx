import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Download, MapPin, Share2, Trash2, X } from 'lucide-react'
import { bibNumbers, clock, formatBib } from '../lib/brand'
import { useWide } from '../hooks/useMediaQuery'
import { useAgo, useT } from '../i18n'
import { useApp } from '../store/appStore'
import { backend } from '../lib/backend'
import type { Photo } from '../lib/backend/types'
import { getPhotoUrl, usePhotoUrl } from '../hooks/usePhotoUrl'
import { isPendingPhoto } from '../lib/uploadQueue'
import { Avatar } from './Avatar'
import { Spinner } from './photos/PhotoTile'
import { RaceBib } from './brand/RaceBib'

async function photoFile(p: Photo): Promise<File> {
  const url = await getPhotoUrl(p)
  const blob = await (await fetch(url)).blob()
  const d = new Date(p.created_at)
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`
  return new File([blob], `christkindl-marathon-${stamp}-${p.id.slice(0, 6)}.jpg`, { type: blob.type || 'image/jpeg' })
}

const isIOS = typeof navigator !== 'undefined' && /iP(hone|ad|od)/.test(navigator.userAgent)

/** full-screen swipe viewer */
export function PhotoViewer({ photos, index, onIndex, onClose }: { photos: Photo[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const t = useT()
  const ago = useAgo()
  const me = useApp((s) => s.me)
  const profiles = useApp((s) => s.profiles)
  const stops = useApp((s) => s.stops)
  const removePhotoLocal = useApp((s) => s.removePhotoLocal)
  const toast = useApp((s) => s.toast)
  const photo = photos[index]
  const url = usePhotoUrl(photo)
  const [dx, setDx] = useState(0)
  const [anim, setAnim] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const wide = useWide()
  const strip = useRef<HTMLDivElement>(null)

  // keep the active filmstrip thumb in view
  useEffect(() => {
    strip.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [index])

  /** slide current photo out, then switch (new one fades/slides in via key) */
  const go = (d: number) => {
    const n = index + d
    if (n < 0 || n >= photos.length) {
      setAnim(true)
      setDx(0)
      return
    }
    setAnim(true)
    setDx(d > 0 ? -window.innerWidth : window.innerWidth)
    window.setTimeout(() => {
      setAnim(false)
      setDx(0)
      onIndex(n)
    }, 180)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (!photo) onClose()
  }, [photo, onClose])
  if (!photo) return null

  const author = profiles[photo.user_id]
  const stop = stops.find((s) => s.id === photo.stop_id)
  const pending = isPendingPhoto(photo)
  const canShareFiles = typeof navigator !== 'undefined' && 'share' in navigator && 'canShare' in navigator

  const download = async () => {
    setBusy(true)
    try {
      const file = await photoFile(photo)
      if (isIOS && canShareFiles && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] })
      } else {
        const a = document.createElement('a')
        const href = URL.createObjectURL(file)
        a.href = href
        a.download = file.name
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(href), 10_000)
      }
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const share = async () => {
    setBusy(true)
    try {
      const file = await photoFile(photo)
      if (canShareFiles && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: photo.caption ?? undefined })
      else await download()
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm(t('confirmDeletePhoto'))) return
    setBusy(true)
    try {
      await backend.deletePhoto(photo)
      removePhotoLocal(photo.id)
    } catch (e) {
      toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
    } finally {
      setBusy(false)
    }
  }

  const mine = me?.id === photo.user_id && !pending
  const bib = bibNumbers(profiles)[photo.user_id]
  const pad = (n: number) => String(n).padStart(2, '0')

  const actions = (
    <div className="space-y-2">
      <button className="btn-primary !min-h-14 w-full" onClick={download} disabled={busy} data-testid="photo-download">
        <Download size={19} strokeWidth={2.3} /> {t('download')}
      </button>
      <div className={`grid gap-2 ${mine ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button className="btn-outline !min-h-14 !px-2" onClick={share} disabled={busy}>
          <Share2 size={19} /> {t('share')}
        </button>
        {mine && (
          <button className="btn-outline !min-h-14 !border-race-500/40 !px-2 !text-race-300" onClick={remove} disabled={busy}>
            <Trash2 size={19} /> {t('deletePhoto')}
          </button>
        )}
      </div>
    </div>
  )

  const meta = (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {author && <Avatar profile={author} size={wide ? 48 : 42} />}
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate font-display text-[1.05rem]">{author?.display_name ?? ''}</div>
          <div className="mt-1.5 font-condensed text-[0.72rem] tracking-[0.14em] text-muted">
            {t('photoBy', { name: '' }).trim()} <span className="numeral text-[0.85rem] text-paper">#{formatBib(bib)}</span>
          </div>
        </div>
        <div className="text-right leading-none">
          <div className="numeral text-[1.4rem] text-paper">{pending ? '—' : clock(photo.created_at)}</div>
          <div className="mt-1.5 text-[0.75rem] text-faint">{pending ? t('uploading') : ago(photo.created_at)}</div>
        </div>
      </div>
      {stop && (
        <div className="flex items-center gap-2.5 rounded-xl border border-paper/10 bg-paper/[0.03] px-3 py-2.5">
          <span className="numeral text-[1.1rem] text-race-500">CP {pad(stop.order)}</span>
          <span className="h-4 w-px bg-paper/15" aria-hidden />
          <MapPin size={14} className="shrink-0 text-muted" />
          <span className="min-w-0 truncate text-[0.92rem] font-semibold">{stop.name}</span>
        </div>
      )}
      {photo.caption && <p className="font-serif text-[clamp(1.35rem,2.4vw,1.75rem)] leading-[1.12] text-paper">“{photo.caption}”</p>}
    </div>
  )

  // portal: sits above the rail / dock and toasts' container stacking contexts
  return createPortal(
    <div className="fixed inset-0 z-[1800] flex animate-fade-in overflow-hidden bg-ink-950" data-testid="photo-viewer" role="dialog" aria-modal="true">
      {/* ambient blurred backdrop of the current photo */}
      {url && <img src={url} alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-3xl saturate-150" />}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink-950/70 via-ink-950/30 to-ink-950/90" />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <div className="relative z-10 flex items-center gap-3 px-3 md:px-6" style={{ paddingTop: 'calc(var(--safe-top) + 12px)' }}>
          <div className="chrome flex h-11 items-baseline gap-1.5 rounded-full px-4 pt-[0.7rem]">
            <span className="numeral text-[1.05rem] text-paper">{pad(index + 1)}</span>
            <span className="numeral text-[0.8rem] text-faint">/ {pad(photos.length)}</span>
          </div>
          {stop && <span className="hidden font-condensed text-[0.78rem] tracking-[0.16em] text-muted sm:block">CP {pad(stop.order)} · {stop.name}</span>}
          <div className="flex-1" />
          <button className="icon-btn chrome !h-12 !w-12" onClick={onClose} aria-label={t('close')}>
            <X size={22} strokeWidth={2.2} />
          </button>
        </div>

        {/* stage */}
        <div
          className="relative z-10 flex min-h-0 flex-1 touch-pan-y select-none items-center justify-center overflow-hidden px-2 py-3 md:px-20 md:py-6"
          onPointerDown={(e) => {
            start.current = { x: e.clientX, y: e.clientY }
            setAnim(false)
          }}
          onPointerMove={(e) => start.current && setDx(e.clientX - start.current.x)}
          onPointerUp={(e) => {
            if (!start.current) return
            const d = e.clientX - start.current.x
            const dy = e.clientY - start.current.y
            start.current = null
            if (Math.abs(d) > 60 && Math.abs(d) > Math.abs(dy)) go(d < 0 ? 1 : -1)
            else {
              setAnim(true)
              setDx(0)
            }
          }}
          onPointerCancel={() => {
            start.current = null
            setAnim(true)
            setDx(0)
          }}
        >
          {url ? (
            <img
              key={photo.id}
              src={url}
              alt={photo.caption ?? ''}
              draggable={false}
              className="max-h-full max-w-full animate-fade-in rounded-lg object-contain shadow-[0_40px_100px_-30px_rgba(0,0,0,.95)]"
              style={{
                transform: `translateX(${dx}px) rotate(${dx / 70}deg)`,
                opacity: 1 - Math.min(0.5, Math.abs(dx) / 900),
                transition: anim ? 'transform 240ms cubic-bezier(0.16,1,0.3,1), opacity 240ms' : 'none',
              }}
            />
          ) : (
            <Spinner size={36} />
          )}
          {index > 0 && (
            <button className="icon-btn chrome absolute left-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex md:left-5" onClick={() => go(-1)} aria-label="‹">
              <ChevronLeft size={24} />
            </button>
          )}
          {index < photos.length - 1 && (
            <button className="icon-btn chrome absolute right-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex md:right-5" onClick={() => go(1)} aria-label="›">
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        {/* filmstrip (wide) / info panel (phone) */}
        {wide ? (
          photos.length > 1 && (
            <div ref={strip} className="no-scrollbar relative z-10 flex gap-2 overflow-x-auto px-6 pb-6 pt-1">
              {photos.map((p, i) => (
                <Thumb key={p.id} photo={p} active={i === index} onClick={() => i !== index && onIndex(i)} />
              ))}
            </div>
          )
        ) : (
          <div className="relative z-10 px-3" style={{ paddingBottom: 'calc(var(--safe-bottom) + 12px)' }}>
            <div className="chrome space-y-4 rounded-[1.5rem] p-4">
              {meta}
              {actions}
            </div>
          </div>
        )}
      </div>

      {wide && (
        <aside className="relative z-10 flex w-[min(380px,36vw)] shrink-0 flex-col border-l border-paper/[0.08] bg-ink-900/80 p-7 backdrop-blur-xl" style={{ paddingTop: 'calc(var(--safe-top) + 28px)' }}>
          <div className="flex items-center gap-3">
            <span className="numeral text-[0.8rem] text-race-500">04</span>
            <span className="h-px w-8 bg-race-500/60" aria-hidden />
            <span className="eyebrow">{t('photoTitle')}</span>
          </div>
          <div className="mt-8">{meta}</div>
          {author && (
            <div className="mt-auto pt-8">
              <RaceBib profile={author} bib={bib} size="sm" className="rotate-[-2deg]" />
            </div>
          )}
          <div className="mt-6">{actions}</div>
        </aside>
      )}
    </div>,
    document.body,
  )
}

function Thumb({ photo, active, onClick }: { photo: Photo; active: boolean; onClick: () => void }) {
  const url = usePhotoUrl(photo)
  return (
    <button
      onClick={onClick}
      data-active={active}
      aria-current={active}
      className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg transition-opacity duration-300 ${active ? 'opacity-100 outline-2 outline-offset-2 outline-race-500 [outline-style:solid]' : 'opacity-45 hover:opacity-80'}`}
    >
      {url && <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />}
    </button>
  )
}
