// STUB — replaced by the design agent
import type { BossCardProps } from '../../lib/bosses'
import { BossSprite } from './BossSprite'
export function BossCard({ boss, kicker, hp, maxHp, mood, speech, onClick }: BossCardProps) {
  return (
    <div onClick={onClick} className="card" data-testid={`boss-card-${boss.id}`}>
      <div className="eyebrow">{kicker}</div>
      <div className="font-serif">{boss.subtext}</div>
      <div className="font-display">{boss.name}</div>
      <BossSprite id={boss.id} mood={mood} />
      <div>{hp}/{maxHp}</div>
      {speech && <div>{speech}</div>}
    </div>
  )
}
