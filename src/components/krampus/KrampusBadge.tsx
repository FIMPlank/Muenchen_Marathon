import { useT } from '../../i18n'

/** little horned "KRAMPUS" tag next to the last-placed runner */
export function KrampusBadge({ className = '' }: { className?: string }) {
  const t = useT()
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-race-600 px-2 py-0.5 font-condensed text-[0.6rem] tracking-[0.14em] text-white shadow-[0_0_12px_rgba(224,20,10,.6)] ${className}`}>
      <svg width="12" height="10" viewBox="0 0 12 10" aria-hidden>
        <path d="M2 9 C0 6 0 3 1.5 0.5 C2 3 3 5 4.5 6Z M10 9 C12 6 12 3 10.5 0.5 C10 3 9 5 7.5 6Z" fill="currentColor" />
      </svg>
      {t('krampusBadge')}
    </span>
  )
}
