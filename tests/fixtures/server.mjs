// Local fixture site for the tests. Two hostnames reach it: 127.0.0.1 (the "google" side)
// and localhost (the "destination" side), so links cross origins like real search results do.
// Pages: "/" index, "/google" result links, "/landing" destination, "/frame" page with an iframe.
import { createServer } from "node:http"
import { pathToFileURL } from "node:url"

export const ROUTES = new Set(["/", "/google", "/landing", "/frame"])

const html = (body, head = "") => `<!doctype html><html><head><meta charset="utf-8"><title>Fixture</title>${head}</head><body>${body}</body></html>`

export function startFixture({ port = 0 } = {}) {
  const log = []
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://fixture")
    if (url.pathname === "/__requests") {
      res.writeHead(200, { "content-type": "application/json" })
      return res.end(JSON.stringify(log))
    }
    if (url.pathname === "/__reset") {
      log.length = 0
      res.writeHead(204)
      return res.end()
    }
    if (url.pathname === "/favicon.ico") {
      res.writeHead(204)
      return res.end()
    }
    log.push({ path: url.pathname, search: url.search })
    const dest = (query) => `http://localhost:${server.address().port}/landing${query}`
    let body
    if (url.pathname === "/") {
      body = html(`<h1>Fixture</h1><ul>${[...ROUTES].map((r) => `<li><a href="${r}">${r}</a></li>`).join("")}</ul>`)
    } else if (url.pathname === "/google") {
      body = html(`
        <h1>Results</h1>
        <a id="blank" href="${dest("?googsrc=ai-uk")}" target="_blank">new tab</a>
        <a id="blank-noopener" href="${dest("?googsrc=ai-uk")}" target="_blank" rel="noopener noreferrer">new tab, no opener</a>
        <a id="same-tab" href="${dest("?googsrc=ai-uk")}">same tab</a>
        <a id="with-others" href="${dest("?q=a%20b&googsrc=ai-uk&x=1#frag")}" target="_blank">other params and hash</a>
        <a id="other-value" href="${dest("?googsrc=other")}" target="_blank">different value</a>
        <a id="lookalike" href="${dest("?xgoogsrc=ai-uk")}" target="_blank">look-alike name</a>
        <a id="plain" href="${dest("")}" target="_blank">no parameter</a>
        <button id="popup" onclick="window.open('${dest("?googsrc=ai-uk")}', '_blank')">window.open</button>
        <button id="popup-window" onclick="window.open('${dest("?googsrc=ai-uk")}', '_blank', 'popup,width=500,height=400')">window.open popup</button>`)
    } else if (url.pathname === "/landing") {
      // The head script runs before the extension, so it records the URL the page was loaded with.
      const head = `<script>document.documentElement.dataset.initialHref = location.href; document.documentElement.dataset.initialSearch = location.search</script>`
      body = html(`<h1>Landing</h1><p id="server-query">${url.search.replace(/[<>&"]/g, "")}</p>`, head)
    } else if (url.pathname === "/frame") {
      body = html(`<h1>Frame host</h1><iframe id="child" src="${dest("?googsrc=ai-uk")}" width="400" height="200"></iframe>`)
    } else {
      res.writeHead(404, { "content-type": "text/plain" })
      return res.end("not found")
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" })
    res.end(body)
  })
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => {
      const p = server.address().port
      resolve({
        port: p,
        origin: `http://127.0.0.1:${p}`,
        altOrigin: `http://localhost:${p}`,
        requests: () => [...log],
        reset: () => (log.length = 0),
        close: () => new Promise((r) => server.close(r)),
      })
    })
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const f = await startFixture({ port: Number(process.env.PORT ?? 4173) })
  console.log(`fixture on ${f.origin}/google (destination host ${f.altOrigin})`)
}
