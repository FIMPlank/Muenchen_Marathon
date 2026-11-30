import { Flame } from 'lucide-react'
import { useT } from '../../i18n'
import { useDareSheet, useKrampusRole } from './useKrampusRole'

/** "Strafe verteilen" — only visible for the current Krampus */
export function KrampusButton({ variant = 'pill', testId }: { variant?: 'pill' | 'icon' | 'wide'; testId?: string }) {
  const t = useT()
  const { iAmKrampus } = useKrampusRole()
  const open = useDareSheet((s) => s.setOpen)
  if (!iAmKrampus) return null
  if (variant === 'icon')
    return (
      <button data-testid={testId} onClick={() => open(true)} aria-label={t('krampusSendDare')} className="pressable flex h-10 w-10 items-center justify-center rounded-full bg-race-500 text-white shadow-[0_0_16px_rgba(224,20,10,.7)]">
        <Flame size={19} />
      </button>
    )
  return (
    <button data-testid={testId} onClick={() => open(true)} className={`btn-primary ${variant === 'wide' ? 'w-full' : ''} shadow-[0_0_24px_rgba(224,20,10,.55)]`}>
      <Flame size={18} /> {t('krampusSendDare')}
    </button>
  )
}
