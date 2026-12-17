# QA kit

Three layers, cheapest first.

1. **Unit** `tests/unit/` — URL logic.
2. **Behaviour (e2e)** `qa/features/address-bar.feature` (`@auto`) run by `tests/behaviours/address-bar.test.mjs` in Chromium with the extension loaded.
3. **Agent in Aside** `qa/aside/run.mjs` for the fixture, and `qa/features/real-google.feature` (`@agent`) for judgement on real google.com.

## Run as an agent (cold start)

1. `npm install && npm run browsers && npm test`. All green is the baseline.
2. Check the extension is loaded in Aside: `npm run qa:aside`. `6/6 passed` means loaded and working. `0/6` with `googsrc=ai-uk` still in URLs means not loaded: ask the user to load it (README, Install). Do not try to click through the file picker.
3. For `qa/features/real-google.feature`, use `aside repl` (read `aside guide repl` first): open https://www.google.com, search, open a result in a new tab, read the tab URL with `listBrowserTabs()`, screenshot the tab. Judge with `qa/RUBRIC.md`.
4. Report with `qa/REPORT-TEMPLATE.md`. Save it under `qa/reports/` (git ignored). Say what you did not check.

## Rules

- Test the extension only. Do not change pages, accounts or settings in the user's browser.
- `aside repl` uses the user's signed-in browser. Close tabs you opened.
- Add behaviour to a `.feature` first. Every `@auto` scenario needs a `scenario("name", ...)` test with the same steps. `npm run test:qa` enforces it.
