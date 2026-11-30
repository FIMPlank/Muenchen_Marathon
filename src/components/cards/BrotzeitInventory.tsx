import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import type { ChecklistEntry } from '../../lib/backend/types'
import { FoodIcon } from './sprites'
import { fxBurst, vibrate } from './fx'
import './cards.css'

/** Inventory slots (goal = 3) – new items drop and bounce into the next free slot. */
export function BrotzeitSlots({ items, goal, label }: { items: ChecklistEntry[]; goal: number; label: string }) {
  const t = useT()
  const ordered = [...items].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const seen = useRef<Set<string> | null>(null)
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  useEffect(() => {
    const ids = new Set(ordered.map((e) => e.id))
    if (seen.current) {
      const add = [...ids].filter((id) => !seen.current!.has(id))
      if (add.length) {
        setFresh(new Set(add))
        const to = window.setTimeout(() => setFresh(new Set()), 1000)
        seen.current = ids
        return () => window.clearTimeout(to)
      }
    }
    seen.current = ids
  })
  const done = ordered.length >= goal
  return (
    <div data-testid="fieber-inventory">
      <div className="mb-2 flex items-center justify-between font-condensed text-[0.72rem] tracking-[0.2em] text-[#f4ead2]">
        <span>{t('fieberInventory')}</span>
        <span className={done ? 'text-[#ffd24a]' : ''}>{Math.min(ordered.length, goal)}/{goal}</span>
      </div>
      <div className="fb-slots" aria-label={label}>
        {Array.from({ length: goal }, (_, i) => {
          const e = ordered[i]
          return (
            <div key={i} className="fb-slot" data-full={!!e}>
              <span className="n font-condensed">{i + 1}</span>
              {e ? (
                <div key={e.id} className={fresh.has(e.id) ? 'fb-drop' : ''} title={e.label ?? ''}>
                  <FoodIcon label={e.label ?? ''} size={56} />
                </div>
              ) : (
                <span className="font-condensed text-[0.62rem] tracking-[0.16em] text-[#f4ead2]/40">{t('fieberSlotEmpty')}</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** a pickup tile (preset food) */
export function FoodPickup({ label, onPick }: { label: string; onPick: () => void }) {
  return (
    <button
      type="button"
      className="fb-pick font-condensed"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        fxBurst(r.left + r.width / 2, r.top + r.height / 3, ['#ffd24a', '#f6e4c4', '#c9803c'])
        vibrate(10)
        onPick()
      }}
    >
      <FoodIcon label={label} size={40} />
      <span className="max-w-[5.2rem] truncate">{label}</span>
    </button>
  )
}
