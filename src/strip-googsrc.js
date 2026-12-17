// Pure URL logic. No browser APIs, so node tests (loaded with node:vm) and the content script share it.
// Only the exact pair googsrc=ai-uk is removed. Everything else in the URL stays byte for byte.

var STRIPPED_PARAMS = [{ name: "googsrc", value: "ai-uk" }]

function safeDecode(text) {
  try {
    return decodeURIComponent(text.replace(/\+/g, " "))
  } catch (e) {
    return text
  }
}

function isStripped(segment) {
  var eq = segment.indexOf("=")
  var name = safeDecode(eq === -1 ? segment : segment.slice(0, eq))
  var value = eq === -1 ? "" : safeDecode(segment.slice(eq + 1))
  return STRIPPED_PARAMS.some(function (p) {
    return p.name === name && p.value === value
  })
}

/**
 * Returns the URL without googsrc=ai-uk, or the same string when there is nothing to remove.
 * Keeps other parameters (order and encoding), the fragment and the path.
 */
function stripGoogsrc(href) {
  var hashAt = href.indexOf("#")
  var hash = hashAt === -1 ? "" : href.slice(hashAt)
  var beforeHash = hashAt === -1 ? href : href.slice(0, hashAt)
  var queryAt = beforeHash.indexOf("?")
  if (queryAt === -1) return href
  var base = beforeHash.slice(0, queryAt)
  var segments = beforeHash.slice(queryAt + 1).split("&")
  var kept = segments.filter(function (s) {
    return !isStripped(s)
  })
  if (kept.length === segments.length) return href
  return base + (kept.length ? "?" + kept.join("&") : "") + hash
}
