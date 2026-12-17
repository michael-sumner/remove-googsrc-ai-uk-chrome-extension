// Builds dist/remove-googsrc-ai-uk-<version>.zip containing only what the extension needs.
// Fails if manifest and package.json versions differ. Run: npm run package
import { execFileSync } from "node:child_process"
import { mkdirSync, readFileSync, rmSync } from "node:fs"
import { resolve } from "node:path"

const ROOT = resolve(import.meta.dirname, "..")
const read = (f) => JSON.parse(readFileSync(resolve(ROOT, f), "utf8"))
const manifest = read("manifest.json")
if (manifest.version !== read("package.json").version) throw new Error("manifest.json and package.json versions differ")
mkdirSync(resolve(ROOT, "dist"), { recursive: true })
const out = resolve(ROOT, `dist/remove-googsrc-ai-uk-${manifest.version}.zip`)
rmSync(out, { force: true })
execFileSync("zip", ["-q", "-r", out, "manifest.json", "src", "icons/icon-16.png", "icons/icon-32.png", "icons/icon-48.png", "icons/icon-128.png", "LICENSE"], { cwd: ROOT })
console.log(out)
