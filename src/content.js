// Runs once per top-level page, after the page has loaded with its original URL.
// replaceState changes the address bar only: no reload, no redirect, no extra history entry,
// and the page content stays what the server sent for the URL with the parameter.
;(function () {
  if (window.top !== window) return
  var clean = stripGoogsrc(location.href)
  if (clean === location.href) return
  try {
    history.replaceState(history.state, "", clean)
  } catch (e) {
    // Some pages block history changes. Leave the URL as it is.
  }
})()
