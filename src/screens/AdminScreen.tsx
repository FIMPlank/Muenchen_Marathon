import { useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { useT } from '../i18n'
import { SectionHeader } from '../components/ui/SectionHeader'
import { StopsAdmin } from '../components/admin/StopsAdmin'
import { EditionAdmin } from '../components/admin/EditionAdmin'
import { useApp } from '../store/appStore'
import { MembersAdmin } from '../components/admin/MembersAdmin'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { RouteUpload } from '../components/rides/RouteUpload'

/** Organiser tools: manage markets (checkpoints) and members. No extra login by design. */
export function AdminScreen() {
  const t = useT()
  const twoCol = useMediaQuery('(min-width: 1280px)')
  const edition = useApp((s) => s.edition)
  const [section, setSection] = useState<'markets' | 'members'>('markets')
  return (
    <div className="space-y-6 px-4 pb-8 pt-2" data-testid="admin-screen">
      <SectionHeader as="h1" index="06" kicker={t('adminKicker')} title={t('adminTitle')} lead={t('adminLead')} />
      <p className="flex items-start gap-2.5 rounded-2xl border border-gold-400/25 bg-gold-700/15 px-4 py-3 text-[0.92rem] leading-snug text-gold-200">
        <ShieldAlert size={18} className="mt-0.5 shrink-0 text-gold-400" /> {t('adminNoLoginNote')}
      </p>

      <EditionAdmin />
      <p className="font-condensed text-[0.72rem] tracking-[0.14em] text-faint">
        {t('adminEditionStopsNote', { name: t(edition === 'muenchen' ? 'adminEditionMuenchen' : edition === 'costablanca' ? 'cbcGameAdminEdition' : 'adminEditionChristkindl') })}
      </p>

      {edition === 'costablanca' && (
        <section data-testid="admin-routes" className="space-y-3">
          <div className="eyebrow">{t('cbcGameAdminRoutes')}</div>
          <RouteUpload />
        </section>
      )}

      {twoCol ? (
        <div className="grid grid-cols-2 items-start gap-8">
          <StopsAdmin />
          <MembersAdmin />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 rounded-full border border-paper/15 p-1" role="tablist">
            {(['markets', 'members'] as const).map((k) => (
              <button
                key={k}
                role="tab"
                aria-selected={section === k}
                onClick={() => setSection(k)}
                className={`pressable min-h-12 rounded-full font-condensed text-[0.85rem] tracking-[0.12em] ${section === k ? 'bg-paper text-ink-950' : 'text-muted'}`}
                data-testid={`admin-section-${k}`}
              >
                {t(k === 'markets' ? 'adminMarkets' : 'adminMembers')}
              </button>
            ))}
          </div>
          {section === 'markets' ? <StopsAdmin /> : <MembersAdmin />}
        </>
      )}
    </div>
  )
}
