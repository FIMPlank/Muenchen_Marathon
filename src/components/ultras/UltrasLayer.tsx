import '@fontsource/silkscreen/400.css'
import '@fontsource/silkscreen/700.css'
import '@fontsource/pixelify-sans/400.css'
import '@fontsource/pixelify-sans/700.css'
import '../../styles/loewen.css'
import { useEffect } from 'react'
import { useApp } from '../../store/appStore'
import { ChantTicker } from './ChantTicker'
import { Choreo } from './Choreo'
import { Crowd, Flags } from './Crowd'
import { GoalBurst } from './GoalBurst'
import { PyroCanvas } from './PyroCanvas'
import { emitUltra } from './events'

/**
 * Löwen-Modus "Ultras" layer: pyro smoke, crowd, flags, choreo banners, LED chant board, goal burst.
 * Mounted by App; renders nothing outside München edition + active Löwen-Modus. Everything is pointer-events: none.
 */
export function UltrasLayer() {
  const active = useApp((s) => s.krampusActive && s.edition === 'muenchen')
  return active ? <Inner /> : null
}

function Inner() {
  useEffect(() => {
    // celebrate fresh "Maß" / check-in entries (own or from the group, < 5 s old)
    const seen = new Set(Object.keys(useApp.getState().checklist))
    let lastGoal = 0
    return useApp.subscribe((s, prev) => {
      if (s.checklist === prev.checklist) return
      const now = Date.now()
      for (const e of Object.values(s.checklist)) {
        if (seen.has(e.id)) continue
        seen.add(e.id)
        if ((e.kind === 'mass' || e.kind === 'checkin') && now - Date.parse(e.created_at) < 5000 && now - lastGoal > 2500) {
          lastGoal = now
          emitUltra('goal')
        }
      }
    })
  }, [])
  return (
    <>
      <div className="lw-bg" aria-hidden>
        <div className="lw-bg-glow" />
        <div className="lw-bg-bands" />
        <div className="lw-bg-terrace" />
        <div className="lw-bg-scarf-corner lw-scarf-diag" />
        <div className="lw-bg-scarf-corner r lw-scarf-diag" />
      </div>
      <PyroCanvas />
      <div className="lw-haze" aria-hidden />
      <Flags />
      <Crowd />
      <Choreo />
      <ChantTicker />
      <GoalBurst />
    </>
  )
}
