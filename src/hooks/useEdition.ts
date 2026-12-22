import { useEffect } from 'react'
import { useApp } from '../store/appStore'
import type { Edition } from '../lib/backend/types'

const LS_KEY = 'cmm.edition'

export function readStoredEdition(): Edition {
  try {
    const v = localStorage.getItem(LS_KEY)
    return v === 'muenchen' || v === 'costablanca' ? v : 'christkindl'
  } catch {
    return 'christkindl'
  }
}

/** applied at import time so the very first render (join screen, loading screen) already has the right theme + copy */
if (typeof document !== 'undefined') document.documentElement.dataset.edition = readStoredEdition()

/** current edition (store.edition is seeded from the last seen edition in localStorage, so it also works before joining) */
export function useEditionValue(): Edition {
  return useApp((s) => s.edition)
}

export const BASE_THEME_COLOR: Record<Edition, string> = { christkindl: '#0a0d13', muenchen: '#0b0610', costablanca: '#f3e8cc' }

/** mount once in App: <html data-edition>, theme-color meta, remembers the edition for the next cold start */
export function useEdition(): Edition {
  const edition = useEditionValue()
  useEffect(() => {
    document.documentElement.dataset.edition = edition
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BASE_THEME_COLOR[edition])
    try {
      localStorage.setItem(LS_KEY, edition)
    } catch {
      /* ignore */
    }
  }, [edition])
  return edition
}
