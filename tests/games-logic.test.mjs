// node --experimental-strip-types tests/games-logic.test.mjs
import assert from 'node:assert/strict'
import { makeShoe, handValue, isBlackjack, dealerPlay, settle, dealerShouldHit, segmentAt, spinTo, shuffle, randInt } from '../src/lib/games/core.ts'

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
console.log('games-logic: all tests passed')
