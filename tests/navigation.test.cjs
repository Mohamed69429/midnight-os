const test = require('node:test')
const assert = require('node:assert/strict')
const {webURL,destination} = require('../navigation.js')

test('web addresses default to HTTPS and preserve paths, query and fragments', () => {
  assert.equal(destination('  google.com  ',true),'https://google.com/')
  assert.equal(destination('example.org/My Page?q=hello#docs',true),'https://example.org/My%20Page?q=hello#docs')
  assert.equal(destination('http://example.org',false),'http://example.org/')
  assert.equal(destination('localhost:3000/test',true),'http://localhost:3000/test')
  assert.equal(destination('   ',true),'')
})
test('only valid HTTP(S) URLs without embedded credentials can be loaded', () => {
  for (const bad of ['javascript:alert(1)','file:///tmp/example','data:text/html,hello','mailto:hello@example.org','https://user:pass@example.com','https://']) {
    assert.equal(webURL(bad),false)
    assert.throws(()=>destination(bad,true))
  }
  assert.equal(webURL(null),false)
  assert.equal(webURL('https://example.org'),true)
})
test('each search stays in its selected edition and query data is encoded', () => {
  assert.equal(destination('moon & stars',true),'https://www.google.com/search?q=moon%20%26%20stars')
  assert.equal(destination('moon & stars',true,'DuckDuckGo'),'https://duckduckgo.com/?q=moon%20%26%20stars')
  assert.equal(destination('moon?',false),'https://en.wikipedia.org/w/index.php?search=moon%3F')
  assert.equal(destination('site names with .com',true,'Bing'),'https://www.bing.com/search?q=site%20names%20with%20.com')
})
