import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { ROUTES } from "../../tests/fixtures/server.mjs"
import { buildReplScript, CASES, formatReport, parseReplOutput } from "../../qa/aside/run.mjs"
import { lintFeature, normalise, parseFeature, rubricIds } from "../lib/gherkin.mjs"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..")
const featureDir = join(ROOT, "qa/features")
const features = readdirSync(featureDir)
  .filter((f) => f.endsWith(".feature"))
  .sort()
  .map((f) => parseFeature(readFileSync(join(featureDir, f), "utf8"), `qa/features/${f}`))

const rubric = new Set([...readFileSync(join(ROOT, "qa/RUBRIC.md"), "utf8").matchAll(/^\| (R\d+) \|/gm)].map((m) => m[1]))

// A scenario counts as tested only when its body asserts something.
const behaviourDir = join(ROOT, "tests/behaviours")
const behaviours = new Map()
for (const f of readdirSync(behaviourDir).filter((x) => x.endsWith(".test.mjs"))) {
  for (const part of readFileSync(join(behaviourDir, f), "utf8").split(/(?=scenario\(\s*")/)) {
    const name = /^scenario\(\s*"([^"]+)"/.exec(part)?.[1]
    if (!name || !/\bassert\w*[.(]/.test(part)) continue
    const labels = new Set(
      [...part.matchAll(/\b(?:Given|When|Then|And)\(\s*"((?:[^"\\]|\\.)*)"/g)].map((m) => normalise(m[1].replace(/\\(["'])/g, "$1"))),
    )
    behaviours.set(name, { labels })
  }
}

const files = new Set()
const addFiles = (dir) => {
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "reports") continue
    const rel = `${dir}/${e.name}`
    if (e.isDirectory()) addFiles(rel)
    else files.add(rel)
  }
}
for (const d of ["qa", "scripts", "tests"]) addFiles(d)

test("there are feature files, a rubric and asserting behaviour tests", () => {
  assert.ok(features.length >= 2)
  assert.ok(rubric.size >= 4)
  assert.ok(behaviours.size >= 10, `only ${behaviours.size} asserting scenarios found`)
})

for (const feature of features) {
  test(`${feature.file} passes the lint`, () => {
    assert.deepEqual(lintFeature(feature, { routes: ROUTES, rubric, files, behaviours }), [])
  })
}

test("every rubric id is used by at least one agent scenario", () => {
  const used = new Set(features.flatMap((f) => f.scenarios.flatMap(rubricIds)))
  for (const id of rubric) assert.ok(used.has(id), `${id} is never used`)
})

test("every behaviour test has a scenario in a feature file (no orphan tests)", () => {
  const written = new Set(features.flatMap((f) => f.scenarios.filter((s) => s.tags.includes("@auto")).map((s) => s.name)))
  for (const name of behaviours.keys()) assert.ok(written.has(name), `test "${name}" has no @auto scenario in qa/features`)
})

test("the manifest asks for no permissions", () => {
  const m = JSON.parse(readFileSync(join(ROOT, "manifest.json"), "utf8"))
  assert.equal(m.manifest_version, 3)
  assert.equal(m.permissions, undefined)
  assert.equal(m.host_permissions, undefined)
  assert.deepEqual(m.content_scripts[0].matches, ["http://*/*", "https://*/*"])
  assert.equal(m.content_scripts[0].all_frames, false)
})

test("the manifest is store-ready: icons exist, versions agree, changelog and privacy policy present", () => {
  const m = JSON.parse(readFileSync(join(ROOT, "manifest.json"), "utf8"))
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"))
  assert.equal(m.version, pkg.version)
  for (const size of ["16", "32", "48", "128"]) assert.ok(existsSync(join(ROOT, m.icons[size])), `missing icon ${size}`)
  assert.ok(m.description.length <= 132)
  assert.match(readFileSync(join(ROOT, "CHANGELOG.md"), "utf8"), new RegExp(`## ${m.version.replaceAll(".", "\\.")}`))
  for (const f of ["LICENSE", "PRIVACY.md"]) assert.ok(existsSync(join(ROOT, f)), `missing ${f}`)
})

// ---- the Aside runner ----

test("the Aside REPL script is valid async JavaScript", () => {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
  assert.doesNotThrow(() => new AsyncFunction(buildReplScript({ origin: "http://127.0.0.1:1" })))
})

test("parseReplOutput reads the RESULT line", () => {
  const out = JSON.stringify({ run: { content: [{ type: "text", text: 'noise\nRESULT:[{"name":"a","url":"u","clean":true,"ok":true}]' }], error: null } })
  assert.deepEqual(parseReplOutput(out), [{ name: "a", url: "u", clean: true, ok: true }])
})

test("parseReplOutput throws on a REPL error or a missing result", () => {
  assert.throws(() => parseReplOutput(JSON.stringify({ run: { content: [], error: "boom" } })), /boom/)
  assert.throws(() => parseReplOutput(JSON.stringify({ run: { content: [{ type: "text", text: "x" }], error: null } })), /no RESULT/)
})

test("formatReport counts and hints when everything fails", () => {
  const text = formatReport(CASES.map((c) => ({ name: c.name, url: "http://x/landing?googsrc=ai-uk", clean: false, ok: false })))
  assert.match(text, /0\/6 passed/)
  assert.match(text, /not loaded in Aside/)
})
