// Renders icons/icon-{16,32,48,128}.png from one SVG. Run: node scripts/make-icons.mjs
import { writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { chromium } from "playwright"

const ROOT = resolve(import.meta.dirname, "..")
export const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="#1a73e8"/>
  <rect x="14" y="44" width="100" height="40" rx="20" fill="#fff"/>
  <rect x="30" y="60" width="30" height="8" rx="4" fill="#9aa0a6"/>
  <rect x="64" y="60" width="26" height="8" rx="4" fill="#d93025"/>
  <path d="M60 78 L94 50" stroke="#d93025" stroke-width="7" stroke-linecap="round"/>
</svg>`
writeFileSync(resolve(ROOT, "icons/icon.svg"), SVG)
const browser = await chromium.launch()
for (const size of [16, 32, 48, 128]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${SVG}`)
  await page.screenshot({ path: resolve(ROOT, `icons/icon-${size}.png`), omitBackground: true })
  await page.close()
}
await browser.close()
console.log("icons written")
