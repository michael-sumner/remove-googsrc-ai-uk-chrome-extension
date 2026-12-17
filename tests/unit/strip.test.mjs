import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import vm from "node:vm"

// The file is a classic browser script (no module system), so load it the way the browser does.
const sandbox = {}
vm.runInNewContext(readFileSync(new URL("../../src/strip-googsrc.js", import.meta.url), "utf8") + "\nthis.stripGoogsrc = stripGoogsrc", sandbox)
const { stripGoogsrc } = sandbox

const cases = [
  ["only parameter", "https://a.test/p?googsrc=ai-uk", "https://a.test/p"],
  ["first of several", "https://a.test/p?googsrc=ai-uk&x=1", "https://a.test/p?x=1"],
  ["middle of several", "https://a.test/p?a=1&googsrc=ai-uk&b=2", "https://a.test/p?a=1&b=2"],
  ["last of several", "https://a.test/p?a=1&googsrc=ai-uk", "https://a.test/p?a=1"],
  ["keeps fragment", "https://a.test/p?googsrc=ai-uk#top", "https://a.test/p#top"],
  ["keeps other parameters byte for byte", "https://a.test/p?q=a%20b&googsrc=ai-uk&z=%C3%A9+x", "https://a.test/p?q=a%20b&z=%C3%A9+x"],
  ["removes a repeated parameter", "https://a.test/p?googsrc=ai-uk&googsrc=ai-uk&x=1", "https://a.test/p?x=1"],
  ["decodes the value", "https://a.test/p?googsrc=ai%2Duk", "https://a.test/p"],
  ["keeps a different value", "https://a.test/p?googsrc=other", "https://a.test/p?googsrc=other"],
  ["keeps a look-alike name", "https://a.test/p?xgoogsrc=ai-uk", "https://a.test/p?xgoogsrc=ai-uk"],
  ["keeps a longer value", "https://a.test/p?googsrc=ai-uk-2", "https://a.test/p?googsrc=ai-uk-2"],
  ["keeps a name without a value", "https://a.test/p?googsrc", "https://a.test/p?googsrc"],
  ["no query", "https://a.test/p", "https://a.test/p"],
  ["query-looking text only in the fragment", "https://a.test/p#?googsrc=ai-uk", "https://a.test/p#?googsrc=ai-uk"],
  ["bad percent encoding does not throw", "https://a.test/p?%E0%A4%A&googsrc=ai-uk", "https://a.test/p?%E0%A4%A"],
  ["empty query mark", "https://a.test/p?", "https://a.test/p?"],
]

for (const [name, input, want] of cases) {
  test(name, () => assert.equal(stripGoogsrc(input), want))
}

test("is idempotent", () => {
  for (const [, input] of cases) {
    const once = stripGoogsrc(input)
    assert.equal(stripGoogsrc(once), once)
  }
})
