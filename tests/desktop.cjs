// Integration check for a development install or an already packaged executable.
const { _electron } = require('playwright-core')
const http = require('node:http')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const assert = require('node:assert/strict')
const {setTimeout:delay} = require('node:timers/promises')

async function eventually(condition, label) {
  const end = Date.now()+12000
  while (Date.now()<end) {
    if (await condition()) return
    await delay(100)
  }
  throw Error('Timed out waiting for '+label)
}

async function run() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(),'midnight-test-'))
  const server = http.createServer((req,res)=>{
    res.writeHead(200,{'Content-Type':'text/html','X-Frame-Options':'DENY'})
    res.end('<title>Test '+req.url+'</title><h1>Midnight test</h1><a href="/two">Next</a><a href="/three" target="_blank">New</a>')
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const base='http://127.0.0.1:'+server.address().port
  let app
  try {
    const packaged = process.env.BINARY
    app = await _electron.launch({executablePath:packaged || require('electron'),
      args:[...(packaged?[]:['.']),'--user-data-dir='+profile]})
    const page=await app.firstWindow()
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    page.setDefaultTimeout(12000)
    const open=name=>page.click('nav [data-app="'+name+'"]')
    const button=title=>page.click('#Browser [title="'+title+'"]')
    const address=page.locator('[aria-label=Address]')
    const enter=async text=>{await address.fill(text);await address.press('Enter')}
    const visible=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].contentView.children.filter(v=>v.getVisible()).map(v=>v.webContents.getURL()))
    const expectView=async url=>eventually(async()=>{
      const views=await visible()
      return url?views.length===1 && views[0]===url && await address.inputValue()===url:views.length===0
    },url||'no visible view')
    // Only interact with the local test fixture.
    const fixture=async code=>app.evaluate(({BrowserWindow},[base,code])=>{
      const view=BrowserWindow.getAllWindows()[0].contentView.children.find(v=>v.getVisible())
      if (!view.webContents.getURL().startsWith(base+'/')) throw Error('Unexpected page')
      return view.webContents.executeJavaScript(code,true)
    },[base,code])
    await open('Browser')
    await enter(base+'/one')
    await expectView(base+'/one')
    assert.equal(await fixture('typeof window.midnight + "/" + typeof window.require'),'undefined/undefined')
    await button('Bookmark')
    await button('Find')
    await page.fill('.findbar input','Midnight')
    await eventually(async()=>await page.innerText('.findbar output')==='1 / 1','find result')
    await button('Close find')
    await fixture('document.querySelector("a").click()')
    await expectView(base+'/two')
    await button('Back')
    await expectView(base+'/one')
    await button('Forward')
    await expectView(base+'/two')
    await fixture('document.querySelector("a[target]").click()')
    await expectView(base+'/three')
    assert.equal(await page.locator('.tabs>div').count(),2)
    assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().length),1)
    await page.click('.tabs .active [title="Close tab"]')
    await expectView(base+'/two')
    await page.click('#Browser [aria-label="Maximize"]')
    await eventually(async()=>await app.evaluate(({BrowserWindow})=>{
      const win=BrowserWindow.getAllWindows()[0]
      return win.contentView.children[0].getBounds().width>=win.getContentBounds().width-4
    }),'maximized browser bounds')
    await page.click('#Browser [aria-label="Restore"]')
    await open('Notes')
    await expectView(null)
    await open('Browser')
    await expectView(base+'/two')
    await page.click('#Browser [aria-label="Minimize"]')
    await expectView(null)
    await open('Browser')
    await expectView(base+'/two')
    await page.click('#Browser [aria-label="Close"]')
    await eventually(async()=>await app.evaluate(({BrowserWindow})=>!BrowserWindow.getAllWindows()[0].contentView.children.length),'views released')
    await open('Browser')
    await page.click('.bookmarks button')
    await expectView(base+'/one')
    assert.deepEqual(errors,[])
    console.log('Passed navigation, find, tab containment, window layout, cleanup and bookmarks.')
  } finally {
    if (app) await app.close()
    server.close()
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:3})
  }
}
run().catch(error=>{console.error(error);process.exitCode=1})
