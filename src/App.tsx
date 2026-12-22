import { useEffect } from 'react'
import { useApp } from './store/appStore'
import { ConnectionBanner, Header } from './components/Header'
import { SideRail } from './components/SideRail'
import { Mark } from './components/brand/Wordmark'
import { useWide } from './hooks/useMediaQuery'
import { TabBar } from './components/TabBar'
import { Toasts } from './components/Toasts'
import { Snowfall } from './components/Snowfall'
import { StaleBanner } from './components/StaleBanner'
import { JoinScreen } from './screens/JoinScreen'
import { MapScreen } from './screens/MapScreen'
import { ChecklistScreen } from './screens/ChecklistScreen'
import { GroupScreen } from './screens/GroupScreen'
import { PhotosScreen } from './screens/PhotosScreen'
import { GamesScreen } from './screens/GamesScreen'
import { AdminScreen } from './screens/AdminScreen'
import { InfoScreen } from './screens/InfoScreen'
import { SettingsSheet } from './screens/SettingsSheet'
import { useOnline } from './hooks/useOnline'
import { useGeoTracking } from './hooks/useGeoTracking'
import { useWakeLock } from './hooks/useWakeLock'
import { useRegroupAlerts } from './hooks/useRegroupAlerts'
import { useRideReminders } from './hooks/useRideReminders'
import { useKrampus } from './hooks/useKrampus'
import { useEdition } from './hooks/useEdition'
import { LoewenIntro } from './components/loewen/LoewenIntro'
import { UltrasLayer } from './components/ultras/UltrasLayer'
import { BierzeltLayer } from './components/bierzelt/BierzeltLayer'
import { useBossWatcher } from './hooks/useBoss'
import { OzapftIntro } from './components/bierzelt/OzapftIntro'
import { useShake } from './hooks/useShake'
import { Embers } from './components/krampus/Embers'
import { KrampusIntro } from './components/krampus/KrampusIntro'
import { DareSheet } from './components/krampus/DareSheet'
import { DareAlert } from './components/krampus/DareAlert'
import { startUploadQueue } from './lib/uploadQueue'
import { useT } from './i18n'
import { CrtOverlay } from './components/fieber/CrtOverlay'
import { LiquidBackground } from './components/fieber/LiquidBackground'
import { PixelBurst } from './components/fieber/PixelBurst'

export default function App() {
  const booting = useApp((s) => s.booting)
  const me = useApp((s) => s.me)
  const boot = useApp((s) => s.boot)
  const t = useT()
  const edition = useEdition()
  useOnline()
  useKrampus()
  useBossWatcher()

  useEffect(() => {
    boot()
  }, [boot])

  if (booting)
    return (
      <div className="flex h-full animate-fade-in flex-col items-center justify-center gap-8 px-8">
        <Mark size={72} />
        <div className="text-center">
          <div className="font-display text-[2.2rem]">{edition === 'costablanca' ? <>Costa Blanca<br />Classic</> : <>{edition === 'muenchen' ? 'München' : 'Christkindl'}<br />Marathon</>}</div>
          <div className="mt-3 font-serif text-lg text-muted">{edition === 'costablanca' ? t('cbcEyebrow') : edition === 'muenchen' ? 'Sommer · 2026' : 'München · 2026'}</div>
        </div>
        <div className="h-[3px] w-40 overflow-hidden rounded-full bg-paper/10" aria-label={t('loading')}>
          <div className="h-full w-full animate-shimmer bg-[linear-gradient(90deg,transparent,var(--color-race-500),transparent)] bg-[length:200%_100%]" />
        </div>
      </div>
    )

  return (
    <>
      {edition === 'christkindl' && <ShakeListener />}
      {edition === 'muenchen' && (
        <>
          <LiquidBackground />
          <CrtOverlay />
          <PixelBurst />
        </>
      )}
      {edition !== 'costablanca' && (
        <>
          <Snowfall />
          <Embers />
          {/* forged chains along the screen edges in Krampus-Modus */}
          <div className="krampus-chrome-chains chain-strip pointer-events-none fixed inset-x-0 top-0 z-[1001] h-[14px] opacity-80" aria-hidden />
          <div className="krampus-chrome-chains chain-strip pointer-events-none fixed inset-x-0 bottom-0 z-[1001] h-[14px] opacity-80" aria-hidden />
        </>
      )}
      {me ? <MemberApp /> : <JoinScreen />}
      {edition !== 'costablanca' && (
        <>
          <KrampusIntro />
          <LoewenIntro />
          <UltrasLayer />
          <BierzeltLayer />
          <OzapftIntro />
          {/* sixty-blue scarf stripes along the edges in Löwen-Modus */}
          <div className="loewen-stripes loewen-scarf pointer-events-none fixed inset-x-0 top-0 z-[1001] h-[8px]" aria-hidden />
          <div className="loewen-stripes loewen-scarf pointer-events-none fixed inset-x-0 bottom-0 z-[1001] h-[8px]" aria-hidden />
        </>
      )}
      <Toasts />
    </>
  )
}

/** shake detection only exists in the Christkindl edition */
function ShakeListener() {
  useShake()
  return null
}

/** everything that only runs once the user has joined */
function MemberApp() {
  const tab = useApp((s) => s.tab)
  const wide = useWide()
  const loadAll = useApp((s) => s.loadAll)
  const startRealtime = useApp((s) => s.startRealtime)
  const toast = useApp((s) => s.toast)

  useEffect(() => {
    loadAll().catch((e) => toast(String(e?.message ?? e), 'error'))
    const stop = startRealtime()
    const stopQueue = startUploadQueue()
    return () => {
      stop()
      stopQueue()
    }
  }, [loadAll, startRealtime, toast])

  useGeoTracking()
  useWakeLock()
  useRegroupAlerts()
  useRideReminders()

  return (
    <div className="relative flex h-full overflow-hidden">
      {wide && <SideRail />}
      <div className="relative h-full min-w-0 flex-1">
        {/* content fills the area; on phones header + dock float above it (see --chrome-top/--chrome-bottom) */}
        <main className="absolute inset-0 z-[2]">
          {/* map stays mounted so it doesn't re-init on every tab switch */}
          <div className={tab === 'map' ? 'absolute inset-0' : 'hidden'}>
            <MapScreen />
          </div>
          {tab === 'checklist' && <Scroll key="checklist"><ChecklistScreen /></Scroll>}
          {tab === 'group' && <Scroll key="group"><GroupScreen /></Scroll>}
          {tab === 'photos' && <Scroll key="photos"><PhotosScreen /></Scroll>}
        {tab === 'games' && <Scroll key="games"><GamesScreen /></Scroll>}
        {tab === 'admin' && <Scroll key="admin"><AdminScreen /></Scroll>}
        {tab === 'info' && <Scroll key="info"><InfoScreen /></Scroll>}
        </main>
        {!wide && tab !== 'map' && (
          <>
            {/* scrims so scrolled content dissolves under the floating chrome */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[999] bg-gradient-to-b from-ink-900 via-ink-900/85 to-transparent" style={{ height: 'calc(var(--chrome-top) + 18px)' }} />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[999] bg-gradient-to-t from-ink-950 via-ink-950/80 to-transparent" style={{ height: 'calc(var(--chrome-bottom) + 10px)' }} />
          </>
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] [&>*]:pointer-events-auto">
          {wide ? (
            <div className="px-6 pt-4 md:px-8"><ConnectionBanner /></div>
          ) : (
            <Header />
          )}
          <StaleBanner />
        </div>
        {!wide && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1000] [&>*]:pointer-events-auto">
            <TabBar />
          </div>
        )}
      </div>
      <SettingsSheet />
      <DareSheet />
      <DareAlert />
    </div>
  )
}

function Scroll({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 animate-fade-in overflow-y-auto overscroll-contain" style={{ paddingTop: 'var(--chrome-top)', paddingBottom: 'var(--chrome-bottom)' }}>
      {/* screens own their max width: single column on phones, multi-column grids on tablet/desktop */}
      <div className="mx-auto w-full max-w-[1240px] md:px-4 xl:px-8">{children}</div>
    </div>
  )
}
