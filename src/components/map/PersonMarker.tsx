import { useMemo } from 'react'
import L from 'leaflet'
import { Marker } from 'react-leaflet'
import type { LocationRow, Profile } from '../../lib/backend/types'
import { config } from '../../config'
import { formatBib } from '../../lib/brand'
import { esc, ICON_SIREN } from './icons'

export const REGROUP_WINDOW_MS = 10 * 60_000

/** Runner pin: avatar on a paper ring + paper race tag "007 ANNA · vor 2 Min."; faded when stale, race-red double pulse + siren when lost. */
export function PersonMarker({ profile, loc, now, agoLabel, isMe = false, bib }: { profile: Profile; loc: LocationRow; now: number; agoLabel: string; isMe?: boolean; bib?: number }) {
  const stale = now - new Date(loc.updated_at).getTime() > config.staleAfterMs
  const lost = !!loc.regroup_at && now - new Date(loc.regroup_at).getTime() < REGROUP_WINDOW_MS
  const icon = useMemo(() => {
    const size = 40
    const c = esc(profile.color)
    const bg = `radial-gradient(110% 110% at 30% 20%, color-mix(in srgb, ${c} 60%, white) 0%, ${c} 50%, color-mix(in srgb, ${c} 70%, black) 100%)`
    const html = `<div class="cmm-runner${stale ? ' cmm-runner--stale' : ''}${lost ? ' cmm-runner--lost' : ''}${isMe ? ' cmm-runner--me' : ''}" data-testid="person-marker-${esc(profile.id)}">
      ${lost ? '<span class="cmm-runner-pulse"></span><span class="cmm-runner-pulse cmm-runner-pulse--2"></span><span class="cmm-runner-sos">' + ICON_SIREN(12) + '</span>' : ''}
      <span class="cmm-runner-avatar" style="background:${bg}">${esc(profile.emoji)}</span>
      <span class="cmm-runner-tag"><b>${formatBib(bib)}</b><span class="cmm-runner-name">${esc(profile.display_name)}</span><small>${esc(agoLabel)}</small></span>
    </div>`
    return L.divIcon({ html, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
  }, [profile.id, profile.color, profile.emoji, profile.display_name, stale, lost, agoLabel, isMe, bib])

  return <Marker position={[loc.lat, loc.lng]} icon={icon} zIndexOffset={lost ? 2000 : stale ? 50 : 1000} interactive={false} keyboard={false} />
}
