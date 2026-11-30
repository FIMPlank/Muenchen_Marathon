import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { BottomSheet } from '../BottomSheet'
import { useT } from '../../i18n'

/** Destructive confirmation: title, explanation, red confirm button. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  busy = false,
  onConfirm,
  onClose,
  testId,
}: {
  open: boolean
  title: ReactNode
  children?: ReactNode
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
  testId?: string
}) {
  const t = useT()
  return (
    <BottomSheet open={open} onClose={onClose} eyebrow={t('adminTitle')} title={title}>
      <div className="space-y-5 pb-2">
        {children && <div className="font-serif text-[1.15rem] leading-snug text-paper-dim">{children}</div>}
        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <button className="btn-primary flex-1" onClick={onConfirm} disabled={busy} data-testid={testId}>
            {busy && <Loader2 size={18} className="animate-spin" />}
            {confirmLabel}
          </button>
          <button className="btn-outline flex-1" onClick={onClose} disabled={busy}>
            {t('cancel')}
          </button>
        </div>
      </div>
    </BottomSheet>
  )
}
