const { app, BrowserWindow, Menu, WebContentsView, ipcMain, session } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { webURL } = require('../navigation.js')

const index = path.join(__dirname, '..', 'index.html')
const shellURL = pathToFileURL(index).href
const partition = 'persist:midnight-pages'
let win
const tabs = new Map()
let visible

app.enableSandbox()

function notify(message) {
  if (win && !win.isDestroyed()) win.webContents.send('tab', message)
}

function display(tab, rect) {
  if (visible && visible !== tab) visible.view.setVisible(false)
  visible = tab
  if (!tab) return
  const {width, height} = win.getContentBounds()
  const x = Math.max(0, Math.round(rect.x))
  const y = Math.max(0, Math.round(rect.y))
  const w = Math.min(width - x, Math.round(rect.width))
  const h = Math.min(height - y, Math.round(rect.height))
  if (w < 1 || h < 1) return display(null)
  tab.view.setBounds({x, y, width:w, height:h})
  tab.view.setVisible(true)
}

function remove(id) {
  const tab = tabs.get(id)
  if (!tab) return
  tabs.delete(id)
  if (tab === visible) visible = null
  if (win && !win.isDestroyed()) win.contentView.removeChildView(tab.view)
  if (!tab.wc.isDestroyed()) tab.wc.close({waitForBeforeUnload:false})
}

function disposeTabs() {
  for (const id of tabs.keys()) remove(id)
}

function makeTab(id) {
  const view = new WebContentsView({
    webPreferences: {
      sandbox:true, nodeIntegration:false, contextIsolation:true, webSecurity:true,
      partition, disableDialogs:true, navigateOnDragDrop:false
    }
  })
  view.setVisible(false)
  win.contentView.addChildView(view)
  const wc = view.webContents
  const history = wc.navigationHistory
  const tab = { id, view, wc, history, url:'', title:'', error:'', loading:false }
  tabs.set(id, tab)
  function sync() {
    if (!tabs.has(id) || wc.isDestroyed()) return
    notify({event:'state', id, url:tab.url, title:tab.title, loading:tab.loading,
      error:tab.error, back:history.canGoBack(), forward:history.canGoForward()})
  }
  tab.sync = sync
  function restrict(e) {
    if (!webURL(e.url)) e.preventDefault()
  }
  wc.on('will-navigate', restrict)
  wc.on('will-redirect', e => { if (e.isMainFrame) restrict(e) })
  wc.setWindowOpenHandler(({url}) => {
    if (webURL(url) && visible === tab && tabs.size<40) notify({event:'new', url})
    return {action:'deny'}
  })
  wc.on('context-menu', (_, params) => {
    const items = []
    if (webURL(params.linkURL)) items.push({label:'Open link in Midnight tab', click:()=>notify({event:'new', url:params.linkURL})})
    if (params.isEditable) items.push({role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'})
    else if (params.selectionText) items.push({role:'copy'})
    if (history.canGoBack()) items.push({label:'Back', click:()=>history.goBack()})
    items.push({label:'Reload', click:()=>wc.reload()})
    Menu.buildFromTemplate(items).popup({window:win})
  })
  wc.on('did-start-navigation', e => {
    if (!e.isMainFrame) return
    tab.loading = true
    tab.error = ''
    tab.title = ''
    tab.url = webURL(e.url) ? e.url : ''
    sync()
  })
  function commit(url) {
    tab.url = webURL(url) ? url : ''
    tab.title = wc.getTitle()
    tab.error = ''
    sync()
  }
  wc.on('did-navigate', (_, url) => commit(url))
  wc.on('did-navigate-in-page', (_,url,main) => { if (main) commit(url) })
  wc.on('page-title-updated', (_,title) => { tab.title=title; sync() })
  wc.on('did-stop-loading', () => {
    tab.loading=false
    if (!tab.error) commit(wc.getURL())
    else sync()
  })
  wc.on('did-fail-load', (_,code,description,url,main) => {
    if (!main || code === -3) return
    tab.error=description || 'Network error'
    if (webURL(url)) tab.url=url
    tab.loading=false
    sync()
  })
  wc.on('render-process-gone', () => {
    tab.error='The page stopped responding.'
    tab.loading=false
    sync()
  })
  wc.on('found-in-page', (_,result) => {
    notify({event:'matches', id, active:result.activeMatchOrdinal, total:result.matches})
  })
  return tab
}

ipcMain.on('browser', (event, action, id, value) => {
  if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame ||
      event.senderFrame.url !== shellURL) return
  if (action === 'hide') return display(null)
  if (action === 'reset') return disposeTabs()
  if (!Number.isSafeInteger(id) || id<1) return
  let tab = tabs.get(id)
  if (action === 'open' && webURL(value)) {
    tab ||= makeTab(id)
    tab.wc.loadURL(value).catch(()=>{}) // did-fail-load supplies the in-window error.
    return
  }
  if (!tab) return
  const {wc, history} = tab
  switch(action) {
    case 'show':
      if (value && [value.x,value.y,value.width,value.height].every(Number.isFinite)) display(tab,value)
      break
    case 'close': remove(id); break
    case 'back': if (history.canGoBack()) history.goBack(); break
    case 'forward': if (history.canGoForward()) history.goForward(); break
    case 'home': wc.loadURL('about:blank').catch(()=>{}); break
    case 'stop': wc.stop(); break
    case 'reload':
      if ((tab.error || wc.isCrashed()) && webURL(tab.url)) wc.loadURL(tab.url).catch(()=>{})
      else wc.reload()
      break
    case 'zoom': wc.setZoomLevel(value===0 ? 0 : Math.max(-4,Math.min(5, wc.getZoomLevel()+(value===1?1:-1)))); break
    case 'find':
      if (value && typeof value.text==='string' && value.text.length)
        wc.findInPage(value.text, {forward:!value.reverse, findNext:!!value.first})
      else wc.stopFindInPage('clearSelection')
      break
  }
})

function command(action) {
  win?.webContents.focus()
  notify({event:'command', action})
}
function createWindow() {
  win = new BrowserWindow({
    width:1280,height:840,minWidth:660,minHeight:480,title:'Midnight OS',
    backgroundColor:'#10112a',autoHideMenuBar:true,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}
  })
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate', e => e.preventDefault())
  win.webContents.on('did-start-navigation', e => {if (e.isMainFrame) disposeTabs()})
  win.on('closed',()=>{win=null;disposeTabs()})
  win.loadFile(index)
}

app.whenReady().then(() => {
  const pages = session.fromPartition(partition)
  pages.setPermissionRequestHandler((wc, permission, callback) => callback(false))
  pages.setPermissionCheckHandler(()=>false)
  pages.on('will-download', (_,item) => {
    item.setSaveDialogOptions({title:'Save from Midnight Browser',defaultPath:path.basename(item.getFilename())})
  })
  const shortcuts = [
    ['New Tab','T','new'], ['Close Tab','W','close'], ['Address Bar','L','address'],
    ['Find in Page','F','find'], ['Reload','R','reload'], ['Back','[','back'], ['Forward',']','forward'],
    ['Bookmark Page','D','bookmark'], ['Zoom In','Plus','in'], ['Zoom Out','-','out'], ['Actual Size','0','reset']
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform==='darwin'?[{role:'appMenu'}]:[]),
    {label:'Browser',submenu:shortcuts.map(([label,key,action])=>({
      label,accelerator:'CmdOrCtrl+'+key,click:()=>command(action)
    }))},
    {role:'editMenu'}, {role:'windowMenu'}
  ]))
  createWindow()
  app.on('activate',()=>{if (!win) createWindow()})
})
app.on('window-all-closed',()=>{if (process.platform!=='darwin') app.quit()})
