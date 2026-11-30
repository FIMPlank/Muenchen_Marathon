import { LionSprite } from '../sprites/LionSprite'

/** Löwen mascot: delegates to the detailed 48×48 LionSprite (idle / roar / celebrate). */
export function PixelLion({ size = 40, roaring = false, celebrate = false, className = '' }: { size?: number; roaring?: boolean; celebrate?: boolean; className?: string }) {
  return <LionSprite size={size} mood={celebrate ? 'celebrate' : roaring ? 'roar' : 'idle'} className={className} />
}
