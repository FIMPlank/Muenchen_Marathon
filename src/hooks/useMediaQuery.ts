import { useSyncExternalStore } from 'react'

/** true while the media query matches; re-renders on change */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
/** ≥ 768px: side rail instead of header + bottom dock */
export const useWide = () => useMediaQuery('(min-width: 768px)')
