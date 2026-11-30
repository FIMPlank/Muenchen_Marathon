/**
 * Pure game logic for the Glücksspiel tab (no React, no imports: runs under node --experimental-strip-types).
 * Play money only.
 */

// ───────── randomness ─────────
/** Uniform integer in [0, n) using crypto when available (no modulo bias). */
export function randInt(n: number): number {
  if (n <= 0) return 0
  const c = (globalThis as { crypto?: Crypto }).crypto
  if (c && typeof c.getRandomValues === 'function') {
    const max = Math.floor(0x100000000 / n) * n
    const buf = new Uint32Array(1)
    for (;;) {
      c.getRandomValues(buf)
      if (buf[0] < max) return buf[0] % n
    }
  }
  return Math.floor(Math.random() * n)
}

/** Fisher–Yates in place. */
export function shuffle<T>(arr: T[], rand: (n: number) => number = randInt): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rand(i + 1)
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

// ───────── blackjack ─────────

export type Suit = 'S' | 'H' | 'D' | 'C'
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
export interface Card {
  rank: Rank
  suit: Suit
  /** unique within a shoe (stable React keys) */
  id: number
}
export type Outcome = 'blackjack' | 'win' | 'lose' | 'push' | 'bust'

export const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
export const SUITS: Suit[] = ['S', 'H', 'D', 'C']
export const DECKS = 6
/** reshuffle when fewer than this many cards remain (~cut card at 75%) */
export const RESHUFFLE_AT = 78

export function makeShoe(decks: number = DECKS, rand: (n: number) => number = randInt): Card[] {
  const cards: Card[] = []
  let id = 0
  for (let d = 0; d < decks; d++) for (const suit of SUITS) for (const rank of RANKS) cards.push({ rank, suit, id: id++ })
  return shuffle(cards, rand)
}

export function cardPoints(rank: Rank): number {
  if (rank === 'A') return 11
  if (rank === 'J' || rank === 'Q' || rank === 'K') return 10
  return Number(rank)
}

/** Best total ≤ 21 if possible; soft = an ace still counts as 11. */
export function handValue(cards: Card[]): { total: number; soft: boolean } {
  let total = 0
  let aces = 0
  for (const c of cards) {
    total += cardPoints(c.rank)
    if (c.rank === 'A') aces++
  }
  while (total > 21 && aces > 0) {
    total -= 10
    aces--
  }
  return { total, soft: aces > 0 }
}

export const isBlackjack = (cards: Card[]) => cards.length === 2 && handValue(cards).total === 21
export const isBust = (cards: Card[]) => handValue(cards).total > 21

/** Dealer stands on all 17s (incl. soft 17). */
export const dealerShouldHit = (cards: Card[]) => handValue(cards).total < 17

/** Draw for the dealer until standing. Returns the final hand (new array). */
export function dealerPlay(hand: Card[], draw: () => Card): Card[] {
  const h = hand.slice()
  while (dealerShouldHit(h)) h.push(draw())
  return h
}

/**
 * Settle one hand. `bet` is the (possibly doubled) stake already taken from the balance.
 * Returns the outcome and the amount paid back (stake included). Blackjack pays 3:2 (floored).
 */
export function settle(player: Card[], dealer: Card[], bet: number): { outcome: Outcome; payout: number } {
  const pBJ = isBlackjack(player)
  const dBJ = isBlackjack(dealer)
  if (pBJ && dBJ) return { outcome: 'push', payout: bet }
  if (pBJ) return { outcome: 'blackjack', payout: bet + Math.floor(bet * 1.5) }
  if (dBJ) return { outcome: 'lose', payout: 0 }
  const p = handValue(player).total
  if (p > 21) return { outcome: 'bust', payout: 0 }
  const d = handValue(dealer).total
  if (d > 21 || p > d) return { outcome: 'win', payout: bet * 2 }
  if (p === d) return { outcome: 'push', payout: bet }
  return { outcome: 'lose', payout: 0 }
}

/** Dealer peeks for blackjack when showing an ace or a ten-value card. */
export const dealerPeeks = (up: Card) => cardPoints(up.rank) >= 10

// ───────── wheel of fortune ─────────

/**
 * Wheel geometry. Segment i spans [i*seg, (i+1)*seg) degrees clockwise from 12 o'clock.
 * The pointer sits at 12 o'clock. A wheel rotated clockwise by R shows, under the pointer,
 * the wheel angle (360 - R mod 360) mod 360.
 */
export function segmentAt(rotation: number, count: number): number {
  const seg = 360 / count
  const a = (((360 - (rotation % 360)) % 360) + 360) % 360
  return Math.min(count - 1, Math.floor(a / seg))
}

/** Next absolute rotation (always further clockwise) that lands on `index`, with 4–7 extra turns. */
export function spinTo(current: number, index: number, count: number, rand: (n: number) => number = randInt): number {
  const seg = 360 / count
  const jitter = (rand(1000) / 1000 - 0.5) * seg * 0.7 // stay well inside the segment
  const targetWheelAngle = (index + 0.5) * seg + jitter
  const turns = 4 + rand(4)
  const base = Math.ceil(current / 360) * 360
  return base + turns * 360 + ((360 - targetWheelAngle) % 360)
}

export const pickIndex = (count: number, rand: (n: number) => number = randInt) => rand(count)

// ───────── slot machine ("Spielautomat") ─────────

export type SlotTheme = 'christkindl' | 'krampus' | 'muenchen' | 'loewen'
export type SlotKind = 'jackpot' | 'triple' | 'loss'
export type Rng = (n: number) => number

/** 8 symbol slots per theme; index 7 is always the JACKPOT symbol. */
export const SLOT_SYMBOLS: Record<SlotTheme, string[]> = {
  christkindl: ['gluehwein', 'lebkuchen', 'kugel', 'schneemann', 'rentier', 'glocke', 'stern', 'christkind'],
  krampus: ['gluehwein', 'lebkuchen', 'kugel', 'schneemann', 'rentier', 'glocke', 'stern', 'krampus'],
  muenchen: ['mass', 'brezn', 'weisswurst', 'radi', 'lederhosn', 'gamsbart', 'obatzda', 'goldmass'],
  loewen: ['mass', 'brezn', 'weisswurst', 'radi', 'lederhosn', 'gamsbart', 'obatzda', 'loewe'],
}
export const SLOT_JACKPOT = 7
export const SLOT_JACKPOT_MULT = 20
/** Tiers inside the "normal triple" branch: weight is a percentage of that branch. */
export const SLOT_TIERS: { id: 'common' | 'mid' | 'rare'; symbols: number[]; mult: number; weight: number }[] = [
  { id: 'common', symbols: [0, 1, 2], mult: 2, weight: 55 },
  { id: 'mid', symbols: [3, 4], mult: 3, weight: 30 },
  { id: 'rare', symbols: [5, 6], mult: 4, weight: 15 },
]
// every spin is decided as one roll out of SLOT_DEN: 30/1200 = 1/40 jackpot, 370/1200 other triple (together exactly 1/3)
const SLOT_DEN = 1200
const SLOT_JACKPOT_N = 30
const SLOT_TRIPLE_N = 370
/** share of losing spins that show a near-miss pair */
const SLOT_NEAR_PCT = 40

export interface SlotSpin {
  reels: [number, number, number]
  kind: SlotKind
  /** payout multiplier on the stake (0 for a loss); the stake itself is NOT refunded on top */
  multiplier: number
  /** two of three equal (never a triple) */
  near: boolean
}

export function slotMultiplier(symbol: number): number {
  if (symbol === SLOT_JACKPOT) return SLOT_JACKPOT_MULT
  for (const t of SLOT_TIERS) if (t.symbols.includes(symbol)) return t.mult
  return 0
}
export const slotPayout = (stake: number, spin: { multiplier: number }) => Math.floor(stake * spin.multiplier)

/** Outcome first, reels second: the reels are built to match a pre-decided result. */
export function spinSlots(rng: Rng = randInt): SlotSpin {
  const roll = rng(SLOT_DEN)
  if (roll < SLOT_JACKPOT_N) return { reels: [SLOT_JACKPOT, SLOT_JACKPOT, SLOT_JACKPOT], kind: 'jackpot', multiplier: SLOT_JACKPOT_MULT, near: false }
  if (roll < SLOT_JACKPOT_N + SLOT_TRIPLE_N) {
    const w = rng(100)
    let acc = 0
    let tier = SLOT_TIERS[SLOT_TIERS.length - 1]
    for (const t of SLOT_TIERS) {
      acc += t.weight
      if (w < acc) {
        tier = t
        break
      }
    }
    const s = tier.symbols[rng(tier.symbols.length)]
    return { reels: [s, s, s], kind: 'triple', multiplier: tier.mult, near: false }
  }
  // loss: never a triple
  const a = rng(8)
  if (rng(100) < SLOT_NEAR_PCT) {
    let b = rng(7)
    if (b >= a) b++
    // tease: odd one out is usually the LAST reel
    const odd = rng(5) < 3 ? 2 : rng(2)
    const reels: [number, number, number] = [a, a, a]
    reels[odd] = b
    return { reels, kind: 'loss', multiplier: 0, near: true }
  }
  let b = rng(7)
  if (b >= a) b++
  let c = rng(6)
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  if (c >= lo) c++
  if (c >= hi) c++
  const reels: [number, number, number] = [a, b, c]
  // shuffle positions so symbols are not ordered by draw
  for (let i = 2; i > 0; i--) {
    const j = rng(i + 1)
    const tmp = reels[i]
    reels[i] = reels[j]
    reels[j] = tmp
  }
  return { reels, kind: 'loss', multiplier: 0, near: false }
}

/** Theoretical odds + return-to-player (multiplier is paid in full, stake not refunded on top). */
export function slotOdds() {
  const pJackpot = SLOT_JACKPOT_N / SLOT_DEN
  const pTriple = SLOT_TRIPLE_N / SLOT_DEN
  const tierMean = SLOT_TIERS.reduce((s, t) => s + (t.weight / 100) * t.mult, 0)
  return { pJackpot, pTriple, pAnyTriple: pJackpot + pTriple, pLoss: 1 - pJackpot - pTriple, rtp: pJackpot * SLOT_JACKPOT_MULT + pTriple * tierMean }
}
export const slotRtp = () => slotOdds().rtp
