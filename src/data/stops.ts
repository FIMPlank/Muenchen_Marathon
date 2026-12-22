import type { Stop } from '../lib/backend/types'

/**
 * Mirror of supabase/migrations/*_seed_stops.sql (keep in sync!).
 * Used by demo mode and as an offline fallback.
 * Coordinates were sanity-checked against OpenStreetMap positions of each square/market;
 * Isartor was nudged ~45 m west onto the gate itself.
 */
export const SEED_STOPS: Stop[] = [
  { id: 1, order: 1, name: 'Chinesischer Turm', subtitle: 'Weihnachtsmarkt im Englischen Garten', lat: 48.1527, lng: 11.592, radius_m: 75, edition: 'christkindl' },
  { id: 2, order: 2, name: 'Mittelaltermarkt', subtitle: 'Wittelsbacherplatz', lat: 48.1437, lng: 11.5769, radius_m: 75, edition: 'christkindl' },
  { id: 3, order: 3, name: 'Residenz', subtitle: 'Weihnachtsdorf im Kaiserhof', lat: 48.1416, lng: 11.5792, radius_m: 75, edition: 'christkindl' },
  { id: 4, order: 4, name: 'Am Alten Hof', subtitle: 'Advent im Alten Hof', lat: 48.1381, lng: 11.5785, radius_m: 60, edition: 'christkindl' },
  { id: 5, order: 5, name: 'Marienplatz', subtitle: 'Münchner Christkindlmarkt', lat: 48.1373, lng: 11.5755, radius_m: 90, edition: 'christkindl' },
  { id: 6, order: 6, name: 'Viktualienmarkt', subtitle: 'Weihnachtsmarkt am Viktualienmarkt', lat: 48.1351, lng: 11.5762, radius_m: 75, edition: 'christkindl' },
  { id: 7, order: 7, name: 'Isartor', subtitle: 'Wintermarkt am Isartor', lat: 48.135, lng: 11.5821, radius_m: 75, edition: 'christkindl' },
  { id: 8, order: 8, name: 'Weißenburger Platz', subtitle: 'Haidhauser Weihnachtsmarkt', lat: 48.129, lng: 11.5955, radius_m: 75, edition: 'christkindl' },
  { id: 9, order: 9, name: 'ZIEL: Gans Woanders', subtitle: 'Pilgersheimer Str. 13', lat: 48.1195, lng: 11.5785, radius_m: 50, edition: 'christkindl' },
]

/** München Marathon: 6 breweries. Mirror of the seed in *_editions.sql (ids 101..106). */
export const SEED_BREWERIES: Stop[] = [
  { id: 101, order: 1, name: 'Löwenbräukeller', subtitle: 'Nymphenburger Str. 2', lat: 48.1486, lng: 11.555, radius_m: 60, edition: 'muenchen' },
  { id: 102, order: 2, name: 'Augustiner-Keller', subtitle: 'Arnulfstr. 52 · Biergarten', lat: 48.1443, lng: 11.5527, radius_m: 60, edition: 'muenchen' },
  { id: 103, order: 3, name: 'Hacker-Haus', subtitle: 'Hacker-Pschorr · Sendlinger Str. 14', lat: 48.1357, lng: 11.57, radius_m: 60, edition: 'muenchen' },
  { id: 104, order: 4, name: 'Spatenhaus an der Oper', subtitle: 'Spaten · Residenzstr. 12', lat: 48.14, lng: 11.578, radius_m: 60, edition: 'muenchen' },
  { id: 105, order: 5, name: 'Hofbräuhaus', subtitle: 'Platzl 9', lat: 48.1376, lng: 11.5799, radius_m: 60, edition: 'muenchen' },
  { id: 106, order: 6, name: 'ZIEL: Paulaner am Nockherberg', subtitle: 'Hochstr. 77', lat: 48.1215, lng: 11.5862, radius_m: 60, edition: 'muenchen' },
]

/**
 * Costa Blanca Classic: example checkpoints (ids 201..203), edit them in the admin.
 * Mirror of the seed in *_costablanca.sql. The foot of the Coll de Rates climb (Parcent) is APPROXIMATE.
 */
export const SEED_COSTABLANCA: Stop[] = [
  { id: 201, order: 1, name: 'Dénia · Start/Ziel', subtitle: 'Strand', lat: 38.8408, lng: 0.1057, radius_m: 100, edition: 'costablanca', kind: 'finish', day: null, foot_lat: null, foot_lng: null },
  { id: 202, order: 2, name: 'Coll de Rates', subtitle: 'Gipfel · Fußpunkt Parcent ca. (ungefähr)', lat: 38.7186, lng: -0.087, radius_m: 80, edition: 'costablanca', kind: 'summit', day: null, foot_lat: 38.73, foot_lng: -0.112 },
  { id: 203, order: 3, name: 'Café in Jalón/Xaló', subtitle: 'Beispiel – im Admin anpassen', lat: 38.7405, lng: -0.0094, radius_m: 60, edition: 'costablanca', kind: 'cafe', day: null, foot_lat: null, foot_lng: null },
]
