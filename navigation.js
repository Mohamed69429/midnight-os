// Shared by the web build, desktop renderer and Electron's main process.
function webURL(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return false
  try {
    const u = new URL(value)
    return !!u.hostname && !u.username && !u.password
  } catch { return false }
}

const searchProviders = {
  Google:'https://www.google.com/search?q=',
  DuckDuckGo:'https://duckduckgo.com/?q=',
  Bing:'https://www.bing.com/search?q=',
  Wikipedia:'https://en.wikipedia.org/w/index.php?search='
}

function destination(raw, desktop, provider='Google') {
  const value = raw.trim()
  if (!value) return ''
  const explicit = /^https?:\/\//i.test(value)
  if (!explicit && /^[a-z][a-z0-9+.-]*:/i.test(value) && !/^[\w.-]+:\d+(?:[/?#]|$)/.test(value)) {
    throw Error('Only HTTP and HTTPS addresses are supported.')
  }
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?([/?#]|$)/i.test(value)
  const host = value.split(/[/?#]/)[0]
  if (explicit || local || (/\S+\.\S+/.test(host) && !/\s/.test(host))) {
    const link = explicit ? value : (local?'http://':'https://')+value
    if (!webURL(link)) throw Error('Enter a valid website address without a username or password.')
    return new URL(link).href
  }
  const prefix = desktop && Object.hasOwn(searchProviders,provider) ? searchProviders[provider] : searchProviders.Wikipedia
  return prefix + encodeURIComponent(value)
}

if (typeof module !== 'undefined') module.exports = {webURL,destination}
