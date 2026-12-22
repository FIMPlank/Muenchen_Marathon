import type { ReactNode } from 'react'
import { EVENT } from '../../lib/brand'
import { Mark } from '../brand/Wordmark'
import { useApp } from '../../store/appStore'
import { useT } from '../../i18n'

/**
 * Hero lockup. The headline is sized in container-query units so "CHRISTKINDL"
 * always spans the column exactly (no overflow at 360px, no tiny text at 1440px).
 * The parent must be a size container (`@container`).
 */
export function HeroTitle({ aside }: { aside?: ReactNode }) {
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const t = useT()
  if (cbc)
    return (
      <div>
        <div className="stagger flex items-center gap-3" style={{ ['--i' as string]: 0 }}>
          <Mark size={40} />
          <span className="eyebrow !text-paper-dim">{t('cbcEyebrow')}</span>
          <span className="hidden h-px flex-1 bg-paper/20 sm:block" aria-hidden />
          <span className="hidden font-condensed text-[0.72rem] tracking-[0.2em] text-race-500 lg:block">{t('cbcEdition')}</span>
          <span className="ml-auto sm:ml-0">{aside}</span>
        </div>
        <h1 className="mt-6 font-display leading-[0.86]">
          <span className="stagger block" style={{ ['--i' as string]: 1, fontSize: 'min(9.6cqw, 7.6rem)' }}>Costa Blanca</span>
          <span className="stagger relative mt-[0.06em] block text-race-500" style={{ ['--i' as string]: 2, fontSize: 'min(16.4cqw, 14rem)' }}>
            Classic
            <span className="absolute -bottom-[0.02em] left-[0.03em] flex w-[3.4em] flex-col gap-[0.018em]" aria-hidden>
              <span className="block h-[0.035em] bg-[#c8281e]" />
              <span className="block h-[0.035em] bg-[#f6c945]" />
            </span>
          </span>
        </h1>
      </div>
    )
  return (
    <div>
      <div className="stagger flex items-center gap-3" style={{ ['--i' as string]: 0 }}>
        <Mark size={40} />
        <span className="eyebrow !text-paper-dim">
          {muc ? `${t('muenchenEyebrow')} ${EVENT.year}` : `${EVENT.city} · Advent ${EVENT.year}`}
        </span>
        <span className="hidden h-px flex-1 bg-paper/10 sm:block" aria-hidden />
        <span className="hidden font-condensed text-[0.72rem] tracking-[0.2em] text-race-400 lg:block">{muc ? 'Ed. Nº 02' : 'Ed. Nº 01'}</span>
        <span className="ml-auto sm:ml-0">{aside}</span>
      </div>
      <h1 className="mt-6 font-display leading-[0.86]" style={{ fontSize: muc ? 'min(12.2cqw, 9.4rem)' : 'min(10.9cqw, 8.3rem)' }}>
        <span className="stagger block" style={{ ['--i' as string]: 1 }}>
          {muc ? 'München' : 'Christkindl'}
        </span>
        <span className="stagger relative block" style={{ ['--i' as string]: 2 }}>
          Marathon
          <span className="absolute -bottom-[0.06em] left-[0.04em] h-[0.075em] w-[2.1em] origin-left bg-race-500" aria-hidden />
        </span>
      </h1>
    </div>
  )
}
