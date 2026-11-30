import { useMemo } from 'react'
import L from 'leaflet'
import { Marker } from 'react-leaflet'
import type { Stop } from '../../lib/backend/types'
import type { StopStatus } from '../../store/appStore'
import { esc, ICON_CHECK } from './icons'
import { useApp } from '../../store/appStore'
import '../cards/cards.css'

/**
 * Race checkpoint marker: a Bavarian lozenge.
 *  upcoming = ink + paper hairline · current = race-red, pulse rings + "CP 03 · NAME" tag
 *  done = Weißblau with check · finish = chequered paper lozenge + "ZIEL" tag
 */
export function StopMarker({ stop, status, isFinish, onSelect, compact = false, finishLabel = 'Ziel' }: { stop: Stop; status: StopStatus; isFinish: boolean; onSelect: (id: number) => void; compact?: boolean; finishLabel?: string }) {
  const muc = useApp((s) => s.edition) === 'muenchen'
  const icon = useMemo(() => {
    if (muc) {
      // FIEBERTRAUM: a little pixel playing card with the brewery number
      const current = status === 'current'
      const w = current ? (compact ? 28 : 34) : compact ? 22 : 26
      const h = Math.round(w * 1.38)
      const num = String(stop.order).padStart(2, '0')
      const inner = status === 'done' ? ICON_CHECK(compact ? 12 : 15) : isFinish ? '★' : status === 'upcoming' ? '?' : num
      const tag = current
        ? `<span class="fb-mk-tag"><b>${num}</b>${esc(stop.name)}</span>`
        : isFinish && !compact
          ? `<span class="fb-mk-tag"><b>★</b>${esc(finishLabel)}</span>`
          : ''
      const html = `<div data-testid="stop-marker-${stop.id}" aria-label="${esc(stop.name)}" class="fb-mk fb-mk--${status}${isFinish ? ' fb-mk--finish' : ''}" style="--w:${w}px;--h:${h}px">${inner}${tag}</div>`
      return L.divIcon({ html, className: '', iconSize: [w, h], iconAnchor: [w / 2, h / 2] })
    }
    const current = status === 'current'
    const side = current ? (compact ? 26 : 32) : compact ? 20 : 25
    const box = Math.round(side * 1.42) // lozenge diagonal
    const num = String(stop.order).padStart(2, '0')
    const content = status === 'done' ? ICON_CHECK(compact ? 12 : 15) : isFinish && !current ? '' : num
    // the current checkpoint always carries its tag; the finish only when zoomed in
    const tag = current
      ? `<span class="cmm-cp-tag"><b>CP ${num}</b>${esc(stop.name)}</span>`
      : isFinish && !compact
        ? `<span class="cmm-cp-tag cmm-cp-tag--finish"><b>★</b>${esc(finishLabel)}</span>`
        : ''
    const html = `<div data-testid="stop-marker-${stop.id}" aria-label="${esc(stop.name)}" class="cmm-cp cmm-cp--${status}${isFinish ? ' cmm-cp--finish' : ''}${compact ? ' cmm-cp--compact' : ''}" style="--side:${side}px">
      ${current ? '<span class="cmm-cp-pulse"></span><span class="cmm-cp-pulse cmm-cp-pulse--2"></span>' : ''}
      <span class="cmm-cp-lozenge"><span class="cmm-cp-num">${content}</span></span>
      ${tag}
    </div>`
    return L.divIcon({ html, className: '', iconSize: [box, box], iconAnchor: [box / 2, box / 2] })
  }, [muc, status, isFinish, stop.id, stop.order, stop.name, compact, finishLabel])

  return (
    <Marker
      position={[stop.lat, stop.lng]}
      icon={icon}
      zIndexOffset={status === 'current' ? 600 : isFinish ? 300 : status === 'upcoming' ? 100 : 0}
      eventHandlers={{ click: () => onSelect(stop.id) }}
      keyboard
      title={stop.name}
    />
  )
}
