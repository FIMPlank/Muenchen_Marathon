import type { Profile } from '../lib/backend/types'

/** Emoji on the runner's colour. `ring` = you / selected (race-red ring). */
export function Avatar({ profile, size = 44, faded = false, ring = false }: { profile: Pick<Profile, 'emoji' | 'color' | 'display_name'>; size?: number; faded?: boolean; ring?: boolean }) {
  const c = profile.color
  return (
    <span
      title={profile.display_name}
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.5,
        opacity: faded ? 0.42 : 1,
        filter: faded ? 'grayscale(0.8)' : undefined,
        background: `radial-gradient(110% 110% at 30% 20%, color-mix(in srgb, ${c} 60%, white) 0%, ${c} 50%, color-mix(in srgb, ${c} 70%, black) 100%)`,
        boxShadow: ring
          ? `0 0 0 2px #0a0d13, 0 0 0 4px #ff3d2e`
          : `0 0 0 2px rgba(243,238,228,.92), 0 6px 16px -6px rgba(0,0,0,.7)`,
      }}
    >
      <span aria-hidden className="leading-none">{profile.emoji}</span>
    </span>
  )
}
