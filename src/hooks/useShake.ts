import { useEffect } from 'react'
import { useApp } from '../store/appStore'

type DMEWithPermission = typeof DeviceMotionEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }

/** iOS 13+ needs an explicit permission request from a user gesture */
export async function requestShakePermission(): Promise<boolean> {
  const D = (typeof DeviceMotionEvent !== 'undefined' ? DeviceMotionEvent : undefined) as DMEWithPermission | undefined
  if (!D) return false
  if (typeof D.requestPermission === 'function') {
    try {
      return (await D.requestPermission()) === 'granted'
    } catch {
      return false
    }
  }
  return true
}

const THRESHOLD = 18 // m/s² above gravity-ish baseline
const DEBOUNCE_MS = 1000

/** listens for shakes while enabled → store.shake() */
export function useShake() {
  const enabled = useApp((s) => s.shakeEnabled)
  const shake = useApp((s) => s.shake)
  useEffect(() => {
    if (!enabled) return
    let last = 0
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration ?? e.accelerationIncludingGravity
      if (!a) return
      const x = a.x ?? 0
      const y = a.y ?? 0
      const z = a.z ?? 0
      // with gravity included, subtract ~g from the magnitude
      const mag = Math.sqrt(x * x + y * y + z * z) - (e.acceleration ? 0 : 9.81)
      const now = Date.now()
      if (mag > THRESHOLD && now - last > DEBOUNCE_MS) {
        last = now
        shake()
        navigator.vibrate?.(30)
      }
    }
    window.addEventListener('devicemotion', onMotion)
    return () => window.removeEventListener('devicemotion', onMotion)
  }, [enabled, shake])
}
