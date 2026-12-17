#!/usr/bin/env node
// Drives the Aside browser (a Chromium browser with your real profile) against the local fixture site
// and reports whether the googsrc=ai-uk address-bar cleanup works there.
// Needs: the extension loaded in Aside (see README "Test it yourself") and `aside` on the PATH.
//   node qa/aside/run.mjs            fixture checks, exit 0 only when every case ends clean
//   node qa/aside/run.mjs --live     also open real google.com results for an agent to judge (R1, R2)
import { execFile } from "node:child_process"
import { pathToFileURL } from "node:url"
import { promisify } from "node:util"
import { startFixture } from "../../tests/fixtures/server.mjs"

const run = promisify(execFile)

export const CASES = [
  { name: "link, new tab", selector: "#blank" },
  { name: "link, new tab, no opener", selector: "#blank-noopener" },
  { name: "link, same tab", selector: "#same-tab", sameTab: true },
  { name: "window.open", selector: "#popup" },
  { name: "window.open popup", selector: "#popup-window" },
  { name: "other value kept", selector: "#other-value", keeps: "googsrc=other" },
]

/** The REPL has no imports or Node globals, so the script is a string with the config inlined. */
export function buildReplScript({ origin, cases = CASES, live = false }) {
  return `
const CFG = ${JSON.stringify({ origin, cases, live })};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
await openTab(CFG.origin + "/google", { waitUntil: "domcontentloaded" });
const source = page;
const sourceId = (await listBrowserTabs()).find((t) => t.url === CFG.origin + "/google")?.targetId;
for (const c of CFG.cases) {
  if (source.url() !== CFG.origin + "/google") {
    await source.goto(CFG.origin + "/google", { waitUntil: "domcontentloaded" });
  }
  const before = new Set((await listBrowserTabs()).map((t) => t.targetId));
  const locator = source.locator(c.selector);
  await locator.click();
  let url = null;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const now = await listBrowserTabs();
    const hit = c.sameTab ? now.find((t) => t.targetId === sourceId) : now.find((t) => !before.has(t.targetId) && t.url.includes("/landing"));
    if (hit && hit.url.includes("/landing")) {
      url = hit.url;
      if (c.keeps || !hit.url.includes("googsrc=ai-uk")) break;
    }
    await wait(250);
  }
  const clean = url !== null && !url.includes("googsrc=ai-uk");
  results.push({ name: c.name, url, clean, ok: url !== null && (c.keeps ? url.includes(c.keeps) : clean) });
  for (const t of await listBrowserTabs()) {
    if (!before.has(t.targetId) && t.targetId !== sourceId) { try { await closeTab(getTabByTargetId(t.targetId)); } catch (e) {} }
  }
}
console.log("RESULT:" + JSON.stringify(results));
`
}

/** Finds the RESULT line in the JSON that \`aside repl --json\` prints. */
export function parseReplOutput(stdout) {
  const parsed = JSON.parse(stdout)
  const text = (parsed.run?.content ?? []).map((c) => c.text ?? "").join("\n")
  if (parsed.run?.error) throw new Error(`aside repl error: ${JSON.stringify(parsed.run.error)}`)
  const line = text.split("\n").find((l) => l.startsWith("RESULT:"))
  if (!line) throw new Error(`no RESULT line in aside output:\n${text}`)
  return JSON.parse(line.slice(7))
}

export function formatReport(results) {
  const rows = results.map((r) => `${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(28)} ${r.url ?? "(no tab found)"}`)
  const failed = results.filter((r) => !r.ok)
  const hint = failed.length ? "\nIf every row FAILs with googsrc still in the URL, the extension is not loaded in Aside (README, step 1)." : ""
  return `${rows.join("\n")}\n\n${results.length - failed.length}/${results.length} passed${hint}`
}

export async function main(argv = process.argv.slice(2)) {
  const live = argv.includes("--live")
  const fixture = await startFixture()
  try {
    const script = buildReplScript({ origin: fixture.origin, live })
    const { stdout } = await run("aside", ["repl", "--agent", "claude-code", "--title", "Check googsrc=ai-uk removal", "--json", script], { cwd: process.env.HOME, timeout: 120000, maxBuffer: 10 * 1024 * 1024 })
    const results = parseReplOutput(stdout)
    console.log(formatReport(results))
    if (live) {
      console.log("\nLive check for an agent (rubric R1, R2): open https://www.google.com, search, open a result in a new tab, then read the new tab address bar with `aside repl`. Report with qa/REPORT-TEMPLATE.md.")
    }
    return results.every((r) => r.ok) ? 0 : 1
  } finally {
    await fixture.close()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = await main().catch((e) => (console.error(e.stderr || e.stdout || e.message), 2))
}
