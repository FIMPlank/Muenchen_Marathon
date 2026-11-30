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
export const SLOT_JACKPOT_MULT = 8
/** Tiers inside the "normal triple" branch: weight is a percentage of that branch. */
export const SLOT_TIERS: { id: 'common' | 'mid' | 'rare'; symbols: number[]; mult: number; weight: number }[] = [
  { id: 'common', symbols: [0, 1, 2], mult: 2, weight: 78 },
  { id: 'mid', symbols: [3, 4], mult: 3, weight: 15 },
  { id: 'rare', symbols: [5, 6], mult: 4, weight: 7 },
]
// every spin is decided as one roll out of SLOT_DEN: 80/1200 = 1/15 jackpot, 520/1200 other triple (together exactly 1/2)
const SLOT_DEN = 1200
const SLOT_JACKPOT_N = 80
const SLOT_TRIPLE_N = 520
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

// ───────── video slot (5×3, 10 lines, free spins with expanding symbol) ─────────

export const VS_REELS = 5
export const VS_ROWS = 3
export const VS_LINES = 10
/** symbol ids: 0–4 low (10, B, D, K, A), 5–8 high (theme-specific), 9 special (wild + scatter) */
export const VS_LOW = [0, 1, 2, 3, 4]
export const VS_HIGH = [5, 6, 7, 8]
export const VS_SPECIAL = 9
export const VS_TOP = 8
export const VS_BETS = [10, 20, 50, 100]
export const VS_FS_AWARD = 10
export const VS_FS_CAP = 50
/** Vollbild bonus × total bet */
export const VS_VOLLBILD_LOW = 10
export const VS_VOLLBILD_HIGH = 30

/** row index (0 top … 2 bottom) per reel for each of the 10 fixed paylines */
export const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
  [1, 0, 1, 2, 1],
]

/** pay per symbol for 2/3/4/5 of a kind, in multiples of the LINE bet (0 = does not pay) */
export const VS_PAY: Record<number, [number, number, number, number]> = {
  0: [0, 3, 10, 25],
  1: [0, 3, 10, 25],
  2: [0, 4, 12, 30],
  3: [0, 4, 12, 30],
  4: [0, 5, 15, 40],
  5: [4, 12, 40, 80],
  6: [4, 15, 50, 100],
  7: [6, 25, 75, 160],
  8: [10, 40, 120, 300],
}
/** expanding symbol (free spins): pays on ALL lines regardless of position, for 2/3/4/5 reels, × TOTAL bet */
export const VS_EXP_PAY: Record<number, [number, number, number, number]> = {
  0: [0, 0.5, 1, 3],
  1: [0, 0.5, 1, 3],
  2: [0, 0.5, 1.5, 4],
  3: [0, 0.5, 1.5, 4],
  4: [0, 1, 2, 5],
  5: [0.5, 1, 3, 8],
  6: [0.5, 1.5, 4, 10],
  7: [1, 2, 5, 12],
  8: [1, 3, 8, 20],
}
/** scatter (3/4/5 specials anywhere) × TOTAL bet */
export const VS_SCATTER_PAY: Record<number, number> = { 3: 2, 4: 10, 5: 50 }
/** reels the expanding symbol must appear on to expand */
export const vsExpandMin = (sym: number) => (VS_HIGH.includes(sym) ? 2 : 3)

/** symbol counts per reel strip (10 symbols), strip length 64 */
export const VS_STRIP_COUNTS: number[][] = [
  [16, 12, 10, 8, 4, 4, 3, 2, 1, 4],
  [17, 12, 10, 8, 4, 4, 3, 2, 1, 3],
  [16, 12, 10, 8, 4, 4, 3, 2, 1, 4],
  [17, 12, 10, 8, 4, 4, 3, 2, 1, 3],
  [16, 12, 10, 8, 4, 4, 3, 2, 1, 4],
]

function buildStrip(counts: number[], seed: number): number[] {
  // tiny LCG so strips are identical on every run
  let x = seed >>> 0
  const rnd = (n: number) => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return (x >>> 8) % n
  }
  const total = counts.reduce((q, c) => q + c, 0)
  for (let tries = 0; tries < 500; tries++) {
    const left = counts.slice()
    const out: number[] = []
    let ok = true
    for (let i = 0; i < total && ok; i++) {
      // weighted by remaining count, never equal to the previous symbol (or the first, for the last cell)
      let sum = 0
      const w = left.map((c, s) => {
        const bad = s === out[i - 1] || (i === total - 1 && s === out[0])
        const v = bad ? 0 : c * c
        sum += v
        return v
      })
      if (sum === 0) {
        ok = false
        break
      }
      let r = rnd(sum)
      let pick = 0
      for (; pick < w.length; pick++) {
        if (r < w[pick]) break
        r -= w[pick]
      }
      out.push(pick)
      left[pick]--
    }
    if (ok) return out
  }
  throw new Error('strip build failed')
}
export const VS_STRIPS: number[][] = VS_STRIP_COUNTS.map((c, i) => buildStrip(c, 1516 + i * 97))

/** grid is reel-major: grid[reel][row] */
export type VsGrid = number[][]
export interface VsLineWin {
  line: number
  sym: number
  count: number
  /** payout in Taler */
  pay: number
  /** number of leading reels that take part */
  cells: number
}
export interface VsEval {
  grid: VsGrid
  /** grid after expansion (== grid when nothing expanded) */
  shown: VsGrid
  lineWins: VsLineWin[]
  lineTotal: number
  scatterCount: number
  scatterPay: number
  /** reels that expanded (free spins only) */
  expanded: number[]
  expandPay: number
  vollbild: { sym: number; bonus: number } | null
  total: number
  /** 3+ scatters: free spins (re)trigger */
  trigger: boolean
}

const linePay = (sym: number, n: number): number => {
  const row = VS_PAY[sym]
  return row && n >= 2 ? row[n - 2] : 0
}

export function vsEvaluate(grid: VsGrid, bet: number, expandSym: number | null = null): VsEval {
  const lineBet = Math.floor(bet / VS_LINES)
  let scatterCount = 0
  for (let r = 0; r < VS_REELS; r++) for (let k = 0; k < VS_ROWS; k++) if (grid[r][k] === VS_SPECIAL) scatterCount++
  const scatterPay = (VS_SCATTER_PAY[Math.min(5, scatterCount)] ?? 0) * (scatterCount >= 3 ? bet : 0)

  let shown = grid
  let expanded: number[] = []
  let expandPay = 0
  if (expandSym !== null) {
    const reelsWith: number[] = []
    for (let r = 0; r < VS_REELS; r++) if (grid[r].includes(expandSym)) reelsWith.push(r)
    if (reelsWith.length >= vsExpandMin(expandSym)) {
      expanded = reelsWith
      shown = grid.map((col, r) => (reelsWith.includes(r) ? col.map((c) => (c === VS_SPECIAL ? c : expandSym)) : col.slice()))
      expandPay = Math.round(VS_EXP_PAY[expandSym][reelsWith.length - 2] * bet)
    }
  }

  const lineWins: VsLineWin[] = []
  PAYLINES.forEach((pl, li) => {
    const cells = pl.map((row, r) => shown[r][row])
    let first = 0
    while (first < VS_REELS && cells[first] === VS_SPECIAL) first++
    let best: VsLineWin | null = null
    if (first > 0) {
      const p = linePay(VS_TOP, first)
      if (p > 0) best = { line: li, sym: VS_TOP, count: first, cells: first, pay: p * lineBet }
    }
    if (first < VS_REELS) {
      const s = cells[first]
      let n = first
      while (n < VS_REELS && (cells[n] === s || cells[n] === VS_SPECIAL)) n++
      const skip = expanded.length > 0 && s === expandSym
      const p = skip ? 0 : linePay(s, n)
      if (p > 0 && (!best || p * lineBet > best.pay)) best = { line: li, sym: s, count: n, cells: n, pay: p * lineBet }
    }
    if (best) lineWins.push(best)
  })
  const lineTotal = lineWins.reduce((a, w) => a + w.pay, 0)

  // Vollbild: all 15 the same (specials count as wild)
  let vollbild: VsEval['vollbild'] = null
  const set = new Set<number>()
  for (let r = 0; r < VS_REELS; r++) for (let k = 0; k < VS_ROWS; k++) if (shown[r][k] !== VS_SPECIAL) set.add(shown[r][k])
  if (set.size <= 1) {
    const sym = set.size === 1 ? [...set][0] : VS_TOP
    vollbild = { sym, bonus: (VS_HIGH.includes(sym) ? VS_VOLLBILD_HIGH : VS_VOLLBILD_LOW) * bet }
  }
  const total = lineTotal + scatterPay + expandPay + (vollbild?.bonus ?? 0)
  return { grid, shown, lineWins, lineTotal, scatterCount, scatterPay, expanded, expandPay, vollbild, total, trigger: scatterCount >= 3 }
}

/** which reels should "anticipate": 2+ scatters already landed on earlier reels (3rd reel on) */
export function vsAnticipation(grid: VsGrid): boolean[] {
  const out: boolean[] = []
  let seen = 0
  for (let r = 0; r < VS_REELS; r++) {
    out.push(seen >= 2 && r >= 2)
    for (let k = 0; k < VS_ROWS; k++) if (grid[r][k] === VS_SPECIAL) seen++
  }
  return out
}

/** Odds knobs (tuned by simulation). */
export const VS_VB_BASE = 300 // 1 in N base spins is a Vollbild
export const VS_VB_FS = 170 // 1 in N free spins is a Vollbild via the expanding symbol
export const VS_FS_BOOST = 40 // in free spins every reel gets the expanding symbol with prob 1/N

export const vsPickExpander = (rng: Rng = randInt) => rng(9)
const vsWeightedSym = (rng: Rng) => (rng(100) < 85 ? VS_LOW[rng(5)] : VS_HIGH[rng(4)])

export function vsSpin(rng: Rng = randInt, expandSym: number | null = null): VsGrid {
  const fs = expandSym !== null
  if (!fs && rng(VS_VB_BASE) === 0) {
    const s = vsWeightedSym(rng)
    return Array.from({ length: VS_REELS }, () => [s, s, s])
  }
  const grid: VsGrid = VS_STRIPS.map((strip) => {
    const p = rng(strip.length)
    return [0, 1, 2].map((k) => strip[(p + k) % strip.length])
  })
  if (fs) {
    const forceAll = rng(VS_VB_FS) === 0
    for (let r = 0; r < VS_REELS; r++) {
      if (forceAll || rng(VS_FS_BOOST) === 0) {
        if (!grid[r].includes(expandSym!)) grid[r][rng(3)] = expandSym!
      }
    }
  }
  return grid
}

export interface VsSimResult {
  spins: number
  hitRate: number
  triggerRate: number
  vollbildBase: number
  rounds: number
  roundsWithVollbild: number
  avgRoundWin: number
  rtp: number
  totalBet: number
  totalWin: number
  /** share of RTP from free-spin rounds / base-game Vollbild */
  rtpFree: number
  rtpVollbildBase: number
}

/** Play n base spins (each followed by its free-spin round) at a total bet of 10 and report the stats. */
export function simulate(n: number, rng: Rng = randInt, bet = 10): VsSimResult {
  let win = 0
  let hits = 0
  let triggers = 0
  let vbBase = 0
  let rounds = 0
  let roundsVb = 0
  let roundWin = 0
  let vbWin = 0
  for (let i = 0; i < n; i++) {
    const ev = vsEvaluate(vsSpin(rng), bet)
    win += ev.total
    if (ev.total > 0) hits++
    if (ev.vollbild) {
      vbBase++
      vbWin += ev.total
    }
    if (ev.trigger) {
      triggers++
      rounds++
      const sym = vsPickExpander(rng)
      let left = VS_FS_AWARD
      let played = 0
      let vb = false
      let w = 0
      while (left > 0) {
        left--
        played++
        const f = vsEvaluate(vsSpin(rng, sym), bet, sym)
        w += f.total
        if (f.vollbild) vb = true
        if (f.trigger && played + left + VS_FS_AWARD <= VS_FS_CAP) left += VS_FS_AWARD
      }
      win += w
      roundWin += w
      if (vb) roundsVb++
    }
  }
  return { spins: n, hitRate: hits / n, triggerRate: triggers / n, vollbildBase: vbBase / n, rounds, roundsWithVollbild: roundsVb, avgRoundWin: rounds ? roundWin / rounds / bet : 0, rtp: win / (n * bet), totalBet: n * bet, totalWin: win, rtpFree: roundWin / (n * bet), rtpVollbildBase: vbWin / (n * bet) }
}

// ───────── Risiko (gamble) ─────────
export type GambleColor = 'red' | 'black'
export const GAMBLE_MAX = 5
/** draw the hidden card; the guess wins when the colours match (50/50) */
export function gambleDraw(guess: GambleColor, rng: Rng = randInt): { card: GambleColor; win: boolean } {
  const card: GambleColor = rng(2) === 0 ? 'red' : 'black'
  return { card, win: card === guess }
}
