import { create } from 'zustand'

/** Play-money wallet ("Lebkuchen-Taler"), per device. Never real money. */
const KEY = 'cmm.games.taler'
export const START_BALANCE = 100

function load(): number {
  try {
    const v = Number(localStorage.getItem(KEY))
    return Number.isFinite(v) && localStorage.getItem(KEY) != null ? Math.max(0, Math.floor(v)) : START_BALANCE
  } catch {
    return START_BALANCE
  }
}
function save(n: number) {
  try {
    localStorage.setItem(KEY, String(n))
  } catch {
    /* private mode: balance just won't persist */
  }
}

interface Wallet {
  balance: number
  /** credit (or debit with negative) */
  add(delta: number): void
  /** take a stake; false if not enough */
  take(n: number): boolean
  refill(): void
}

export const useWallet = create<Wallet>((set, get) => ({
  balance: load(),
  add(delta) {
    const b = Math.max(0, Math.floor(get().balance + delta))
    save(b)
    set({ balance: b })
  },
  take(n) {
    if (n <= 0) return true
    if (get().balance < n) return false
    get().add(-n)
    return true
  },
  refill() {
    get().add(START_BALANCE)
  },
}))

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function haptic(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* unsupported */
  }
}
