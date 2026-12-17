// Given/When/Then wrapper over node:test. Each step label must match a step in qa/features/*.feature
// (scripts/__tests__/qa.test.mjs enforces that), so tests cannot drift from the written behaviour.
import { test } from "node:test"

export function scenario(name, body) {
  return test(name, async () => {
    const step = (kind) => async (label, fn) => {
      try {
        return await fn?.()
      } catch (err) {
        err.message = `${kind} ${label}\n${err.message}`
        throw err
      }
    }
    await body({ Given: step("Given"), When: step("When"), Then: step("Then"), And: step("And") })
  })
}
