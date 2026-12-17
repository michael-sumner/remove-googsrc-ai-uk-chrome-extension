# Agents

- Extension: `manifest.json`, `src/strip-googsrc.js` (pure, classic script, no modules), `src/content.js`.
- Run `npm test` before and after any change. Never weaken a test to pass.
- Behaviour first: edit `qa/features/*.feature`, then `tests/behaviours/*.test.mjs` with the same step text, then code.
- Aside browser checks and the `@agent` scenarios: `qa/README.md`.
- Keep permissions at zero. `npm run test:qa` fails if `permissions` or `host_permissions` appear.
