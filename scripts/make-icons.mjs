// Renders the app icon SVG into PNGs with the pre-installed Playwright Chromium.
// Usage: npm run icons
import { createRequire } from 'node:module'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Monogram: Bavarian lozenge (Weißblau) with a race-red finish dot, on ink. pad = maskable safe-zone */
function iconSvg({ pad = 0, rounded = true } = {}) {
  const s = 512
  const k = (s - pad * 2) / 512
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" width="${s}" height="${s}">
  <rect width="${s}" height="${s}" rx="${rounded ? 116 : 0}" fill="#0a0d13"/>
  <g transform="translate(${pad} ${pad}) scale(${k})">
    <rect x="76" y="76" width="360" height="360" rx="92" fill="#f3eee4"/>
    <path d="M256 118 394 256 256 394 118 256Z" fill="#0a0d13"/>
    <path d="M256 118 394 256 256 256Z" fill="#3e9bf7"/>
    <path d="M118 256 256 394 256 256Z" fill="#3e9bf7"/>
    <circle cx="372" cy="372" r="46" fill="#ff3d2e" stroke="#f3eee4" stroke-width="16"/>
  </g>
</svg>`
}

mkdirSync(join(root, 'public/icons'), { recursive: true })
writeFileSync(join(root, 'public/favicon.svg'), iconSvg())

const targets = [
  { file: 'icon-192.png', size: 192, svg: iconSvg() },
  { file: 'icon-512.png', size: 512, svg: iconSvg() },
  { file: 'icon-maskable-512.png', size: 512, svg: iconSvg({ pad: 72, rounded: false }) },
  { file: 'apple-touch-icon.png', size: 180, svg: iconSvg({ pad: 24, rounded: false }) },
]

const browser = await chromium.launch()
const page = await browser.newPage()
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size })
  const html = `<html><body style="margin:0;background:transparent">${t.svg.replace('width="512" height="512"', `width="${t.size}" height="${t.size}"`)}</body></html>`
  await page.setContent(html)
  await page.locator('svg').screenshot({ path: join(root, 'public/icons', t.file), omitBackground: true })
  console.log('wrote', t.file)
}
await browser.close()
