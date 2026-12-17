// Executes qa/features/address-bar.feature in a real Chromium with the extension loaded.
// Step labels must match the feature text (scripts/__tests__/qa.test.mjs checks this).
import assert from "node:assert/strict"
import { after, before } from "node:test"
import { startFixture } from "../fixtures/server.mjs"
import { launch, settled } from "../lib/extension.mjs"
import { scenario } from "../lib/scenario.mjs"

let fixture, withExt, withoutExt
const MODIFIER = process.platform === "darwin" ? "Meta" : "Control"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

before(async () => {
  fixture = await startFixture()
  withExt = await launch({ withExtension: true })
  withoutExt = await launch({ withExtension: false })
})
after(async () => {
  await withExt?.close()
  await withoutExt?.close()
  await fixture?.close()
})

/** Per-scenario state: one source page plus whichever page the click led to. */
async function open(browser, route) {
  fixture.reset()
  const source = await browser.context.newPage()
  await source.goto(`${fixture.origin}${route}`)
  await settled(source)
  return { browser, source, target: null }
}

/** Runs an action that opens a new tab or window and returns that page. */
async function opensNewPage(ctx, action) {
  const [page] = await Promise.all([ctx.browser.context.waitForEvent("page"), action()])
  await page.waitForLoadState("load")
  await settled(page)
  return page
}

const link = (ctx, name) => ctx.source.getByRole("link", { name, exact: true })
const button = (ctx, name) => ctx.source.getByRole("button", { name, exact: true })
const landing = (suffix = "") => (u) => String(u.href ?? u).startsWith(`${fixture.altOrigin}/landing${suffix}`)

async function assertDestination(page) {
  assert.ok(landing()(page.url()), `expected the destination, got ${page.url()}`)
}
async function assertClean(page) {
  // The extension runs at document_idle, so wait for it instead of reading once.
  await page.waitForFunction(() => !location.href.includes("googsrc"), null, { timeout: 5000 }).catch(() => {})
  assert.ok(!page.url().includes("googsrc"), `address bar still has googsrc: ${page.url()}`)
}
async function assertStays(page, needle) {
  await sleep(400) // give the extension time it would need, then check nothing changed
  assert.ok(page.url().includes(needle), `expected ${needle} in ${page.url()}`)
}

scenario("A link that opens a new tab ends with a clean address bar", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"new tab\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "new tab").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar has no googsrc parameter", () => assertClean(tab))
})

scenario("A link that opens in the same tab ends with a clean address bar", async ({ Given, And, When, Then }) => {
  let ctx
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"same tab\"", async () => {
    await Promise.all([ctx.source.waitForURL(landing()), link(ctx, "same tab").click()])
    await settled(ctx.source)
  })
  await Then("the page navigates to the destination", () => assertDestination(ctx.source))
  await And("its address bar has no googsrc parameter", () => assertClean(ctx.source))
})

scenario("A link with no opener ends with a clean address bar", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"new tab, no opener\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "new tab, no opener").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar has no googsrc parameter", () => assertClean(tab))
})

scenario("A link opened with a modifier key ends with a clean address bar", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"same tab\" holding the modifier key", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "same tab").click({ modifiers: [MODIFIER] }))))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar has no googsrc parameter", () => assertClean(tab))
})

scenario("A script that opens a window ends with a clean address bar", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I press the button \"window.open\"", async () => void (tab = await opensNewPage(ctx, () => button(ctx, "window.open").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar has no googsrc parameter", () => assertClean(tab))
})

scenario("A script that opens a popup window ends with a clean address bar", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I press the button \"window.open popup\"", async () => void (tab = await opensNewPage(ctx, () => button(ctx, "window.open popup").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar has no googsrc parameter", () => assertClean(tab))
})

scenario("The destination still loads with the parameter", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"new tab\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "new tab").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("the server received the googsrc parameter", async () => {
    const hit = fixture.requests().find((r) => r.path === "/landing")
    assert.equal(hit?.search, "?googsrc=ai-uk")
  })
  await And("the page saw the googsrc parameter when it loaded", async () => {
    assert.equal(await tab.locator("html").getAttribute("data-initial-search"), "?googsrc=ai-uk")
    assert.equal(await tab.locator("#server-query").textContent(), "?googsrc=ai-uk")
  })
})

scenario("Other parameters and the fragment stay", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"other params and hash\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "other params and hash").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar keeps the other parameters and the fragment", async () => {
    await assertClean(tab)
    assert.equal(tab.url(), `${fixture.altOrigin}/landing?q=a%20b&x=1#frag`)
  })
})

scenario("A different googsrc value stays", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"different value\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "different value").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar still has the parameter", () => assertStays(tab, "googsrc=other"))
})

scenario("A look-alike parameter name stays", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"look-alike name\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "look-alike name").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar still has the parameter", () => assertStays(tab, "xgoogsrc=ai-uk"))
})

scenario("A page without the parameter is left alone", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"no parameter\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "no parameter").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar has no query at all", async () => {
    await sleep(400)
    assert.equal(tab.url(), `${fixture.altOrigin}/landing`)
  })
})

scenario("The back button goes to the page I came from", async ({ Given, And, When, Then }) => {
  let ctx
  await Given("the extension is installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withExt, "/google")))
  await When("I click the link \"same tab\"", async () => {
    await Promise.all([ctx.source.waitForURL(landing()), link(ctx, "same tab").click()])
    await settled(ctx.source)
  })
  await And("I go back", async () => {
    await assertClean(ctx.source)
    await ctx.source.goBack()
    await settled(ctx.source)
  })
  await Then("I am on \"/google\"", async () => assert.equal(ctx.source.url(), `${fixture.origin}/google`))
})

scenario("A frame keeps its own address", async ({ Given, And, Then }) => {
  let ctx
  await Given("the extension is installed", async () => {})
  await And("I am on \"/frame\"", async () => (ctx = await open(withExt, "/frame")))
  await Then("the frame address still has the googsrc parameter", async () => {
    await sleep(400)
    const frame = ctx.source.frames().find((f) => f !== ctx.source.mainFrame())
    assert.ok(frame?.url().includes("googsrc=ai-uk"), `frame url: ${frame?.url()}`)
  })
  await And("the top address bar is unchanged", async () => assert.equal(ctx.source.url(), `${fixture.origin}/frame`))
})

scenario("Without the extension the parameter stays", async ({ Given, And, When, Then }) => {
  let ctx, tab
  await Given("the extension is not installed", async () => {})
  await And("I am on \"/google\"", async () => (ctx = await open(withoutExt, "/google")))
  await When("I click the link \"new tab\"", async () => void (tab = await opensNewPage(ctx, () => link(ctx, "new tab").click())))
  await Then("a new tab opens on the destination", () => assertDestination(tab))
  await And("its address bar still has the parameter", () => assertStays(tab, "googsrc=ai-uk"))
})
