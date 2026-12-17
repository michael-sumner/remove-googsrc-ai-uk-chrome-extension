# Chrome Web Store listing text

**Name:** Remove googsrc=ai-uk

**Summary (132 chars max):** Removes ?googsrc=ai-uk from the address bar after a link opens, so the URL you copy is clean.

**Description:**
Links on Google results open with ?googsrc=ai-uk added to the address. This extension removes that one parameter from the address bar after the page has loaded.

- The page still loads normally, with the parameter. Only the address bar changes.
- No reload, no redirect, no extra history entry. Back works as usual.
- Only the exact googsrc=ai-uk is removed. Other parameters and the #fragment stay.
- No permissions, no data collected, no network requests.

Open source: https://github.com/michael-sumner/remove-googsrc-ai-uk-chrome-extension

**Single purpose:** Remove the googsrc=ai-uk query parameter from the address bar of pages opened from links.

**Permission justification:** No permissions requested. A content script matches http and https pages so it can read the page address and call history.replaceState.

**Category:** Productivity. **Privacy policy:** PRIVACY.md in the repository.
