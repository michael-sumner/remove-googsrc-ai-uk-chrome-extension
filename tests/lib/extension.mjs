// Launches Chromium with the unpacked extension loaded. Extensions need a persistent context.
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { chromium } from "playwright"

export const EXTENSION_PATH = resolve(import.meta.dirname, "../..")

/** @param {{ withExtension?: boolean }} opts */
export async function launch({ withExtension = true } = {}) {
  const userDataDir = mkdtempSync(join(tmpdir(), "googsrc-e2e-"))
  const args = withExtension ? [`--disable-extensions-except=${EXTENSION_PATH}`, `--load-extension=${EXTENSION_PATH}`] : []
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: "chromium", // full build in new headless mode: extensions do not load in the headless shell
    headless: true,
    args,
  })
  return {
    context,
    async close() {
      await context.close()
      rmSync(userDataDir, { recursive: true, force: true })
    },
  }
}

/** Waits until the page finished loading and the content script had its turn (document_idle). */
export async function settled(page) {
  await page.waitForLoadState("load")
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 50))))
}
