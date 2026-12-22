// run: node --experimental-strip-types tests/gpx.test.mjs
import assert from 'node:assert/strict'
import { parseGpx, rideStats, simplify, timeClimb, elevationProfile, elevationGain, haversine, toTuples } from '../src/lib/gpx.ts'

// synthetic ride: flat 2 km east, then 4 km climb north gaining 300 m at 10 km/h, then 1 min stop, descent
const lat0 = 38.84, lon0 = 0.11
const pts = []
let t = Date.parse('2027-04-26T08:00:00Z')
const mPerDegLat = 111195
const add = (lat, lon, ele, dt = 5) => { t += dt * 1000; pts.push({ lat, lon, ele, t }) }
for (let i = 0; i <= 100; i++) add(lat0, lon0 + (i * 20) / (mPerDegLat * Math.cos(lat0 * Math.PI / 180)), 10, 4) // 2 km @18km/h
const footLat = lat0
const footLon = pts[pts.length - 1].lon
for (let i = 1; i <= 200; i++) add(lat0 + (i * 20) / mPerDegLat, footLon, 10 + (i * 300) / 200 + (i % 2 ? 0.4 : -0.4), 7) // 4 km @10km/h
const summit = { lat: pts[pts.length - 1].lat, lng: footLon }
for (let i = 0; i < 12; i++) add(summit.lat, footLon, 310, 5) // stopped 60 s
const gpx = `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><metadata><name>Test</name></metadata><trk><trkseg>${
  pts.map((p) => `<trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}"><ele>${p.ele.toFixed(1)}</ele><time>${new Date(p.t).toISOString()}</time></trkpt>`).join('\n')
}</trkseg></trk></gpx>`

const parsed = parseGpx(gpx)
assert.equal(parsed.points.length, pts.length)
const st = rideStats(parsed.points)
assert.ok(Math.abs(st.distance_m - 6000) < 80, `dist ${st.distance_m}`)
assert.ok(Math.abs(st.elevation_gain_m - 300) < 20, `gain ${st.elevation_gain_m}`)
assert.ok(st.moving_time_s > 400 + 1300 && st.moving_time_s < 400 + 1400 + 5, `moving ${st.moving_time_s}`)
assert.ok(st.elapsed_s >= st.moving_time_s + 55, 'stop excluded from moving time')
assert.equal(st.started_at, '2027-04-26T08:00:04.000Z')

// climb timing: foot = end of flat, summit = top. 200 pts * 7 s = 1400 s
const c = timeClimb(parsed.points, { lat: footLat, lng: footLon }, summit)
assert.ok(c != null && Math.abs(c - 1400) <= 60, `climb ${c}`)
assert.equal(timeClimb(parsed.points, { lat: 40, lng: 1 }, summit), null, 'foot never visited')
assert.equal(timeClimb(parsed.points, { lat: footLat, lng: footLon }, { lat: 39, lng: 0 }), null, 'summit never reached')

// noise below threshold is not counted as gain
const noisy = Array.from({ length: 200 }, (_, i) => ({ lat: 1, lon: 1 + i * 1e-5, ele: 100 + (i % 2 ? 1 : -1), t: null }))
assert.ok(elevationGain(noisy) < 3, 'jitter ignored')

// simplify
const big = Array.from({ length: 6000 }, (_, i) => ({ lat: 38 + i * 1e-4, lon: 0.1 + Math.sin(i / 200) * 0.01, ele: i % 50, t: null }))
const s = simplify(big, 1500)
assert.ok(s.length <= 1500 && s.length > 50, `simplified ${s.length}`)
assert.deepEqual(s[0], big[0]); assert.deepEqual(s[s.length - 1], big[big.length - 1])
assert.equal(simplify(big.slice(0, 100), 1500).length, 100)

// profile
const prof = elevationProfile(parsed.points, 50)
assert.equal(prof.length, 50)
assert.ok(Math.abs(prof[49].d - st.distance_m) < 80 && prof[49].ele > 290)
assert.ok(prof[0].ele < 20)

// rte + tcx
const rte = `<gpx><rte><rtept lat="38.8" lon="0.1"><ele>5</ele></rtept><rtept lat="38.81" lon="0.11"><ele>9</ele></rtept></rte></gpx>`
assert.equal(parseGpx(rte).points.length, 2)
const tcx = `<TrainingCenterDatabase><Activities><Activity><Lap><Track>
<Trackpoint><Time>2027-04-26T08:00:00Z</Time><Position><LatitudeDegrees>38.8</LatitudeDegrees><LongitudeDegrees>0.1</LongitudeDegrees></Position><AltitudeMeters>5</AltitudeMeters></Trackpoint>
<Trackpoint><Time>2027-04-26T08:00:10Z</Time><Position><LatitudeDegrees>38.801</LatitudeDegrees><LongitudeDegrees>0.1</LongitudeDegrees></Position><AltitudeMeters>7</AltitudeMeters></Trackpoint>
</Track></Lap></Activity></Activities></TrainingCenterDatabase>`
const tp = parseGpx(tcx)
assert.equal(tp.points.length, 2)
assert.equal(tp.points[1].ele, 7)
assert.ok(Math.abs(haversine(tp.points[0], tp.points[1]) - 111) < 2)
assert.throws(() => parseGpx('<gpx></gpx>'))
assert.equal(toTuples(parsed.points.slice(0, 1))[0].length, 3)
console.log('gpx tests ok')
