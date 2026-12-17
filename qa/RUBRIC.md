# Rubric

An agent applies these when it judges a scenario tagged `@agent @rubric:<ids>`. Each row is a yes or no question with a number where one applies.

| Id | Area | Pass when |
|----|------|-----------|
| R1 | Address bar | The address bar of the opened tab has no `googsrc=ai-uk`. Other parameters and the `#fragment` are unchanged. |
| R2 | Page content | The page is the same one the link points to: fully rendered, no blank frame, no error page, no second load. |
| R3 | Smoothness | One navigation only. The tab does not reload, redirect or add a history entry. The back button returns to the previous page in one step. |
| R4 | Permissions | `manifest.json` asks for no `permissions` and no `host_permissions` beyond the content script match on http and https. |
