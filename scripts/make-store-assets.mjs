// Renders Chrome Web Store images into store/: two 1280x800 screenshots, a 440x280 small tile, a 1400x560 marquee.
// The scenes are illustrations (example.com URLs), not recordings. Run: node scripts/make-store-assets.mjs
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { chromium } from "playwright"

const ROOT = resolve(import.meta.dirname, "..")
const icon = `data:image/png;base64,${readFileSync(resolve(ROOT, "icons/icon-128.png")).toString("base64")}`
const css = `*{box-sizing:border-box;margin:0}body{font:26px/1.4 -apple-system,Segoe UI,sans-serif;background:#0f1115;color:#e8eaf0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:36px}
.win{width:1040px;background:#fff;border-radius:16px;box-shadow:0 24px 70px #0009;overflow:hidden;color:#202124}
.bar{height:68px;background:#e8eaed;display:flex;align-items:center;padding:0 20px;gap:16px}.dots i{display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:8px;background:#bbb}
.url{flex:1;height:42px;background:#fff;border-radius:21px;padding:0 22px;display:flex;align-items:center;font:21px ui-monospace,Menlo,monospace}
.bad{background:#fde0e0;color:#b3261e;border-radius:4px}.ok{color:#137333}.page{padding:40px 56px;height:300px}.page h2{font-size:34px;margin-bottom:12px}.page p{color:#5f6368}
h1{font-size:44px;text-align:center;max-width:1000px}h1 b{color:#7ee787}.sub{font-size:26px;color:#aab}`
const shot = (title, url, sub) => `<style>${css}</style><h1>${title}</h1><div class="win"><div class="bar"><span class="dots"><i></i><i></i><i></i></span><div class="url">${url}</div></div><div class="page"><h2>An interesting article</h2><p>${sub}</p></div></div>`
const scenes = [
  ["store/screenshot-1.png", 1280, 800, shot("Links from Google add <b>?googsrc=ai-uk</b>", 'https://example.com/article<span class="bad">?googsrc=ai-uk</span>', "Messy to copy and share.")],
  ["store/screenshot-2.png", 1280, 800, shot("The extension <b>removes it</b> after load", 'https://example.com/article <span class="ok">&nbsp;clean</span>', "The page still loaded normally, with the parameter. No reload, no redirect, Back works.")],
  ["store/tile-small-440x280.png", 440, 280, `<style>*{margin:0;box-sizing:border-box}body{width:440px;height:280px;background:#1a73e8;color:#fff;font:700 28px/1.2 -apple-system,Segoe UI,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center}img{width:84px;height:84px}small{font:500 16px monospace;background:#fff;color:#d93025;padding:4px 10px;border-radius:12px}</style><img src="${icon}"><div>Remove googsrc</div><small>?googsrc=ai-uk</small>`],
  ["store/marquee-1400x560.png", 1400, 560, `<style>*{margin:0;box-sizing:border-box}body{width:1400px;height:560px;background:#1a73e8;color:#fff;font:700 64px/1.15 -apple-system,Segoe UI,sans-serif;display:flex;align-items:center;justify-content:center;gap:56px}img{width:200px;height:200px}small{display:block;font:500 28px monospace;margin-top:18px;opacity:.9}</style><img src="${icon}"><div>Clean URLs from Google<small>removes ?googsrc=ai-uk from the address bar</small></div>`],
]
const browser = await chromium.launch()
for (const [file, width, height, html] of scenes) {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(html.startsWith("<style>*{margin:0;box-sizing") ? html : `<style>body{width:${width}px;height:${height}px}</style>${html}`)
  await page.screenshot({ path: resolve(ROOT, file), type: "png" })
  await page.close()
}
await browser.close()
console.log("store images written")
