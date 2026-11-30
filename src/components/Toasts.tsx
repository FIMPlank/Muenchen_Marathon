import { AlertTriangle, CheckCircle2, Info, Siren } from 'lucide-react'
import { useApp } from '../store/appStore'

const ICON = { info: Info, success: CheckCircle2, error: AlertTriangle, alert: Siren }
const TAG = { info: 'Info', success: 'Check', error: 'Fehler', alert: 'SOS' }

/** Race-ticker style toasts: coloured tag + message. */
export function Toasts() {
  const toasts = useApp((s) => s.toasts)
  const dismiss = useApp((s) => s.dismissToast)
  return (
    <div
      className="pointer-events-none fixed z-[2000] flex flex-col items-center gap-2 px-3 md:items-end"
      style={{ top: 'calc(var(--safe-top) + 76px)', left: 'var(--rail-w)', right: 0 }}
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon = ICON[t.kind]
        const alert = t.kind === 'alert'
        const tone = t.kind === 'error' ? 'bg-race-600 text-white' : t.kind === 'success' ? 'bg-sky-500 text-ink-950' : t.kind === 'alert' ? 'bg-paper text-race-600' : 'bg-paper text-ink-950'
        return (
          <div
            key={t.id}
            className={`fx-toast pointer-events-auto flex w-full max-w-md animate-toast-in items-center gap-3 rounded-[1.25rem] p-2 pr-2.5 text-[0.98rem] font-semibold shadow-[0_24px_48px_-20px_rgba(0,0,0,.9)] ${
              alert ? 'bg-race-500 text-white' : 'chrome'
            }`}
            role={alert || t.kind === 'error' ? 'alert' : 'status'}
            onClick={() => dismiss(t.id)}
          >
            <span className={`fx-toast-tag flex h-10 shrink-0 items-center gap-1.5 rounded-[0.9rem] px-2.5 font-condensed text-[0.68rem] tracking-[0.14em] ${tone} ${alert ? 'animate-pulse' : ''}`}>
              <Icon size={16} strokeWidth={2.4} />
              {TAG[t.kind]}
            </span>
            <span className="fx-toast-text min-w-0 flex-1 py-1 leading-snug">{t.text}</span>
            {t.action && (
              <button
                className="pressable min-h-11 shrink-0 rounded-full bg-paper px-4 font-condensed text-[0.8rem] tracking-[0.1em] text-ink-950"
                onClick={(e) => {
                  e.stopPropagation()
                  t.action!.run()
                  dismiss(t.id)
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
