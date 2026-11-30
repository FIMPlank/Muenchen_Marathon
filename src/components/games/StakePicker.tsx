import { useT } from '../../i18n'

/** Chip row for stakes. `value` 0 = "no stake" (only when allowNone). */
export function StakePicker({
  value,
  onChange,
  balance,
  options = [5, 10, 25, 50],
  allowAll = false,
  allowNone = false,
  disabled = false,
}: {
  value: number
  onChange: (n: number) => void
  balance: number
  options?: number[]
  allowAll?: boolean
  allowNone?: boolean
  disabled?: boolean
}) {
  const t = useT()
  const chip = (n: number, label: string, key: string) => {
    const on = value === n
    const tooMuch = n > balance
    return (
      <button
        key={key}
        type="button"
        disabled={disabled || (tooMuch && n > 0)}
        onClick={() => onChange(n)}
        aria-pressed={on}
        className={`chip !min-h-12 justify-center tnum ${on ? 'chip-on' : ''} disabled:opacity-35`}
      >
        {label}
      </button>
    )
  }
  return (
    <div>
      <div className="eyebrow mb-2.5">{t('gamesStake')}</div>
      <div className="flex flex-wrap gap-2">
        {allowNone && chip(0, t('gamesNoStake'), 'none')}
        {options.map((n) => chip(n, String(n), String(n)))}
        {allowAll && balance > 0 && !options.includes(balance) && chip(balance, `${t('gamesAllIn')} · ${balance}`, 'all')}
      </div>
    </div>
  )
}
