import { useEffect, useState, type ReactNode } from 'react'
import { Cat, Check, ChevronRight, Download, Flame, Languages, Loader2, LogOut, MonitorSmartphone, Radio, ShieldCheck, Smartphone, Snowflake, Sun } from 'lucide-react'
import { requestShakePermission } from '../hooks/useShake'
import { useT } from '../i18n'
import { useApp } from '../store/appStore'
import { backend } from '../lib/backend'
import { BottomSheet } from '../components/BottomSheet'
import { RaceBib } from '../components/brand/RaceBib'
import { AVATAR_COLORS, AVATAR_EMOJIS, AVATAR_EMOJIS_MUC } from '../data/avatars'
import { LANGS } from '../i18n/strings'
import { config } from '../config'
import { bibNumbers } from '../lib/brand'

const isIOS = typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))

/** sky pill switch (visual only; the row owns role="switch") */
function Switch({ on }: { on: boolean }) {
  return (
    <span aria-hidden className={`relative h-8 w-[54px] shrink-0 rounded-full transition-colors duration-300 ${on ? 'bg-sky-500' : 'bg-paper/12 ring-1 ring-inset ring-paper/10'}`}>
      <span
        className="absolute top-1 h-6 w-6 rounded-full bg-paper shadow-[0_2px_6px_rgba(0,0,0,.45)]"
        style={{ left: on ? 26 : 4, transition: 'left 360ms cubic-bezier(0.34,1.56,0.64,1)' }}
      />
    </span>
  )
}

function IconTile({ children, tone = 'paper' }: { children: ReactNode; tone?: 'paper' | 'sky' | 'race' }) {
  const c = { paper: 'bg-paper/[0.06] text-paper-dim', sky: 'bg-sky-500/12 text-sky-300', race: 'bg-race-500/12 text-race-400' }[tone]
  return <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c}`}>{children}</span>
}

function SwitchRow({ icon, label, hint, checked, onChange, testId, disabled }: { icon: ReactNode; label: string; hint?: ReactNode; checked: boolean; onChange: (v: boolean) => void; testId: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-testid={testId}
      disabled={disabled}
      onClick={() => {
        navigator.vibrate?.(10)
        onChange(!checked)
      }}
      className="flex min-h-[4.5rem] w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-paper/[0.03] active:bg-paper/[0.05] disabled:opacity-45"
    >
      <IconTile tone={checked ? 'sky' : 'paper'}>{icon}</IconTile>
      <span className="min-w-0 flex-1">
        <span className="block text-[1.02rem] font-semibold">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.86rem] leading-snug text-muted">{hint}</span>}
      </span>
      <Switch on={checked} />
    </button>
  )
}

function Section({ index, title, children, footer }: { index: string; title: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="mb-8">
      <h3 className="mb-3 flex items-center gap-3">
        <span className="numeral text-[0.78rem] text-race-500">{index}</span>
        <span className="h-px w-6 bg-race-500/60" aria-hidden />
        <span className="eyebrow">{title}</span>
      </h3>
      {children && <div className="surface divide-y divide-paper/[0.07] overflow-hidden">{children}</div>}
      {footer && <div className="mt-3">{footer}</div>}
    </section>
  )
}

export function SettingsSheet() {
  const t = useT()
  const open = useApp((s) => s.settingsOpen)
  const setOpen = useApp((s) => s.setSettingsOpen)
  const me = useApp((s) => s.me)
  const setMe = useApp((s) => s.setMe)
  const profiles = useApp((s) => s.profiles)
  const sharing = useApp((s) => s.sharing)
  const setSharing = useApp((s) => s.setSharing)
  const wake = useApp((s) => s.wakeLockWanted)
  const setWake = useApp((s) => s.setWakeLockWanted)
  const lang = useApp((s) => s.lang)
  const edition = useApp((s) => s.edition)
  const setLang = useApp((s) => s.setLang)
  const toast = useApp((s) => s.toast)

  const [name, setName] = useState(me?.display_name ?? '')
  const [emoji, setEmoji] = useState(me?.emoji ?? '🎅')
  const [color, setColor] = useState(me?.color ?? AVATAR_COLORS[0])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open && me) {
      setName(me.display_name)
      setEmoji(me.emoji)
      setColor(me.color)
    }
  }, [open, me])

  const wakeSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const dirty = !!me && (name.trim() !== me.display_name || emoji !== me.emoji || color !== me.color)
  const bib = me ? bibNumbers({ ...profiles, [me.id]: me })[me.id] : undefined

  async function saveProfile() {
    if (!name.trim()) return toast(t('joinNameRequired'), 'error')
    setSaving(true)
    try {
      setMe(await backend.updateProfile({ display_name: name.trim(), emoji, color }))
      toast(t('saved'), 'success', { ttl: 1500 })
    } catch (e) {
      toast(t('error', { msg: (e as Error).message }), 'error')
    } finally {
      setSaving(false)
    }
  }

  function toggleSharing(on: boolean) {
    setSharing(on)
    if (!on) backend.deleteLocation().catch(() => {})
  }

  async function signOut() {
    if (!confirm(t('confirmSignOut'))) return
    await backend.signOut().catch(() => {})
    setOpen(false)
    setMe(null)
  }

  if (!me) return null
  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} eyebrow={t('settingsRunner')} title={t('settings')} tall testId="settings-sheet">
      {/* ── runner profile: live bib + edit ── */}
      <section className="mb-8">
        <div key={emoji + color} className="animate-pop">
          <RaceBib profile={{ display_name: name.trim() || me.display_name, emoji, color }} bib={bib} />
        </div>

        <label className="eyebrow mb-2 mt-6 block" htmlFor="settings-name">
          {t('joinName')}
        </label>
        <input id="settings-name" className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />

        <div className="eyebrow mb-2 mt-5">{t('joinAvatar')}</div>
        <div className="no-scrollbar fade-x -mx-1 flex gap-1.5 overflow-x-auto px-1 py-1.5">
          {(edition === 'muenchen' ? AVATAR_EMOJIS_MUC : AVATAR_EMOJIS).map((e) => {
            const on = emoji === e
            return (
              <button
                key={e}
                type="button"
                aria-pressed={on}
                aria-label={e}
                onClick={() => setEmoji(e)}
                className={`pressable flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[1.4rem] ${on ? 'bg-paper/10' : 'bg-paper/[0.04]'}`}
                style={on ? { boxShadow: '0 0 0 2px var(--color-ink-900), 0 0 0 4px var(--color-race-500)' } : undefined}
              >
                {e}
              </button>
            )
          })}
        </div>

        <div className="eyebrow mb-2 mt-4">{t('joinColor')}</div>
        <div className="grid grid-cols-8 gap-1.5">
          {AVATAR_COLORS.map((c) => {
            const on = color === c
            return (
              <button
                key={c}
                type="button"
                aria-label={c}
                aria-pressed={on}
                onClick={() => setColor(c)}
                className="pressable flex aspect-square max-h-11 items-center justify-center rounded-full"
                style={{
                  background: `radial-gradient(110% 110% at 30% 22%, color-mix(in srgb, ${c} 55%, white) 0%, ${c} 50%, color-mix(in srgb, ${c} 70%, black) 100%)`,
                  boxShadow: on ? `0 0 0 2px var(--color-ink-900), 0 0 0 4px ${c}` : 'inset 0 1px 1px rgba(255,255,255,.3)',
                }}
              >
                {on && <Check size={15} strokeWidth={3} className="text-white drop-shadow" />}
              </button>
            )
          })}
        </div>

        {dirty && (
          <button className="btn-primary mt-5 w-full animate-fade-in" onClick={saveProfile} disabled={saving}>
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} strokeWidth={2.8} />} {t('save')}
          </button>
        )}
      </section>

      {/* ── device & location ── */}
      <Section
        index="01"
        title={t('settingsDevice')}
        footer={
          <blockquote className={`border-l-2 pl-4 font-serif text-[1.08rem] leading-snug ${isIOS ? 'border-race-500 text-paper' : 'border-paper/20 text-paper-dim'}`}>
            {t('iosBackgroundWarning')}
          </blockquote>
        }
      >
        <SwitchRow icon={<Radio size={19} />} label={t('shareLocation')} hint={t('shareLocationHint')} checked={sharing} onChange={toggleSharing} testId="toggle-sharing" />
        <SwitchRow
          icon={<Sun size={19} />}
          label={t('wakeLock')}
          hint={wakeSupported ? t('wakeLockHint') : t('wakeLockUnsupported')}
          checked={wake && wakeSupported}
          onChange={setWake}
          disabled={!wakeSupported}
          testId="toggle-wakelock"
        />
        {edition === 'christkindl' && <ShakeRow />}
      </Section>

      {/* ── Krampus-Modus ── */}
      <KrampusSection />

      {/* ── language ── */}
      <Section index="03" title={t('language')}>
        <div className="flex items-center gap-4 px-4 py-3">
          <IconTile>
            <Languages size={19} />
          </IconTile>
          <div className="relative grid flex-1 grid-cols-2 rounded-full bg-ink-950 p-1 ring-1 ring-inset ring-paper/10">
            <span
              aria-hidden
              className="absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-paper transition-[left] duration-300"
              style={{ left: lang === LANGS[0].id ? 4 : '50%', transitionTimingFunction: 'cubic-bezier(0.34,1.56,0.64,1)' }}
            />
            {LANGS.map((l) => (
              <button
                key={l.id}
                className={`relative z-10 min-h-11 rounded-full font-condensed text-[0.82rem] tracking-[0.12em] transition-colors ${lang === l.id ? 'text-ink-950' : 'text-muted'}`}
                aria-pressed={lang === l.id}
                onClick={() => setLang(l.id)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* ── install ── */}
      <Section index="04" title={t('installApp')}>
        <div className="flex items-start gap-4 px-4 py-4">
          <IconTile>
            <Download size={19} />
          </IconTile>
          <div className="min-w-0 flex-1 space-y-2 text-[0.94rem] leading-snug">
            <p className="flex gap-2 text-paper">
              <Smartphone size={16} className="mt-0.5 shrink-0 text-muted" /> {isIOS ? t('installHintIos') : t('installHintAndroid')}
            </p>
            <p className="flex gap-2 text-muted">
              <MonitorSmartphone size={16} className="mt-0.5 shrink-0" /> {isIOS ? t('installHintAndroid') : t('installHintIos')}
            </p>
          </div>
        </div>
      </Section>

      {/* ── admin (no extra login) ── */}
      <Section index="05" title={t('adminTitle')}>
        <button
          onClick={() => {
            useApp.getState().setTab('admin')
            setOpen(false)
          }}
          className="flex min-h-[3.75rem] w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-paper/[0.04] active:bg-paper/[0.07]"
          data-testid="open-admin"
        >
          <IconTile tone="sky">
            <ShieldCheck size={19} />
          </IconTile>
          <span className="min-w-0 flex-1">
            <span className="block text-[1.02rem] font-semibold">{t('adminOpen')}</span>
            <span className="block font-serif text-[0.95rem] text-muted">{t('adminOpenHint')}</span>
          </span>
          <ChevronRight size={18} className="text-faint" />
        </button>
      </Section>

      {/* ── leave ── */}
      <Section index="06" title={t('settingsLeave')}>
        <button onClick={signOut} className="flex min-h-[3.75rem] w-full items-center gap-4 px-4 text-left text-[1.02rem] font-semibold text-race-400 transition-colors hover:bg-race-500/[0.06] active:bg-race-500/10">
          <IconTile tone="race">
            <LogOut size={19} />
          </IconTile>
          {t('signOut')}
        </button>
      </Section>

      <p className="pb-3 text-center font-condensed text-[0.7rem] tracking-[0.18em] text-faint">
        {t('version')} 2.0 · {config.demo ? 'Demo' : 'Live'}
      </p>
    </BottomSheet>
  )
}

/** shake → snow (normal) / embers (Krampus); asks iOS for motion permission on enable */
function ShakeRow() {
  const t = useT()
  const enabled = useApp((s) => s.shakeEnabled)
  const setEnabled = useApp((s) => s.setShakeEnabled)
  const toast = useApp((s) => s.toast)
  return (
    <SwitchRow
      icon={<Snowflake size={19} />}
      label={t('shakeSnow')}
      hint={t('shakeSnowHint')}
      checked={enabled}
      onChange={async (v) => {
        if (v && !(await requestShakePermission())) {
          toast(t('shakeDenied'), 'error')
          return
        }
        setEnabled(v)
      }}
      testId="shake-toggle"
    />
  )
}

/** Krampus-Modus: auto (21–05 h) / on / off */
function KrampusSection() {
  const t = useT()
  const muc = useApp((s) => s.edition) === 'muenchen'
  const mode = useApp((s) => s.krampusMode)
  const setMode = useApp((s) => s.setKrampusMode)
  const opts = [
    { id: 'auto', label: t('krampusAuto') },
    { id: 'on', label: t('krampusOn') },
    { id: 'off', label: t('krampusOff') },
  ] as const
  const idx = opts.findIndex((o) => o.id === mode)
  return (
    <Section index="02" title={t('krampusMode')}>
      <div className="px-4 py-3">
        <div className="flex items-start gap-4">
          <IconTile>
            {muc ? <Cat size={19} /> : <Flame size={19} />}
          </IconTile>
          <p className="flex-1 pt-1 font-serif text-[1.02rem] leading-snug text-paper-dim">{t('krampusModeHint')}</p>
        </div>
        <div className="relative mt-3 grid grid-cols-3 rounded-full bg-ink-950 p-1 ring-1 ring-inset ring-paper/10">
          <span
            aria-hidden
            className="absolute bottom-1 top-1 w-[calc(33.333%-2.7px)] rounded-full bg-race-500 transition-[left] duration-300"
            style={{ left: `calc(${idx * 33.333}% + ${idx === 0 ? 4 : idx === 1 ? 1.3 : -1.3}px)`, transitionTimingFunction: 'cubic-bezier(0.34,1.56,0.64,1)' }}
          />
          {opts.map((o) => (
            <button
              key={o.id}
              data-testid={`krampus-mode-${o.id}`}
              aria-pressed={mode === o.id}
              onClick={() => {
                setMode(o.id)
                navigator.vibrate?.(o.id === 'on' ? [40, 30, 80] : 10)
              }}
              className={`relative z-10 min-h-11 rounded-full px-1 font-condensed text-[0.78rem] tracking-[0.08em] transition-colors ${mode === o.id ? 'text-white' : 'text-muted'}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </Section>
  )
}
