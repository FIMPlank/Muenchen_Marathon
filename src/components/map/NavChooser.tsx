import { ArrowUpRight, Map as MapIcon, MapPinned } from 'lucide-react'
import { BottomSheet } from '../BottomSheet'
import { useT } from '../../i18n'
import { appleMapsUrl, googleMapsUrl, isIOS } from '../../lib/navigation'
import type { Stop } from '../../lib/backend/types'

/** "Route öffnen in" Apple / Google (Apple first on iOS) */
export function NavChooser({ stop, onClose }: { stop: Stop | null; onClose: () => void }) {
  const t = useT()
  if (!stop) return null
  const rows = [
    { key: 'g', testId: 'nav-google', href: googleMapsUrl(stop.lat, stop.lng), label: t('openGoogleMaps'), sub: 'maps.google.com', icon: <MapPinned size={24} strokeWidth={2} />, tile: 'bg-sky-500 text-ink-950' },
    { key: 'a', testId: 'nav-apple', href: appleMapsUrl(stop.lat, stop.lng), label: t('openAppleMaps'), sub: 'maps.apple.com', icon: <MapIcon size={24} strokeWidth={2} />, tile: 'bg-paper text-ink-950' },
  ]
  if (isIOS()) rows.reverse()
  return (
    <BottomSheet open onClose={onClose} eyebrow={t('mapOpenIn')} title={stop.name} testId="nav-chooser">
      <div className="flex flex-col gap-3 pb-2">
        {stop.subtitle && <p className="-mt-2 mb-1 font-serif text-[1.15rem] text-paper-dim">{stop.subtitle}</p>}
        {rows.map((r, i) => (
          <a
            key={r.key}
            href={r.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            data-testid={r.testId}
            className="surface pressable group flex min-h-[80px] items-center gap-4 px-4 hover:border-paper/25"
          >
            <span className="numeral w-6 text-[0.85rem] text-faint">{String(i + 1).padStart(2, '0')}</span>
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[0.9rem] ${r.tile}`}>{r.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-[0.98rem]">{r.label}</span>
              <span className="mt-1 block font-serif text-[0.95rem] text-muted">{r.sub}</span>
            </span>
            <ArrowUpRight size={22} className="text-faint transition group-hover:text-paper" />
          </a>
        ))}
        <button className="btn-outline mt-1 w-full" onClick={onClose}>
          {t('cancel')}
        </button>
      </div>
    </BottomSheet>
  )
}
