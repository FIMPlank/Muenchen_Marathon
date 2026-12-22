import { useEffect } from 'react'
import { useApp } from '../store/appStore'
import { translate } from '../i18n'

const EVERY_MS = 75 * 60_000

/** Costa Blanca: a gentle "drink / sunscreen" nudge every 75 min while the app is open. */
export function useRideReminders() {
  const edition = useApp((s) => s.edition)
  useEffect(() => {
    if (edition !== 'costablanca') return
    let n = 0
    const id = setInterval(() => {
      const s = useApp.getState()
      s.toast(translate(s.lang, n % 2 === 0 ? 'cbcGameRemindDrink' : 'cbcGameRemindSun'), 'info', { ttl: 6000 })
      n++
    }, EVERY_MS)
    return () => clearInterval(id)
  }, [edition])
}
