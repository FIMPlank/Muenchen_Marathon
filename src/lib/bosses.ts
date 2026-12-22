import type { Stop } from './backend/types'

type StopLike = Pick<Stop, 'id' | 'name'> & Partial<Pick<Stop, 'kind' | 'edition'>>
/**
 * Brewery bosses (München edition). CONTRACT shared by the design agent (visuals)
 * and the implementation agent (data + logic). Visual components live in
 * src/components/bosses/ and must accept exactly these props.
 */
export type BossId = 'loewenbraeu' | 'augustiner' | 'hacker' | 'spaten' | 'hofbraeu' | 'paulaner' | 'wirt' | 'abuelo' | 'subida'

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

/* ───────────── data + logic (implementation) ───────────── */

export const BOSSES: Record<BossId, BossDef> = {
  loewenbraeu: {
    id: 'loewenbraeu',
    name: 'Da Oide Löwengrantler',
    subtext: 'Wos wuisd? Mia ham zua. Scho seit 1883.',
    taunts: [
      'Des is koa Maß, des is a Witz.',
      'Gehts weida, i hob Feierabend!',
      'Mei, san mia heit wieda zaach.',
      'Bei uns hod ma fria no richtig gsoffa.',
      'Mia ham koa Weißbier-Karte, merk da des.',
      'Hock di hi und schau ned so damisch.',
      'A Löwe grantlt ned. A Löwe brüllt. Grrr.',
    ],
    defeatLine: 'Bassd scho… sauf ma no oane.',
    loot: 'Grantler-Hut',
  },
  augustiner: {
    id: 'augustiner',
    name: 'Kellermeister Gustl, da Fasslgeist',
    subtext: 'Do kannt a jeda kemma. Kimmt aber koana.',
    taunts: [
      'Aus dem Holzfassl, ned aus da Dosn, du Preiss!',
      'Mia schenken nur aus, wos guad is. Also oiss.',
      'Hoid, des Fassl is no ned o’zapft!',
      'Im Keller is’s kühl, aber mei Herz erst recht.',
      'Wer zspät kimmt, den bestraft da Gustl.',
      'Brezn host dabei? Na? Dann schleich di.',
      'Huuuuh… i spuk nur zum Spaß. Vielleicht.',
    ],
    defeatLine: 'Pfiat di… i geh ins Fassl z’ruck.',
    loot: 'Fasslgeist-Laterne',
  },
  hacker: {
    id: 'hacker',
    name: 'Da Pschorr-Hacker',
    subtext: 'Bassd scho. Basst gar nix.',
    taunts: [
      'Des hob i ned bestellt, des hob i ned gmacht.',
      'Hacker, Pschorr oder Himmel? Is oiss des Gleiche.',
      'Kloan, aber oho. Und grantig.',
      'Mei, wos soi i do song… nix.',
      'Gehts hoam, di Maß wird scho warm.',
      'Ihr mit eierm Gschmarri.',
      'I hack eich glei in Stückal. Spaß!',
    ],
    defeatLine: 'Bassd scho… hack ma’s.',
    loot: 'Hacker-Beil (Gummi)',
  },
  spaten: {
    id: 'spaten',
    name: 'Da Spatn-Brummbär',
    subtext: 'Reserviert. Für wen? Ned für di.',
    taunts: [
      'Brrrmmm. Reserviert.',
      'Da Tisch is bsetzt. Vo mir.',
      'Frogst a no nach Platz? Mutig.',
      'Mia ham Oper. Du hast Durscht. Passt ned.',
      'I brumm, weil i mog. Und weil i muass.',
      'Gehst glei wieder, oder brauchst a Tatzn?',
      'Grrr… des is mei Honigtopf, ned dei Bierkrug.',
    ],
    defeatLine: 'Na gut… setz di hi. Aber leise.',
    loot: 'Bärentatzen-Bierdeckel',
  },
  hofbraeu: {
    id: 'hofbraeu',
    name: 'Resi, die dreiköpfige Hofbräu-Hydra',
    subtext: "Oans nach'm andern. Und zwar wann i mog.",
    taunts: [
      'Oans! Zwoa! Drei Mäuler, koa Geduld!',
      'Schnauf ned so, do san Touristen.',
      'Kopf Nummer zwoa mog di ned.',
      'Wuist an Sitzplatz? Do host a Stehplatz.',
      'Dreimal Prost, einmal Rauswurf.',
      'Sing mit, oder geh hoam: Eins, zsuffa!',
      'Resi hod gsagt: Schleich di.',
    ],
    defeatLine: 'Au weh… alle drei Köpf duselig.',
    loot: 'Hydra-Schürze',
  },
  paulaner: {
    id: 'paulaner',
    name: 'Da Nockherberg-Golem',
    subtext: 'Ihr seids ja no ned amoi warm.',
    taunts: [
      'Ihr schmeckts ned amoi des Starkbier!',
      'Fastenzeit? Bei mir is Dauerfasten. Vo Mitleid.',
      'I bin aus Stoa. Und aus Prinzip stur.',
      'Nockherberg, do wird gsungen und gstritten.',
      'Ihr seids scho müad? Mia fanga erst o.',
      'Salvator-Wucht! Spürst as?',
      'Wer des bis zum Ziel schafft, derf mi duzen.',
      'Rumms. Des war nur a Wetzerl.',
    ],
    defeatLine: 'Bröselbröselbrösel… Prost, ihr Helden.',
    loot: 'Golem-Krug',
    final: true,
  },
  wirt: {
    id: 'wirt',
    name: 'Da Wirt',
    subtext: 'Kimmst spät. Wia oiwei.',
    taunts: [
      'Kimmst a no? Mia ham glei zua.',
      'Wos mogst? Bier? Is aus.',
      'Zoin duast vorher. Is bei uns so.',
      'Mei, a Neuer. Oiso wieder koa Trinkgeld.',
      'Bassd scho, aber trotzdem naa.',
      'Setz di ned auf mei Stammtisch-Stuhl!',
    ],
    defeatLine: 'Bassd scho… geh, schenk i dir oans ei.',
    loot: 'Wirts-Schürze',
  },
  abuelo: {
    id: 'abuelo',
    name: 'El Abuelo del Coll',
    subtext: '¿Ya estás cansado? Mi burro sube más rápido.',
    taunts: [
      '¡Más rápido, chaval! Mi burro ya está arriba.',
      'Ihr Radler mit euren Carbon-Rädchen… pfff.',
      '¿Eso es una bici? Mi Vespa tiene más fuerza.',
      'Hace 60 años subía esto con sandalias.',
      'Trink Wasser, Gringo. Und mach Platz!',
      '¡Ay, qué calor! Aber ihr schwitzt mehr.',
      'Noch 3 Kehren. Oder 13. Ich hab aufgehört zu zählen.',
    ],
    defeatLine: 'Vale, vale… ¡Ihr habt gewonnen! Un café?',
    loot: 'Abuelo-Sombrero',
  },
  subida: {
    id: 'subida',
    name: 'La Subida',
    subtext: 'Ich bin steil. Und ich bleibe steil.',
    taunts: [
      'Zwölf Prozent. Und das ist erst die Einleitung.',
      'Schon wieder ein Gang runter? Süß.',
      'Ich hab Zeit. Bis zum Sonnenuntergang.',
      'Sieh nach oben. Nein, da ist nicht der Gipfel.',
      'Meine Serpentinen kennen dein Herz. Es rast.',
      'Sol, sol, sol… und kein Schatten.',
    ],
    defeatLine: 'Pfff… geschafft. Genieß die Abfahrt.',
    loot: 'Bergkönig-Krone',
  },
}

/** boss order in the tour (final boss last) */
export const BOSS_ORDER: BossId[] = ['loewenbraeu', 'augustiner', 'hacker', 'spaten', 'hofbraeu', 'paulaner']

const BY_ID: Record<number, BossId> = { 101: 'loewenbraeu', 102: 'augustiner', 103: 'hacker', 104: 'spaten', 105: 'hofbraeu', 106: 'paulaner' }
const KEYWORDS: [RegExp, BossId][] = [
  [/l(ö|oe)wenbr(ä|ae)u/i, 'loewenbraeu'],
  [/augustiner/i, 'augustiner'],
  [/hacker|pschorr/i, 'hacker'],
  [/spaten/i, 'spaten'],
  [/hofbr(ä|ae)u/i, 'hofbraeu'],
  [/paulaner|nockherberg/i, 'paulaner'],
]

export function bossIdForStop(stop: StopLike): BossId {
  if (stop.edition === 'costablanca') return /rates/i.test(stop.name) ? 'abuelo' : 'subida'
  if (BY_ID[stop.id]) return BY_ID[stop.id]
  for (const [re, id] of KEYWORDS) if (re.test(stop.name)) return id
  return 'wirt'
}
export function bossForStop(stop: StopLike): BossDef {
  return BOSSES[bossIdForStop(stop)]
}
/** boss encounters exist for every München stop and for costablanca summits only */
export function hasBoss(stop: Pick<Stop, 'edition' | 'kind'> | null | undefined, edition: string): boolean {
  if (!stop) return false
  if (edition === 'muenchen') return true
  return edition === 'costablanca' && stop.kind === 'summit'
}
export function kickerFor(stop: StopLike & Pick<Stop, 'order'>): string {
  const boss = bossForStop(stop)
  if (stop.edition === 'costablanca') return `GIPFEL-BOSS · ${stop.name.toUpperCase()}`
  const name = stop.name.replace(/^ZIEL:\s*/i, '').toUpperCase()
  if (boss.final) return `FINAL BOSS · ${name}`
  return `BOSS ${String(stop.order).padStart(2, '0')} · ${name}`
}
