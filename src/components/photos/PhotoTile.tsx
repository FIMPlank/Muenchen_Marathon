import { ImageIcon } from 'lucide-react'
import { useApp } from '../../store/appStore'
import { usePhotoUrl } from '../../hooks/usePhotoUrl'
import { isPendingPhoto } from '../../lib/uploadQueue'
import type { Photo } from '../../lib/backend/types'
import { clock, formatBib } from '../../lib/brand'
import { Avatar } from '../Avatar'

/**
 * Gallery tile: full-bleed photo, credit line (avatar · bib · time) on a bottom scrim,
 * caption in serif on feature tiles, frosted spinner while uploading.
 */
export function PhotoTile({ photo, onClick, bib, feature = false, className = '' }: { photo: Photo; onClick: () => void; bib?: number; feature?: boolean; className?: string }) {
  const url = usePhotoUrl(photo)
  const author = useApp((s) => s.profiles[photo.user_id])
  const pending = isPendingPhoto(photo)
  return (
    <button
      onClick={onClick}
      data-testid="photo-thumb"
      className={`group relative block h-full w-full overflow-hidden rounded-xl bg-ink-800 text-left ring-1 ring-paper/[0.08] transition-[transform,box-shadow] duration-300 ease-[var(--ease-out-expo)] hover:ring-paper/25 active:scale-[0.985] ${className}`}
    >
      {url ? (
        <img
          src={url}
          alt={photo.caption ?? ''}
          loading="lazy"
          decoding="async"
          className="h-full w-full animate-fade-in object-cover transition-transform duration-[900ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.045]"
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-faint">
          <ImageIcon size={feature ? 34 : 22} />
        </span>
      )}
      <span className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 via-ink-950/35 to-transparent ${feature ? 'h-1/2' : 'h-3/5'}`} />
      {feature && photo.caption && (
        <span className="pointer-events-none absolute inset-x-4 bottom-[3.4rem] line-clamp-2 font-serif text-[clamp(1.15rem,2.2vw,1.6rem)] leading-[1.1] text-paper drop-shadow-[0_2px_10px_rgba(0,0,0,.7)]">
          “{photo.caption}”
        </span>
      )}
      <span className={`absolute inset-x-0 bottom-0 flex items-center gap-2 ${feature ? 'p-3.5' : 'p-2'}`}>
        {author && <Avatar profile={author} size={feature ? 28 : 20} />}
        <span className={`min-w-0 truncate font-condensed tracking-[0.1em] text-paper ${feature ? 'text-[0.78rem]' : 'text-[0.62rem]'}`}>
          {feature && author ? <>{author.display_name} · </> : null}
          <span className="text-paper-dim">#{formatBib(bib)}</span>
        </span>
        <span className={`numeral ml-auto shrink-0 text-paper-dim ${feature ? 'text-[0.82rem]' : 'text-[0.66rem]'}`}>{clock(photo.created_at)}</span>
      </span>
      {pending && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink-950/45 backdrop-blur-[4px]">
          <Spinner size={feature ? 40 : 26} />
        </span>
      )}
    </button>
  )
}

/** race-red arc spinner */
export function Spinner({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`animate-spin ${className}`} aria-hidden>
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="rgba(243,238,228,.18)" strokeWidth="2.5" />
      <path d="M12 2.5a9.5 9.5 0 0 1 9.5 9.5" fill="none" stroke="#ff3d2e" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
