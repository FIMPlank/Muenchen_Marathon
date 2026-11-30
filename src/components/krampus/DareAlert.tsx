import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../../i18n'
import { useApp } from '../../store/appStore'
import { Avatar } from '../Avatar'
import { Mark } from '../brand/Wordmark'

const SNOOZE_MS = 10 * 60_000

/** full-screen chain-rattle alert when the Krampus punishes me */
export function DareAlert() {
  const t = useT()
  const me = useApp((s) => s.me)
  const dares = useApp((s) => s.dares)
  const profiles = useApp((s) => s.profiles)
  const complete = useApp((s) => s.completeDare)
  const toast = useApp((s) => s.toast)
  const [snoozed, setSnoozed] = useState<Record<string, number>>({})
  const [, tick] = useState(0)
  const buzzed = useRef(new Set<string>())

  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(id)
  }, [])

  const dare = useMemo(
    () =>
      Object.values(dares)
        .filter((d) => me && d.to_user === me.id && !d.done_at && !(snoozed[d.id] > Date.now()))
        .sort((a, b) => a.created_at.localeCompare(b.created_at))[0],
    [dares, me, snoozed],
  )

  useEffect(() => {
    if (dare && !buzzed.current.has(dare.id)) {
      buzzed.current.add(dare.id)
      navigator.vibrate?.([300, 120, 300, 120, 600])
    }
  }, [dare])

  if (!dare) return null
  const from = profiles[dare.from_user]
  return createPortal(
    <div className="krampus-intro fixed inset-0 z-[2400] flex flex-col items-center justify-center overflow-hidden px-6 text-center" role="alertdialog" data-testid="dare-alert">
      <div className="chain-strip krampus-chain-rattle absolute inset-x-[-20px] top-[calc(var(--safe-top)+6px)] h-6" aria-hidden />
      <div className="chain-strip krampus-chain-rattle absolute inset-x-[-20px] bottom-[calc(var(--safe-bottom)+6px)] h-6" aria-hidden />
      <div className="krampus-shake flex max-w-lg flex-col items-center">
        <Mark size={84} />
        <div className="mt-6 flex items-center gap-2.5">
          {from && <Avatar profile={from} size={34} />}
          <span className="eyebrow !text-race-400">{t('krampusDareFrom', { name: from?.display_name ?? '?' })}</span>
        </div>
        <p className="mt-6 font-display text-[clamp(1.8rem,7vw,3.2rem)] normal-case leading-[1.02] text-paper [text-shadow:0_0_30px_rgba(255,40,20,.45)]">{dare.text}</p>
        <div className="mt-10 flex w-full flex-col gap-3 sm:flex-row">
          <button
            className="btn-primary flex-1"
            data-testid="dare-done"
            onClick={async () => {
              try {
                await complete(dare.id)
                toast(t('krampusDareCompleted'), 'success')
              } catch (e) {
                toast(t('error', { msg: String((e as Error)?.message ?? e) }), 'error')
              }
            }}
          >
            {t('krampusDareDone')}
          </button>
          <button className="btn-outline flex-1" onClick={() => setSnoozed((s) => ({ ...s, [dare.id]: Date.now() + SNOOZE_MS }))}>
            {t('krampusDareLater')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
