import { Bike, Camera, Dices, Flag, Trophy, Wine, type LucideIcon } from 'lucide-react'
import type { Tab } from '../store/appStore'
import type { Edition } from '../lib/backend/types'
import type { StringKey } from '../i18n/strings'

export const NAV: { id: Tab; icon: LucideIcon; label: StringKey; index: string }[] = [
  { id: 'map', icon: Flag, label: 'tabMap', index: '01' },
  { id: 'checklist', icon: Wine, label: 'tabChecklist', index: '02' },
  { id: 'group', icon: Trophy, label: 'tabGroup', index: '03' },
  { id: 'photos', icon: Camera, label: 'tabPhotos', index: '04' },
  { id: 'games', icon: Dices, label: 'tabGames', index: '05' },
]

/** edition-specific icon override (costablanca: bike instead of wine glass) */
export function navIcon(x: (typeof NAV)[number], edition: Edition): LucideIcon {
  return edition === 'costablanca' && x.id === 'checklist' ? Bike : x.icon
}
