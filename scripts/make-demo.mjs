// Builds docs/demo.gif (10 s). The URLs in it are measured from the real extension in Chromium,
// then animated in a mock browser window and recorded. Needs ffmpeg. Run: node scripts/make-demo.mjs
import { execFileSync } from "node:child_process"
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { chromium } from "playwright"
import { startFixture } from "../tests/fixtures/server.mjs"
import { launch, settled } from "../tests/lib/extension.mjs"

const ROOT = resolve(import.meta.dirname, "..")
const work = mkdtempSync(join(tmpdir(), "googsrc-demo-"))

// 1. Measure the real behaviour.
const fixture = await startFixture()
const ext = await launch({ withExtension: true })
const source = await ext.context.newPage()
await source.goto(`${fixture.origin}/google`)
await settled(source)
const [tab] = await Promise.all([ext.context.waitForEvent("page"), source.locator("#with-others").click()])
await settled(tab)
await tab.waitForFunction(() => !location.href.includes("googsrc"), null, { timeout: 5000 })
const loadedWith = await tab.locator("html").getAttribute("data-initial-href")
const shownNow = tab.url()
const serverSaw = fixture.requests().find((r) => r.path === "/landing")?.search
await ext.close()
await fixture.close()
if (!loadedWith.includes("googsrc=ai-uk") || shownNow.includes("googsrc")) throw new Error(`unexpected measurement: ${loadedWith} -> ${shownNow}`)
if (loadedWith.replace(/googsrc=ai-uk&?/, "") !== shownNow) throw new Error(`animation would not end on the real URL: ${shownNow}`)

// 2. Animate those values.
const host = (u) => new URL(u).host
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const [pre, rest] = loadedWith.split("googsrc=ai-uk")
// A following "&" is removed together with the pair, so the animation ends on the real cleaned URL.
const removed = rest.startsWith("&") ? "googsrc=ai-uk&" : "googsrc=ai-uk"
const post = rest.startsWith("&") ? rest.slice(1) : rest
const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;width:1280px;height:720px;background:#0f1115;font:22px/1.4 -apple-system,Segoe UI,sans-serif;color:#e8eaf0;overflow:hidden}
.win{position:absolute;left:80px;top:60px;width:1120px;height:600px;background:#fff;border-radius:14px;box-shadow:0 20px 60px #0008;overflow:hidden;color:#202124}
.bar{height:64px;background:#e8eaed;display:flex;align-items:center;padding:0 18px;gap:14px}
.dots i{display:inline-block;width:14px;height:14px;border-radius:50%;margin-right:8px;background:#bbb}
.url{flex:1;height:40px;background:#fff;border-radius:20px;padding:0 20px;display:flex;align-items:center;font:20px ui-monospace,Menlo,monospace;white-space:nowrap;overflow:hidden}
.bad{background:#fde0e0;color:#b3261e;border-radius:4px;padding:0 2px;display:inline-block;overflow:hidden;max-width:340px;vertical-align:bottom}
.page{padding:40px 60px}.page h1{margin:0 0 20px;font-size:34px}
.link{color:#1a0dab;text-decoration:underline;font-size:26px}
.cursor{position:absolute;width:26px;height:26px;border-radius:50%;background:#1a73e8;opacity:.0;box-shadow:0 0 0 8px #1a73e855}
.cap{position:absolute;left:0;right:0;bottom:12px;text-align:center;font-size:26px;opacity:0}
.cap b{color:#7ee787}.view{position:absolute;inset:64px 0 0 0}
#s2{opacity:0}.tabbadge{position:absolute;right:24px;top:24px;font-size:22px;background:#e6f4ea;color:#137333;padding:6px 16px;border-radius:999px;opacity:0}
.srv{margin-top:28px;font:20px ui-monospace,Menlo,monospace;background:#f1f3f4;padding:14px 18px;border-radius:8px;display:inline-block}
</style>
<div class="win"><div class="bar"><span class="dots"><i></i><i></i><i></i></span><div class="url" id="url">${esc(host(fixture.origin))}/google</div></div>
<div class="view" id="s1"><div class="page"><h1>Search results</h1><p class="link" id="lnk">An interesting result</p><p style="color:#5f6368">Opens in a new tab</p></div></div>
<div class="view" id="s2"><div class="page"><h1>Landing</h1><p>The destination page loaded with the parameter. The server saw:</p><div class="srv">GET /landing${esc(serverSaw)}</div></div></div>
<div class="tabbadge" id="badge">clean URL</div></div>
<div class="cursor" id="cur"></div>
<div class="cap" id="c1"></div>
<script>
const $=(i)=>document.getElementById(i), D=10000, urlEl=$("url");
const removed=${JSON.stringify(esc(removed))}, pre=${JSON.stringify(esc(pre))}, post=${JSON.stringify(esc(post))}, host=${JSON.stringify(host(loadedWith))};
const cap=(t,a,b)=>{setTimeout(()=>{$("c1").innerHTML=t;$("c1").style.opacity=1},a);setTimeout(()=>$("c1").style.opacity=0,b)};
cap("A link on Google opens with <b>?googsrc=ai-uk</b>",300,3600);
cap("The extension removes it <b>after load</b>. No reload.",4600,7600);
cap("Page content is unchanged. Copy a clean URL.",7800,9900);
$("cur").animate([{left:"300px",top:"500px",opacity:1},{left:"220px",top:"236px",opacity:1}],{duration:1200,delay:400,fill:"forwards",easing:"ease-in-out"});
setTimeout(()=>{$("cur").style.transform="scale(.7)"},1700);
setTimeout(()=>{$("cur").getAnimations().forEach((x)=>x.cancel());$("cur").style.opacity=0;$("s1").style.opacity=0;$("s2").style.opacity=1;urlEl.innerHTML=pre+'<span class="bad">'+removed+'</span>'+post},2000);
setTimeout(()=>{const e=urlEl.querySelector(".bad");e.animate([{maxWidth:"340px",opacity:1},{maxWidth:"0px",opacity:0,padding:"0px"}],{duration:900,fill:"forwards",easing:"ease-in"})},4700);
setTimeout(()=>{$("badge").style.opacity=1},5700);
</script>`
const htmlPath = join(work, "demo.html")
writeFileSync(htmlPath, html)

// 3. Record and convert.
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: work, size: { width: 1280, height: 720 } } })
const page = await ctx.newPage()
const t0 = Date.now()
await page.goto(`file://${htmlPath}`)
await page.waitForTimeout(10300)
await ctx.close()
await browser.close()
const video = join(work, readdirSync(work).find((f) => f.endsWith(".webm")))
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "0.35", "-t", "10", "-i", video, "-vf", "fps=12,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", join(ROOT, "docs/demo.gif")])
rmSync(work, { recursive: true, force: true })
console.log(`docs/demo.gif written (${loadedWith} -> ${shownNow}, ${Date.now() - t0} ms)`)
