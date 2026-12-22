import { useState } from 'react'
import { AlertCircle, ArrowDown, ArrowRight, Check, FlaskConical, Globe, KeyRound, Loader2, User } from 'lucide-react'
import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { backend, BackendError } from '../lib/backend'
import { config } from '../config'
import { AVATAR_COLORS, AVATAR_EMOJIS, AVATAR_EMOJIS_MUC } from '../data/avatars'
import { SEED_BREWERIES, SEED_STOPS } from '../data/stops'
import { LANGS } from '../i18n/strings'
import { CoursePoster } from '../components/brand/CoursePoster'
import { CostaPoster } from '../components/join/CostaPoster'
import { RaceBib } from '../components/brand/RaceBib'
import { SectionHeader } from '../components/ui/SectionHeader'
import { HeroTitle } from '../components/join/HeroTitle'
import { HeroStats } from '../components/join/HeroStats'
import { Marquee } from '../components/join/Marquee'
import { HeroRules } from '../components/join/HeroRules'

/**
 * First screen: "Startnummer abholen".
 *  ≥1024: editorial split, hero (58%) | registration panel (42%), both full height.
 *  <1024: hero, then the registration panel underneath (phone gets a jump-to-form CTA).
 */
export function JoinScreen() {
  const t = useT()
  const setMe = useApp((s) => s.setMe)
  const lang = useApp((s) => s.lang)
  const muc = useApp((s) => s.edition) === 'muenchen'
  const cbc = useApp((s) => s.edition) === 'costablanca'
  const setLang = useApp((s) => s.setLang)
  const [name, setName] = useState('')
  const emojis = cbc ? AVATAR_EMOJIS_CBC : muc ? AVATAR_EMOJIS_MUC : AVATAR_EMOJIS
  const [emoji, setEmoji] = useState(() => emojis[Math.floor(Math.random() * emojis.length)])
  const [color, setColor] = useState(() => AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)])
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return setError(t('joinNameRequired'))
    setBusy(true)
    setError(null)
    try {
      const profile = await backend.join({ displayName: name.trim(), emoji, color, groupCode: code })
      navigator.vibrate?.(15)
      setMe(profile)
    } catch (err) {
      navigator.vibrate?.([30, 40, 30])
      if (err instanceof BackendError && err.code === 'bad_code') setError(t('joinBadCode'))
      else setError(t('joinError', { msg: (err as Error)?.message ?? String(err) }))
    } finally {
      setBusy(false)
    }
  }

  const other = LANGS.find((l) => l.id !== lang)
  const langSwitch = (
    <button
      type="button"
      className="pressable flex h-10 items-center gap-2 rounded-full border border-paper/15 bg-ink-950/60 px-3.5 font-condensed text-[0.74rem] tracking-[0.14em] text-paper-dim backdrop-blur hover:text-paper"
      onClick={() => setLang(lang === 'de' ? 'en' : 'de')}
      aria-label={other?.label}
    >
      <Globe size={15} className="text-sky-400" /> {other?.id.toUpperCase()}
    </button>
  )

  return (
    <div className="relative z-10 h-full overflow-y-auto overscroll-contain lg:overflow-hidden">
      <div className="lg:grid lg:h-full lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)]">
        {/* ───────────────────────── HERO ───────────────────────── */}
        <section
          className="@container relative flex flex-col overflow-hidden px-5 sm:px-10 lg:h-full lg:px-12 xl:px-16"
          style={{ paddingTop: 'calc(var(--safe-top) + 22px)' }}
        >
          <HeroTitle aside={<span className="lg:hidden">{langSwitch}</span>} />

          <div className="mt-7 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_38%] gap-x-4 [grid-template-areas:'lead_poster'_'stats_stats'] @2xl:mt-9 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] @2xl:grid-rows-[auto_1fr_auto] @2xl:gap-x-12 @2xl:[grid-template-areas:'lead_poster'_'rules_poster'_'stats_poster']">
            <p className="stagger self-start font-serif text-[1.25rem] leading-[1.25] text-paper-dim [grid-area:lead] @md:text-[1.45rem] @2xl:pb-6 @2xl:text-[1.7rem]" style={{ ['--i' as string]: 3 }}>
              {t('joinLead')}
            </p>

            <HeroRules className="hidden self-center [grid-area:rules] @2xl:block" />

            <div className="mt-6 flex flex-col justify-end [grid-area:stats] @2xl:mt-0">
              <HeroStats />
              <a href="#register" className="btn-primary stagger mt-6 w-full lg:hidden" style={{ ['--i' as string]: 8 }}>
                {t('joinToForm')} <ArrowDown size={18} strokeWidth={2.6} />
              </a>
            </div>

            {/* hero image: the real course, with a giant outlined year behind it */}
            <div className="relative min-h-0 [grid-area:poster] @2xl:-mr-6">
              <span
                aria-hidden
                className="pointer-events-none absolute -right-2 top-1/2 -translate-y-1/2 select-none font-display leading-none text-transparent [-webkit-text-stroke:1px_rgb(var(--paper-rgb)/.09)]"
                style={{ fontSize: 'min(30cqw, 19rem)' }}
              >
                {cbc ? '27' : '26'}
              </span>
              {cbc ? (
                <CostaPoster className="relative mx-auto h-full max-h-[56vh] w-full drop-shadow-[6px_6px_0_rgb(var(--paper-rgb)/.9)] @2xl:max-h-none" />
              ) : (
                <CoursePoster stops={muc ? SEED_BREWERIES : SEED_STOPS} labels className="relative mx-auto h-full max-h-[56vh] w-full @2xl:max-h-none" />
              )}
            </div>
          </div>

          <Marquee className="-mx-5 mt-8 sm:-mx-10 lg:-mx-12 xl:-mx-16" />
        </section>

        {/* ───────────────────────── REGISTRATION ───────────────────────── */}
        <section
          id="register"
          className="relative scroll-mt-4 border-t border-paper/[0.08] bg-ink-950/55 px-5 sm:px-10 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:border-l lg:border-t-0 lg:px-12"
          style={{ paddingBottom: 'calc(var(--safe-bottom) + 32px)' }}
        >
          <form onSubmit={submit} noValidate className="mx-auto flex max-w-[30rem] flex-col gap-6 pt-10 lg:pt-[calc(var(--safe-top)+28px)]">
            <SectionHeader index="01" kicker={t('joinKicker')} title={t('joinPanelTitle')} lead={t('joinPanelLead')} right={<span className="hidden lg:block">{langSwitch}</span>} />

            {/* live bib preview */}
            <div>
              <div className="eyebrow mb-3">{t('joinBibPreview')}</div>
              <div className="relative">
                <div aria-hidden className="absolute inset-x-6 -bottom-3 top-6 rounded-[22px] bg-race-500/25 blur-2xl" />
                <div key={emoji + color} className="relative -rotate-[1.5deg] animate-pop">
                  <RaceBib profile={{ display_name: name.trim() || t('joinName'), emoji, color }} />
                </div>
              </div>
            </div>

            <Field label={t('joinName')} htmlFor="join-name">
              <div className="relative">
                <User size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  id="join-name"
                  data-testid="join-name"
                  className="input !pl-11"
                  value={name}
                  maxLength={40}
                  autoComplete="nickname"
                  placeholder={t('joinNamePlaceholder')}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </Field>

            <Field label={t('joinAvatar')}>
              <div className="grid grid-cols-8 gap-1.5 [&>button]:max-h-11">
                {emojis.map((e) => {
                  const on = emoji === e
                  return (
                    <button
                      key={e}
                      type="button"
                      aria-pressed={on}
                      aria-label={e}
                      onClick={() => setEmoji(e)}
                      className={`pressable flex aspect-square items-center justify-center rounded-full text-[1.35rem] ${on ? 'animate-pop bg-paper/10' : 'bg-paper/[0.04] hover:bg-paper/[0.08]'}`}
                      style={on ? { boxShadow: '0 0 0 2px var(--color-ink-900), 0 0 0 4px var(--color-race-500)' } : undefined}
                    >
                      {e}
                    </button>
                  )
                })}
              </div>
            </Field>

            <Field label={t('joinColor')}>
              <div className="grid grid-cols-8 gap-1.5 [&>button]:max-h-10">
                {AVATAR_COLORS.map((c) => {
                  const on = color === c
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-label={c}
                      aria-pressed={on}
                      onClick={() => setColor(c)}
                      className="pressable flex aspect-square items-center justify-center rounded-full"
                      style={{
                        background: `radial-gradient(110% 110% at 30% 22%, color-mix(in srgb, ${c} 55%, white) 0%, ${c} 50%, color-mix(in srgb, ${c} 70%, black) 100%)`,
                        boxShadow: on ? `0 0 0 2px var(--color-ink-900), 0 0 0 4px ${c}` : 'inset 0 1px 1px rgba(255,255,255,.3)',
                      }}
                    >
                      {on && <Check size={16} strokeWidth={3} className="animate-pop text-white drop-shadow" />}
                    </button>
                  )
                })}
              </div>
            </Field>

            <Field label={t('joinCode')} htmlFor="join-code">
              <div className="relative">
                <KeyRound size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
                <input
                  id="join-code"
                  data-testid="join-code"
                  className="input !pl-11 tracking-[0.08em]"
                  value={code}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder={t('joinCodePlaceholder')}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
            </Field>

            {error && (
              <div role="alert" className="flex animate-fade-in items-start gap-3 rounded-2xl border border-race-500/40 bg-race-700/25 px-4 py-3 text-[0.98rem] font-medium text-race-300">
                <AlertCircle size={20} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <button type="submit" data-testid="join-submit" className="btn-primary h-16 w-full text-[1.05rem]" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> {t('joinBusy')}
                </>
              ) : (
                <>
                  {t('joinButton')} <ArrowRight size={20} strokeWidth={2.6} />
                </>
              )}
            </button>

            {config.demo && (
              <p className="flex items-center justify-center gap-2 font-serif text-[0.98rem] text-faint">
                <FlaskConical size={15} className="text-sky-400" /> {t('demoModeNote')}
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  )
}

/** Costa Blanca Classic avatars: road-cycling week on the Mediterranean */
const AVATAR_EMOJIS_CBC = ['🚴', '🚲', '☀️', '🍊', '🌴', '⛰️', '🌊', '☕', '🥐', '🏅', '🦅', '🐐', '🍋', '🏖️', '⭐', '🎽']

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="eyebrow mb-2.5 block">
        {label}
      </label>
      {children}
    </div>
  )
}
