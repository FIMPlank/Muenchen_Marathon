/** Thin wrapper around the shared FIEBERTRAUM juice (PixelBurst / ScreenShake). */
import { burst } from '../fieber/PixelBurst'
import { shake } from '../fieber/ScreenShake'

export const fxBurst = (x: number, y: number, colors?: string[]) => burst(x, y, { colors, count: 26 })
export const fxShake = (ms = 150) => shake(ms)

export const vibrate = (p: number | number[]) => {
  try {
    navigator.vibrate?.(p)
  } catch {
    /* ignore */
  }
}
