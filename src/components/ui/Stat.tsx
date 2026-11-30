import type { ReactNode } from 'react'

/** Big race number + condensed label, optional "of" total. */
export function Stat({ value, of, label, tone = 'paper', size = 'md', className = '' }: { value: ReactNode; of?: ReactNode; label: ReactNode; tone?: 'paper' | 'race' | 'sky' | 'gold'; size?: 'md' | 'lg'; className?: string }) {
  const color = { paper: 'text-paper', race: 'text-race-500', sky: 'text-sky-400', gold: 'text-gold-400' }[tone]
  return (
    <div className={className}>
      <div className={`numeral ${color} ${size === 'lg' ? 'text-[clamp(3rem,10vw,4.6rem)]' : 'text-[2.4rem]'}`}>
        {value}
        {of != null && <span className="ml-1 text-[0.42em] tracking-normal text-faint">/{of}</span>}
      </div>
      <div className="eyebrow mt-2">{label}</div>
    </div>
  )
}
