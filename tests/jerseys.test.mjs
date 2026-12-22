// run: node --experimental-strip-types tests/jerseys.test.mjs
import assert from 'node:assert/strict'
import { computeJerseys, formatClimb } from '../src/lib/jerseys.ts'

const profiles = { a: { id: 'a', display_name: 'Anna' }, b: { id: 'b', display_name: 'Ben' }, c: { id: 'c', display_name: 'Cem' } }
let n = 0
const e = (user_id, kind, stop_id, at = '2027-04-26T10:00:00Z') => ({ id: String(n++), user_id, kind, stop_id, label: null, created_at: at, edition: 'costablanca' })
const list = (...xs) => Object.fromEntries(xs.map((x) => [x.id, x]))
const ride = (user_id, km, climbs = []) => ({ id: String(n++), user_id, day: 1, distance_m: km * 1000, elevation_gain_m: 500, moving_time_s: 3600, started_at: null, climbs, source_url: null, created_at: '', edition: 'costablanca' })
const rides = (...xs) => Object.fromEntries(xs.map((x) => [x.id, x]))

// empty group: nobody holds a jersey
let r = computeJerseys({ profiles, checklist: {}, rides: {}, photos: {} })
assert.deepEqual(r.holders, { rojo: null, lunares: null, verde: null, blanco: null, farolillo: null })

const checklist = list(
  e('a', 'cafe', 1), e('a', 'cafe', 2), e('a', 'checkin', 1, '2027-04-26T09:45:00Z'),
  e('b', 'summit', 3), e('b', 'checkin', 1, '2027-04-26T09:30:00Z'), e('b', 'finish_drink', 9),
)
r = computeJerseys({
  profiles, checklist,
  rides: rides(ride('a', 100, [{ stop_id: 3, seconds: 1900 }]), ride('b', 33, [{ stop_id: 3, seconds: 1800 }]), ride('c', 400)),
  photos: { p1: { user_id: 'c' }, p2: { user_id: 'c' }, p3: { user_id: 'a' } },
})
const row = (id) => r.rows.find((x) => x.userId === id)
// a: 2 cafés + 1 checkin + 10 km-pts + summit via climb time (2) = 15
assert.equal(row('a').points, 2 + 1 + 10 + 2)
// b: summit 2 + checkin 1 + finish 1 + 3 km-pts = 7
assert.equal(row('b').points, 2 + 1 + 1 + 3)
// c: 40 (cap, 400 km)
assert.equal(row('c').points, 40)
assert.equal(r.holders.rojo, 'c')
assert.equal(r.holders.farolillo, 'b')
// polka: b fastest (+3), a 2nd (+2), both reached = 2 → b 5, a 4
assert.equal(row('b').climbPoints, 5)
assert.equal(row('a').climbPoints, 4)
assert.equal(r.holders.lunares, 'b')
assert.deepEqual(r.climbs[3].map((x) => x.userId), ['b', 'a'])
// green: a has 2 cafés + 0 sprint (b was first at stop 1) → 2 ; b has 1 sprint
assert.equal(row('a').greenPoints, 2)
assert.equal(row('b').sprints, 1)
assert.equal(r.holders.verde, 'a')
assert.equal(r.holders.blanco, 'c')
assert.equal(r.rows[0].rank, 1)
// ties share a rank, deterministic by name
r = computeJerseys({ profiles, checklist: list(e('a', 'cafe', 1), e('b', 'cafe', 1)), rides: {}, photos: {} })
assert.deepEqual(r.rows.map((x) => x.rank), [1, 1, 3])
assert.equal(r.holders.rojo, 'a')
assert.equal(r.holders.farolillo, 'c')
assert.equal(formatClimb(1805), '30:05')
assert.equal(formatClimb(3725), '1:02:05')
console.log('jerseys ok')
