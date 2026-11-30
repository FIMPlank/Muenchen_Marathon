import { MassiSprite } from '../sprites/MassiSprite'

/** Bierzelt mascot "Maßi": delegates to the detailed 48×48 MassiSprite (idle / cheer). */
export function Mascot({ size = 40, cheer = false, className = '' }: { size?: number; cheer?: boolean; className?: string }) {
  return <MassiSprite size={size} mood={cheer ? 'cheer' : 'idle'} className={className} />
}
