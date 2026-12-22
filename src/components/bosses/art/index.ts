import type { BossId } from '../../../lib/bosses'
import type { BossArt } from './kit'
import { loewe } from './loewe'
import { augustiner } from './augustiner'
import { hacker } from './hacker'
import { spaten } from './spaten'
import { hofbraeu } from './hofbraeu'
import { paulaner } from './paulaner'
import { wirt } from './wirt'
import { abuelo } from './abuelo'
import { subida } from './subida'

const BUILDERS: Record<BossId, () => BossArt> = {
  loewenbraeu: loewe,
  augustiner: augustiner,
  hacker: hacker,
  spaten: spaten,
  hofbraeu: hofbraeu,
  paulaner: paulaner,
  wirt: wirt,
  abuelo: abuelo,
  subida: subida,
}
const cache = new Map<BossId, BossArt>()
export function getArt(id: BossId): BossArt {
  let a = cache.get(id)
  if (!a) cache.set(id, (a = (BUILDERS[id] ?? BUILDERS.wirt)()))
  return a
}
