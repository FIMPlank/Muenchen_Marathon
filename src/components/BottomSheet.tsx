import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useT } from '../i18n'
import { useWide } from '../hooks/useMediaQuery'

/**
 * Modal: bottom sheet on phones (drag handle to dismiss), centred dialog on ≥768px.
 * Always portalled to <body> so it sits above the rail / dock.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  eyebrow,
  children,
  tall = false,
  testId,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  eyebrow?: ReactNode
  children: ReactNode
  tall?: boolean
  testId?: string
}) {
  const t = useT()
  const wide = useWide()
  const startY = useRef<number | null>(null)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className={`fixed inset-0 z-[1500] flex justify-center ${wide ? 'items-center p-6' : 'items-end'}`} role="dialog" aria-modal="true" data-testid={testId}>
      <div className="fx-backdrop absolute inset-0 animate-fade-in bg-ink-950/75 backdrop-blur-[4px]" onClick={onClose} />
      <div
        ref={panel}
        className={`fx-sheet relative flex w-full flex-col border border-paper/[0.1] bg-ink-900 shadow-[0_40px_90px_-30px_rgba(0,0,0,.95)] ${
          wide ? `max-w-lg animate-dialog-in rounded-[1.75rem] ${tall ? 'h-[min(86dvh,880px)]' : 'max-h-[86dvh]'}` : `animate-sheet-in rounded-t-[1.75rem] !border-b-0 ${tall ? 'h-[92dvh]' : 'max-h-[90dvh]'}`
        }`}
        style={{ paddingBottom: wide ? 18 : 'calc(var(--safe-bottom) + 14px)' }}
      >
        {/* race-stripe along the top edge */}
        <div className="fx-sheet-stripe pointer-events-none absolute inset-x-0 top-0 flex h-[3px] overflow-hidden rounded-t-[1.75rem]" aria-hidden>
          <span className="w-2/3 bg-sky-500" />
          <span className="flex-1 bg-race-500" />
        </div>
        {!wide && (
          <div
            className="flex touch-none justify-center pb-1 pt-3"
            onPointerDown={(e) => {
              startY.current = e.clientY
              if (panel.current) panel.current.style.transition = 'none'
            }}
            onPointerMove={(e) => {
              if (startY.current == null || !panel.current) return
              panel.current.style.transform = `translateY(${Math.max(0, e.clientY - startY.current)}px)`
            }}
            onPointerUp={(e) => {
              const dy = startY.current == null ? 0 : e.clientY - startY.current
              startY.current = null
              if (!panel.current) return
              panel.current.style.transition = 'transform 260ms cubic-bezier(.16,1,.3,1)'
              if (dy > 90) onClose()
              else panel.current.style.transform = ''
            }}
          >
            <div className="h-1.5 w-11 rounded-full bg-paper/20" />
          </div>
        )}
        {(title || eyebrow) && (
          <div className={`flex items-start gap-3 px-6 pb-4 ${wide ? 'pt-7' : 'pt-2'}`}>
            <div className="min-w-0 flex-1">
              {eyebrow && <div className="eyebrow mb-2 !text-race-400">{eyebrow}</div>}
              {title && <div className="font-display text-[1.75rem] leading-[0.95]">{title}</div>}
            </div>
            <button className="icon-btn !h-11 !w-11 shrink-0" onClick={onClose} aria-label={t('close')}>
              <X size={20} strokeWidth={2.2} />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-2">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
