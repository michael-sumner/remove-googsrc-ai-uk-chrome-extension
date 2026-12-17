# Remove googsrc=ai-uk

[![CI](https://github.com/michael-sumner/remove-googsrc-ai-uk-chrome-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/michael-sumner/remove-googsrc-ai-uk-chrome-extension/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/michael-sumner/remove-googsrc-ai-uk-chrome-extension?display_name=tag&sort=semver)](https://github.com/michael-sumner/remove-googsrc-ai-uk-chrome-extension/releases/latest)
[![License: MIT](https://img.shields.io/github/license/michael-sumner/remove-googsrc-ai-uk-chrome-extension)](LICENSE)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)
![Permissions: none](https://img.shields.io/badge/permissions-none-brightgreen)
![Data collected: none](https://img.shields.io/badge/data%20collected-none-brightgreen)
![Tests: unit, e2e, BDD](https://img.shields.io/badge/tests-unit%20%7C%20e2e%20%7C%20BDD-blue)
![Chromium: Chrome, Edge, Brave, Aside](https://img.shields.io/badge/works%20in-Chrome%20%7C%20Edge%20%7C%20Brave%20%7C%20Aside-lightgrey)

![Demo: a link opens with googsrc=ai-uk in the address bar, the extension removes it after load, the page is unchanged](docs/demo.gif)

Chrome extension (Manifest V3). Links on Google results open with `?googsrc=ai-uk`. This removes that one parameter from the address bar after the page loads, so the URL you copy is clean.

## How it works

- A content script runs on every top-level http(s) page, at `document_idle`.
- If the URL has exactly `googsrc=ai-uk`, it calls `history.replaceState` with the URL minus that pair.
- The page still loads **with** the parameter (the server and the page's own scripts see it). Only the address bar changes.
- No reload, no redirect, no extra history entry, so Back works normally.
- Other parameters, their encoding, order and the `#fragment` are untouched. `googsrc=other` and `xgoogsrc=ai-uk` stay.
- Iframes are left alone. The extension asks for no permissions beyond the content script match.

The demo GIF is built from URLs measured in real Chromium with the extension loaded: `node scripts/make-demo.mjs` (needs ffmpeg).

Code: `manifest.json`, `src/strip-googsrc.js` (pure URL logic), `src/content.js`.

## Install (unpacked)

Get the zip from the [latest release](https://github.com/michael-sumner/remove-googsrc-ai-uk-chrome-extension/releases/latest) and unzip it, or clone this repo.

1. Open `chrome://extensions` in Chrome, Aside or any Chromium browser.
2. Turn on **Developer mode**.
3. **Load unpacked**, choose the unzipped folder (or the repo folder).
4. After you edit code, press the reload icon on the extension card.

## Tests

```bash
npm install
npm run browsers     # one time: downloads Playwright's Chromium
npm test             # unit + QA lint + e2e, about 15 seconds
```

| Command | What it proves |
|---|---|
| `npm run test:unit` | `stripGoogsrc()` on 16 URL shapes, and it is idempotent. |
| `npm run test:qa` | Every scenario in `qa/features/*.feature` is well formed, has a matching test with the same steps, and the manifest asks for no permissions. Also tests the Aside runner. |
| `npm run test:e2e` | 14 Given/When/Then scenarios in a real Chromium with the extension loaded, against a local fixture site (`tests/fixtures/server.mjs`). Includes a control run without the extension. |
| `npm run qa:aside` | Same cases in the Aside browser. Needs the extension loaded in Aside. |

Behaviour first: write the scenario in `qa/features/`, then the test in `tests/behaviours/` using the same step text. The lint fails if they drift. Gherkin conventions: (`@auto` run by tests, `@agent` run by an agent with a browser, rubric in `qa/RUBRIC.md`).

## Test it yourself

Time: about 5 minutes.

1. Load the extension in Aside (steps in Install above).
2. Fixture check by hand:
   1. `npm run fixture`
   2. Open `http://127.0.0.1:4173/google`.
   3. Click each link. Expect the new tab address bar to show `http://localhost:4173/landing` with no `googsrc`, except the "different value" and "look-alike name" links, which keep theirs.
   4. On the landing tab, the line under "Landing" shows `?googsrc=ai-uk`. That is the server's view: the page loaded with the parameter.
3. Real Google check: search at `https://www.google.com`, open a result in a new tab (click, middle click or Cmd/Ctrl+click). Expect no `googsrc=ai-uk` in the address bar. Reload that tab with the extension off to see the difference.
4. Turn the extension off on `chrome://extensions` and repeat step 2 to confirm the parameter comes back.
5. Agent check: `npm run qa:aside` should print `6/6 passed`.

## For agents

See `AGENTS.md`. Run `npm test`. For the Aside browser run `npm run qa:aside` and, for the `@agent` scenarios, follow `qa/README.md` and report with `qa/REPORT-TEMPLATE.md`.

## Project

[Changelog](CHANGELOG.md) · [Privacy policy](PRIVACY.md) · [Web Store listing text](store/listing.md) · [License: MIT](LICENSE)

Release: bump `version` in `manifest.json` and `package.json`, add a `CHANGELOG.md` entry, run `npm test && npm run package`, tag `vX.Y.Z`, attach the zip from `dist/`.
