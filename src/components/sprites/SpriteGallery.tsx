/** Dev-only preview of all pixel sprites in every mood at several sizes (not mounted in the app). */
import { LionSprite, type LionMood } from './LionSprite'
import { MassiSprite, type MassiMood } from './MassiSprite'

const LION_MOODS: LionMood[] = ['idle', 'roar', 'celebrate']
const MASSI_MOODS: MassiMood[] = ['idle', 'cheer', 'empty']
const SIZES = [64, 128, 256]

const cell = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 } as const

export default function SpriteGallery() {
  return (
    <div style={{ background: '#16213d', color: '#cfe0ff', padding: 16, fontFamily: 'monospace', minHeight: '100vh' }}>
      {[
        { name: 'LionSprite', moods: LION_MOODS, render: (m: string, s: number) => <LionSprite mood={m as LionMood} size={s} /> },
        { name: 'MassiSprite', moods: MASSI_MOODS, render: (m: string, s: number) => <MassiSprite mood={m as MassiMood} size={s} /> },
      ].map((row) => (
        <section key={row.name} style={{ marginBottom: 24 }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 14 }}>{row.name}</h2>
          <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            {row.moods.map((m) => (
              <div key={m} style={{ display: 'flex', gap: 14, alignItems: 'flex-end' }}>
                {SIZES.map((s) => (
                  <div key={s} style={cell}>
                    {row.render(m, s)}
                    <span style={{ fontSize: 10, opacity: 0.7 }}>
                      {m} {s}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
