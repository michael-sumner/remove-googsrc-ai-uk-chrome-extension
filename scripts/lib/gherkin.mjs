// A small Gherkin reader and linter for qa/features/*.feature. Node built-ins only.
// Supported: Feature, Background is not used, Scenario, tags, comments, And/But, descriptions.

const STEP = /^(Given|When|Then|And|But)\s+(.+)$/

/**
 * @typedef {{ keyword: string, text: string, line: number }} Step
 * @typedef {{ name: string, tags: string[], steps: Step[], line: number, comments: string[] }} Scenario
 * @typedef {{ name: string, tags: string[], description: string, scenarios: Scenario[], unknown: { line: number, text: string }[], file?: string }} Feature
 */

/** @returns {Feature} */
export function parseFeature(text, file) {
  /** @type {Feature} */
  const feature = { name: "", tags: [], description: "", scenarios: [], unknown: [], file }
  let pendingTags = []
  let pendingComments = []
  /** @type {Scenario | null} */
  let current = null
  let inFeatureHeader = false

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim()
    const n = i + 1
    if (!line) return
    if (line.startsWith("#")) {
      pendingComments.push(line.replace(/^#\s?/, ""))
      return
    }
    if (line.startsWith("@")) {
      pendingTags.push(...line.split(/\s+/).filter((t) => t.startsWith("@")))
      return
    }
    const feat = /^Feature:\s*(.*)$/.exec(line)
    if (feat) {
      feature.name = feat[1].trim()
      feature.tags = pendingTags
      pendingTags = []
      pendingComments = []
      inFeatureHeader = true
      return
    }
    const scen = /^Scenario:\s*(.*)$/.exec(line)
    if (scen) {
      current = { name: scen[1].trim(), tags: pendingTags, steps: [], line: n, comments: pendingComments }
      feature.scenarios.push(current)
      pendingTags = []
      pendingComments = []
      inFeatureHeader = false
      return
    }
    const step = STEP.exec(line)
    if (step && current) {
      current.steps.push({ keyword: step[1], text: step[2].trim(), line: n })
      return
    }
    if (inFeatureHeader) feature.description += (feature.description ? "\n" : "") + line
    else feature.unknown.push({ line: n, text: line })
  })
  return feature
}

/** Compares a feature step with a test step label: ignores quoted routes, case and punctuation. */
export const normalise = (text) =>
  text
    .replace(/"\/[^"\s]*"/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

/** Quoted strings that start with "/" are routes. */
export const routesIn = (text) => [...text.matchAll(/"(\/[^"\s]*)"/g)].map((m) => m[1])

/** Tags like `@rubric:R1,R4` give `["R1", "R4"]`. */
export const rubricIds = (scenario) =>
  scenario.tags.filter((t) => t.startsWith("@rubric:")).flatMap((t) => t.slice(8).split(",").filter(Boolean))

/**
 * Checks one feature. `ctx` holds what the file may refer to:
 * routes (Set of valid routes), rubric (Set of ids), files (Set of repo paths that exist),
 * behaviours (Map of scenario name to { labels: Set of normalised step labels } for tests that assert).
 * @returns {string[]} problems
 */
export function lintFeature(feature, ctx) {
  const problems = []
  const where = (s) => `${feature.file ?? "feature"}:${s.line} "${s.name}"`
  if (!feature.name) problems.push(`${feature.file}: missing Feature: line`)
  if (!feature.description) problems.push(`${feature.file}: the Feature needs a short description (who benefits and why)`)
  if (!feature.scenarios.length) problems.push(`${feature.file}: no scenarios`)

  for (const u of feature.unknown) problems.push(`${feature.file}:${u.line}: not a Feature, Scenario, tag, comment or Given/When/Then/And/But step: "${u.text}"`)

  const names = new Set()
  for (const s of feature.scenarios) {
    if (names.has(s.name)) problems.push(`${where(s)}: duplicate scenario name`)
    names.add(s.name)

    const kinds = s.steps.map((st) => st.keyword)
    if (!kinds.includes("Given")) problems.push(`${where(s)}: needs a Given step`)
    if (!kinds.includes("Then")) problems.push(`${where(s)}: needs a Then step`)
    if (kinds[0] && kinds[0] !== "Given") problems.push(`${where(s)}: the first step must be Given`)
    const order = { Given: 0, When: 1, Then: 2 }
    let rank = 0
    let lastReal = "Given"
    for (const st of s.steps) {
      const real = st.keyword === "And" || st.keyword === "But" ? lastReal : st.keyword
      lastReal = real
      if (order[real] < rank) problems.push(`${where(s)} line ${st.line}: ${real} steps must come before later phases`)
      rank = Math.max(rank, order[real])
    }

    const type = s.tags.filter((t) => t === "@auto" || t === "@agent")
    if (type.length !== 1) problems.push(`${where(s)}: tag it with exactly one of @auto or @agent`)

    for (const step of s.steps) {
      for (const route of routesIn(step.text)) {
        if (!ctx.routes.has(route) && !s.tags.includes("@404")) problems.push(`${where(s)}: route ${route} does not exist`)
      }
      for (const m of step.text.matchAll(/`((?:qa|scripts|tests)\/[^`\s]+)[^`]*`/g)) {
        if (!ctx.files.has(m[1])) problems.push(`${where(s)}: file ${m[1]} does not exist`)
      }
    }

    if (s.tags.includes("@agent")) {
      const ids = rubricIds(s)
      if (!ids.length) problems.push(`${where(s)}: an @agent scenario needs @rubric:<ids>`)
      for (const id of ids) if (!ctx.rubric.has(id)) problems.push(`${where(s)}: unknown rubric id ${id}`)
      if (!s.steps.some((st) => /\bjudges?\b/i.test(st.text))) problems.push(`${where(s)}: an @agent scenario needs a step where the agent judges`)
    }
    if (s.tags.includes("@auto")) {
      const body = ctx.behaviours.get(s.name)
      if (body === undefined) {
        problems.push(`${where(s)}: @auto scenario has no matching scenario() in tests/behaviours`)
      } else {
        // Every step must be a step label in the test, so a test cannot drift from its feature.
        const labels = body.labels
        for (const st of s.steps) {
          if (!labels.has(normalise(st.text))) problems.push(`${where(s)} line ${st.line}: step "${st.text}" is not a step label in the test`)
        }
      }
    }
  }
  return problems
}
