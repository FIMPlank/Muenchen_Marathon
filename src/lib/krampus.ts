import type { ChecklistEntry, Profile } from './backend/types'
import { scoreFor } from '../store/appStore'
import { config } from '../config'

/** Krampus-Modus window for "auto": 21:00–04:59 local time */
export const isKrampusHour = (d = new Date()) => d.getHours() >= 21 || d.getHours() < 5

/** last place by points (tie → latest joined). Needs ≥ 2 runners. */
export function krampusId(profiles: Record<string, Profile>, checklist: Record<string, ChecklistEntry>): string | null {
  const list = Object.values(profiles)
  if (list.length < 2) return null
  let worst: { id: string; pts: number; joined: string } | null = null
  for (const p of list) {
    const pts = scoreFor(checklist, p.id, config.treatGoal).points
    if (!worst || pts < worst.pts || (pts === worst.pts && p.created_at > worst.joined)) worst = { id: p.id, pts, joined: p.created_at }
  }
  return worst?.id ?? null
}

/** harmless, funny penalty dares */
export const DARE_PRESETS: Record<'de' | 'en', string[]> = {
  de: [
    'Sing eine Strophe „Stille Nacht“ – laut und mit Gefühl.',
    'Kauf jemandem aus der Gruppe einen Lebkuchen.',
    'Mach 10 Kniebeugen direkt am Stand.',
    'Sprich die nächsten 5 Minuten nur Bairisch.',
    'Mach ein Selfie mit dem Standbesitzer (fragen nicht vergessen).',
    'Trag bis zum nächsten Checkpoint etwas Weihnachtliches auf dem Kopf.',
    'Erzähl der Gruppe deinen schlechtesten Witz. Alle müssen bewerten.',
    'Bestell auf Englisch mit übertriebenem amerikanischem Akzent.',
    'Halte eine 30-Sekunden-Lobrede auf die nächste Bratwurst.',
    'Lauf bis zum nächsten Stand wie ein Rentier.',
    'Verteile 3 ehrliche Komplimente an Leute aus der Gruppe.',
    'Nächstes Foto: dramatische Pose, ernstes Gesicht, volle Hingabe.',
  ],
  en: [
    'Sing one verse of "Silent Night" – loud and with feeling.',
    'Buy someone in the group a gingerbread.',
    'Do 10 squats right at the stall.',
    'Speak only Bavarian for the next 5 minutes.',
    'Take a selfie with the stall owner (ask first).',
    'Wear something Christmassy on your head until the next checkpoint.',
    'Tell the group your worst joke. Everyone rates it.',
    'Order in German with an over-the-top American accent.',
    'Give a 30-second tribute speech to the next bratwurst.',
    'Walk to the next stall like a reindeer.',
    'Give 3 honest compliments to people in the group.',
    'Next photo: dramatic pose, serious face, full commitment.',
  ],
}
