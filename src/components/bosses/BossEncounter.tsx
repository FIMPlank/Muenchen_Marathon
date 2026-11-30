import { BossCard } from './BossCard'
import { useBoss } from '../../hooks/useBoss'
import type { Stop } from '../../lib/backend/types'

/** wires a brewery stop to its boss card (München only) */
export function BossEncounter({ stop, variant = 'full', onClick, className }: { stop: Stop; variant?: 'full' | 'compact'; onClick?: () => void; className?: string }) {
  const b = useBoss(stop)
  return (
    <div data-testid={`boss-${stop.id}`} data-defeated={b.defeated ? '1' : '0'} className={className}>
      <BossCard boss={b.boss} kicker={b.kicker} hp={b.hp} maxHp={b.maxHp} mood={b.mood} speech={b.speech} variant={variant} onClick={onClick} />
    </div>
  )
}
