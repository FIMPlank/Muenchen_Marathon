// node --experimental-strip-types tests/games-logic.test.mjs
import assert from 'node:assert/strict'
import { makeShoe, handValue, isBlackjack, dealerPlay, settle, dealerShouldHit, segmentAt, spinTo, shuffle, randInt, spinSlots, slotPayout, slotRtp, slotOdds, SLOT_JACKPOT,
  PAYLINES, VS_PAY, VS_SPECIAL, VS_TOP, vsEvaluate, vsSpin, vsAnticipation, simulate, gambleDraw, VS_STRIPS, VS_VOLLBILD_LOW, VS_VOLLBILD_HIGH } from '../src/lib/games/core.ts'

let n = 0
const c = (rank, suit = 'S') => ({ rank, suit, id: n++ })
const test = (name, fn) => { fn(); console.log('ok –', name) }

test('shoe has 6 × 52 unique cards with correct composition', () => {
  const shoe = makeShoe(6)
  assert.equal(shoe.length, 312)
  assert.equal(new Set(shoe.map((x) => x.id)).size, 312)
  assert.equal(shoe.filter((x) => x.rank === 'A').length, 24)
  assert.equal(shoe.filter((x) => x.suit === 'H').length, 78)
})
test('shuffle is a permutation and randInt in range', () => {
  const a = Array.from({ length: 50 }, (_, i) => i)
  const b = shuffle(a.slice())
  assert.deepEqual(b.slice().sort((x, y) => x - y), a)
  for (let i = 0; i < 1000; i++) { const r = randInt(7); assert.ok(r >= 0 && r < 7 && Number.isInteger(r)) }
})
test('hand values: aces soft/hard', () => {
  assert.deepEqual(handValue([c('A'), c('6')]), { total: 17, soft: true })
  assert.deepEqual(handValue([c('A'), c('6'), c('10')]), { total: 17, soft: false })
  assert.deepEqual(handValue([c('A'), c('A')]), { total: 12, soft: true })
  assert.deepEqual(handValue([c('A'), c('A'), c('9')]), { total: 21, soft: true })
  assert.deepEqual(handValue([c('K'), c('Q'), c('2')]), { total: 22, soft: false })
  assert.equal(handValue([c('A'), c('A'), c('A'), c('A'), c('7')]).total, 21)
})
test('blackjack detection', () => {
  assert.ok(isBlackjack([c('A'), c('K')]))
  assert.ok(!isBlackjack([c('A'), c('5'), c('5')]))
})
test('dealer stands on soft 17, hits 16', () => {
  assert.equal(dealerShouldHit([c('A'), c('6')]), false)
  assert.equal(dealerShouldHit([c('10'), c('6')]), true)
  const deck = [c('5'), c('9')]
  const final = dealerPlay([c('10'), c('2')], () => deck.shift())
  assert.equal(handValue(final).total, 17) // 12 + 5
  assert.equal(deck.length, 1)
})
test('settlement', () => {
  assert.deepEqual(settle([c('A'), c('K')], [c('9'), c('9')], 10), { outcome: 'blackjack', payout: 25 })
  assert.deepEqual(settle([c('A'), c('K')], [c('9'), c('9')], 5), { outcome: 'blackjack', payout: 12 })
  assert.deepEqual(settle([c('A'), c('K')], [c('A'), c('Q')], 10), { outcome: 'push', payout: 10 })
  assert.deepEqual(settle([c('10'), c('9')], [c('A'), c('Q')], 10), { outcome: 'lose', payout: 0 })
  assert.deepEqual(settle([c('10'), c('9'), c('5')], [c('10'), c('7')], 10), { outcome: 'bust', payout: 0 })
  assert.deepEqual(settle([c('10'), c('6')], [c('10'), c('6'), c('9')], 10), { outcome: 'win', payout: 20 })
  assert.deepEqual(settle([c('10'), c('8')], [c('10'), c('8')], 20), { outcome: 'push', payout: 20 })
  assert.deepEqual(settle([c('10'), c('7')], [c('10'), c('8')], 20), { outcome: 'lose', payout: 0 })
  // 21 with three cards vs dealer blackjack loses; vs dealer 21 (3 cards) pushes
  assert.equal(settle([c('7'), c('7'), c('7')], [c('A'), c('J')], 10).outcome, 'lose')
  assert.equal(settle([c('7'), c('7'), c('7')], [c('9'), c('2'), c('K')], 10).outcome, 'push')
})
test('wheel: spinTo always lands on the chosen segment and moves forward', () => {
  for (const count of [2, 3, 5, 8, 12]) {
    let rot = 0
    for (let k = 0; k < 200; k++) {
      const idx = randInt(count)
      const next = spinTo(rot, idx, count)
      assert.ok(next >= rot + 4 * 360 - 1, 'spins at least 4 turns')
      assert.equal(segmentAt(next, count), idx, `count ${count} idx ${idx}`)
      rot = next
    }
  }
})
test('slots: odds, no accidental triples, payouts, RTP', () => {
  const N = 100000
  let triples = 0, jackpots = 0, losses = 0, near = 0, paid = 0
  for (let i = 0; i < N; i++) {
    const s = spinSlots()
    const [a, b, c] = s.reels
    const isTriple = a === b && b === c
    for (const r of s.reels) assert.ok(Number.isInteger(r) && r >= 0 && r <= 7)
    if (s.kind === 'loss') {
      losses++
      assert.ok(!isTriple, 'loss must never be a triple')
      assert.equal(s.multiplier, 0)
      assert.equal(slotPayout(10, s), 0)
      const pair = a === b || b === c || a === c
      assert.equal(pair, s.near)
      if (s.near) near++
    } else {
      triples++
      assert.ok(isTriple)
      if (s.kind === 'jackpot') { jackpots++; assert.equal(a, SLOT_JACKPOT); assert.equal(s.multiplier, 8); assert.equal(slotPayout(5, s), 40) }
      else { assert.notEqual(a, SLOT_JACKPOT); const m = a <= 2 ? 2 : a <= 4 ? 3 : 4; assert.equal(s.multiplier, m); assert.equal(slotPayout(10, s), 10 * m) }
    }
    paid += s.multiplier
  }
  const tr = triples / N, jr = jackpots / N
  console.log(`   triple ${tr.toFixed(4)} jackpot ${jr.toFixed(4)} near/loss ${(near / losses).toFixed(3)} RTP sim ${(paid / N).toFixed(3)} theory ${slotRtp().toFixed(3)}`)
  assert.ok(Math.abs(tr - 0.5) < 0.02, `triple rate ${tr}`)
  assert.ok(Math.abs(jr - 0.0667) < 0.007, `jackpot rate ${jr}`)
  assert.ok(Math.abs(near / losses - 0.4) < 0.02)
  assert.ok(Math.abs(slotOdds().pAnyTriple - 1 / 2) < 1e-9)
  assert.ok(Math.abs(paid / N - slotRtp()) < 0.12)
  assert.ok(slotRtp() > 1.4 && slotRtp() < 1.6, `rtp ${slotRtp()}`)
})

// ───────── video slot ─────────
const S = VS_SPECIAL
const blank = () => [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 0], [4, 0, 1]] // no wins
const withCells = (cells) => { const g = blank(); for (const [r, k, s] of cells) g[r][k] = s; return g }
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const seeded = (seed) => { const r = mulberry(seed); return (n) => Math.floor(r() * n) }

test('video: 10 distinct paylines, one row per reel', () => {
  assert.equal(PAYLINES.length, 10)
  assert.equal(new Set(PAYLINES.map((l) => l.join())).size, 10)
  for (const l of PAYLINES) { assert.equal(l.length, 5); for (const r of l) assert.ok(r >= 0 && r <= 2) }
})
test('video: line win from the left, 3/4/5 of a kind', () => {
  // symbol 3 on the middle row, reels 0..2 only (reel 3/4 middle differ)
  const g = withCells([[0, 1, 3], [1, 1, 3], [2, 1, 3], [3, 1, 0], [4, 1, 1]])
  const ev = vsEvaluate(g, 10)
  const w = ev.lineWins.find((x) => x.line === 0)
  assert.ok(w); assert.equal(w.count, 3); assert.equal(w.sym, 3); assert.equal(w.pay, VS_PAY[3][1] * 1)
  // a win must not start on reel 1
  const g2 = withCells([[0, 1, 0], [1, 1, 3], [2, 1, 3], [3, 1, 3], [4, 1, 3]])
  assert.ok(!vsEvaluate(g2, 10).lineWins.some((x) => x.line === 0))
})
test('video: wild substitutes (also at the start) but is not paid alone below top pair', () => {
  const g = withCells([[0, 1, 3], [1, 1, S], [2, 1, 3], [3, 1, 3], [4, 1, 1]])
  const w = vsEvaluate(g, 10).lineWins.find((x) => x.line === 0)
  assert.equal(w.count, 4); assert.equal(w.sym, 3); assert.equal(w.pay, VS_PAY[3][2])
  const g2 = withCells([[0, 1, S], [1, 1, 2], [2, 1, 2], [3, 1, 0], [4, 1, 1]])
  const w2 = vsEvaluate(g2, 10).lineWins.find((x) => x.line === 0)
  assert.equal(w2.count, 3); assert.equal(w2.sym, 2); assert.equal(w2.pay, VS_PAY[2][1])
  // wilds only beat a worse symbol chain: S S S then low symbols pay as the TOP symbol
  const g3 = withCells([[0, 1, S], [1, 1, S], [2, 1, S], [3, 1, 0], [4, 1, 1]])
  const w3 = vsEvaluate(g3, 10).lineWins.find((x) => x.line === 0)
  assert.equal(w3.sym, VS_TOP); assert.equal(w3.pay, VS_PAY[VS_TOP][1])
})
test('video: high symbols pay 2 of a kind, low do not', () => {
  const hi = withCells([[0, 1, 7], [1, 1, 7], [2, 1, 0], [3, 1, 1], [4, 1, 2]])
  assert.equal(vsEvaluate(hi, 10).lineWins.find((x) => x.line === 0).pay, VS_PAY[7][0])
  const lo = withCells([[0, 1, 3], [1, 1, 3], [2, 1, 0], [3, 1, 1], [4, 1, 2]])
  assert.ok(!vsEvaluate(lo, 10).lineWins.some((x) => x.line === 0))
})
test('video: scatter pays anywhere and triggers at 3', () => {
  const g = withCells([[0, 0, S], [2, 2, S], [4, 1, S]])
  const ev = vsEvaluate(g, 20)
  assert.equal(ev.scatterCount, 3); assert.ok(ev.trigger); assert.equal(ev.scatterPay, 2 * 20)
  const g2 = withCells([[0, 0, S], [2, 2, S]])
  assert.ok(!vsEvaluate(g2, 20).trigger); assert.equal(vsEvaluate(g2, 20).scatterPay, 0)
})
test('video: expanding symbol fills reels and pays regardless of position', () => {
  const sym = 6
  const g = withCells([[0, 0, sym], [2, 2, sym], [4, 1, sym]]) // not on any common line
  const ev = vsEvaluate(g, 10, sym)
  assert.deepEqual(ev.expanded, [0, 2, 4])
  for (const r of [0, 2, 4]) assert.deepEqual(ev.shown[r], [sym, sym, sym])
  assert.ok(ev.expandPay > 0)
  // too few reels: no expansion (high needs 2, low needs 3)
  const one = withCells([[1, 0, sym]])
  assert.equal(vsEvaluate(one, 10, sym).expanded.length, 0)
  const low2 = Array.from({ length: 5 }, () => [0, 2, 3]); low2[0][0] = 1; low2[3][2] = 1
  assert.equal(vsEvaluate(low2, 10, 1).expanded.length, 0)
  // expanding symbol is not paid twice via lines
  assert.ok(!ev.lineWins.some((x) => x.sym === sym))
})
test('video: Vollbild detection (wilds count)', () => {
  const all = (s) => Array.from({ length: 5 }, () => [s, s, s])
  assert.equal(vsEvaluate(all(1), 10).vollbild.bonus, VS_VOLLBILD_LOW * 10)
  assert.equal(vsEvaluate(all(8), 10).vollbild.bonus, VS_VOLLBILD_HIGH * 10)
  const g = all(2); g[0][0] = S; g[4][2] = S
  assert.equal(vsEvaluate(g, 10).vollbild.sym, 2)
  const g2 = all(2); g2[2][1] = 3
  assert.equal(vsEvaluate(g2, 10).vollbild, null)
  // via expansion in free spins
  const f = withCells([[0, 0, 4], [1, 1, 4], [2, 2, 4], [3, 0, 4], [4, 1, 4]])
  assert.ok(vsEvaluate(f, 10, 4).vollbild)
  assert.ok(!vsEvaluate(f, 10).vollbild)
})
test('video: anticipation after two scatters', () => {
  const g = withCells([[0, 0, S], [1, 1, S]])
  assert.deepEqual(vsAnticipation(g), [false, false, true, true, true])
  assert.deepEqual(vsAnticipation(blank()), [false, false, false, false, false])
})
test('video: strips and gamble', () => {
  for (const s of VS_STRIPS) { for (let i = 0; i < s.length; i++) assert.notEqual(s[i], s[(i + 1) % s.length]) }
  let w = 0; const N = 20000
  for (let i = 0; i < N; i++) { const d = gambleDraw('red'); assert.equal(d.win, d.card === 'red'); if (d.win) w++ }
  assert.ok(Math.abs(w / N - 0.5) < 0.02)
})
test('video: 200k spins – hit rate, free-spin trigger, Vollbild, RTP', () => {
  const r = simulate(200000, seeded(20261224))
  console.log(`   hit ${r.hitRate.toFixed(4)} · FS trigger 1/${(1 / r.triggerRate).toFixed(1)} · Vollbild base 1/${(1 / r.vollbildBase).toFixed(0)} · rounds with Vollbild ${(100 * r.roundsWithVollbild / r.rounds).toFixed(1)} % · avg round ${r.avgRoundWin.toFixed(1)}× · RTP ${(100 * r.rtp).toFixed(1)} %`)
  assert.ok(r.hitRate > 0.47 && r.hitRate < 0.55, `hit ${r.hitRate}`)
  assert.ok(r.triggerRate > 1 / 38 && r.triggerRate < 1 / 24, `trigger ${r.triggerRate}`)
  assert.ok(r.vollbildBase > 1 / 450 && r.vollbildBase < 1 / 200, `vollbild ${r.vollbildBase}`)
  const share = r.roundsWithVollbild / r.rounds
  assert.ok(share > 0.15 && share < 0.3, `fs vollbild share ${share}`)
  assert.ok(r.rtp > 1.4 && r.rtp < 1.6, `rtp ${r.rtp}`)
})
test('video: vsSpin default (crypto) rng yields valid grids', () => {
  for (let i = 0; i < 2000; i++) { const g = vsSpin(); assert.equal(g.length, 5); for (const c of g) { assert.equal(c.length, 3); for (const s of c) assert.ok(s >= 0 && s <= 9) } }
})
console.log('games-logic: all tests passed')
