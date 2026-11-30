/**
 * Brewery bosses (München edition). CONTRACT shared by the design agent (visuals)
 * and the implementation agent (data + logic). Visual components live in
 * src/components/bosses/ and must accept exactly these props.
 */
export type BossId = 'loewenbraeu' | 'augustiner' | 'hacker' | 'spaten' | 'hofbraeu' | 'paulaner' | 'wirt'

/** 'idle' = waiting · 'angry' = just took a hit (play ~900 ms) · 'defeated' = HP 0 (explode once, then rubble) */
export type BossMood = 'idle' | 'angry' | 'defeated'

export interface BossDef {
  id: BossId
  /** kicker shown ABOVE the name, e.g. "BOSS 05 · HOFBRÄUHAUS" (built by the implementation) */
  name: string // "Resi, die dreiköpfige Hofbräu-Hydra"
  subtext: string // grumpy one-liner shown ON TOP (the boss's motto)
  taunts: string[] // rotating grumbles on hits
  defeatLine: string // last words
  loot: string // cosmetic reward name
  final?: boolean // Nockherberg = final boss
}

/** Props of the visual components the design agent delivers: */
export interface BossSpriteProps {
  id: BossId
  mood: BossMood
  size?: number
  className?: string
}
export interface BossCardProps {
  boss: BossDef
  /** e.g. "BOSS 05 · HOFBRÄUHAUS" */
  kicker: string
  hp: number
  maxHp: number
  mood: BossMood
  /** current speech bubble (taunt / defeat line); null = none */
  speech: string | null
  /** compact = list/bestiary row, full = encounter (sheet / checklist) */
  variant?: 'full' | 'compact'
  onClick?: () => void
  className?: string
}
