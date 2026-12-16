apps.Browser = (a, w) => {
  const engine = window.midnight
  let provider = engine ? (localStorage.searchProvider || 'DuckDuckGo') : 'Wikipedia'
  if (!Object.hasOwn(searchProviders,provider)) provider='DuckDuckGo'
  const hint = () => 'Search '+provider+' or enter a URL'
  const button = (name, path) => `<button type="button" title="${name}" aria-label="${name}">${glyph(path)}</button>`
  a.innerHTML = `
    <div class="tabbar"><div class="tabs"></div>${button('New tab','M5 12H19M12 5V19')}</div>
    <form class="toolbar">
      ${button('Back','M20 12H4M11 5L4 12L11 19')}
      ${button('Forward','M4 12H20M13 5L20 12L13 19')}
      ${button('Reload','M20 5V10H15M20 10A8 8 0 1 0 20 15')}
      ${button('Home','M3 11L12 3L21 11V21H15V14H9V21H3Z')}
      <div class="location">
        <input aria-label="Address" placeholder="${hint()}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go">
        ${button('Bookmark','M12 2L15 8.5L22 9.5L17 14.5L18 22L12 18L6 22L7 14.5L2 9.5L9 8.5Z')}
      </div>
      ${engine ? button('Find','M17 17L22 22M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10') : ''}
    </form>
    <form class="findbar" hidden>
      <input placeholder="Find in page" aria-label="Find in page" type="search">
      <output></output><button type="button" title="Previous match">↑</button>
      <button title="Next match">↓</button><button type="button" title="Close find">×</button>
    </form>
    <div class="start">
      <div class="start-inner">
        ${icon('Browser')}
        <h2>Midnight Browser</h2>
        <form class="start-search">
          <input aria-label="Search" placeholder="${hint()}" autocapitalize="off" autocomplete="off" enterkeyhint="go">
          <button aria-label="Go">${glyph('M4 12H20M13 5L20 12L13 19')}</button>
        </form>
        <div class="bookmarks"></div>
        ${engine?'<label class="mode">Search with <select aria-label="Search engine"></select></label>':'<p class="mode">Web edition · Some sites, including Google, require the Midnight OS desktop app.</p>'}
      </div>
    </div>
    <div class="pages" hidden></div>
    <div class="page-message" hidden><h3></h3><p></p><button>Try again</button></div>
    <footer hidden>Web edition · If a website blocks embedding, open Midnight OS on desktop.</footer>`
  const find = s => a.querySelector(s)
  const byTitle = title => find('[title="'+title+'"]')
  const address = find('.location input'), pages = find('.pages'), start = find('.start')
  const error = find('.page-message'), findbar = find('.findbar'), query = find('.findbar input')
  const back = byTitle('Back'), forward = byTitle('Forward'), home = byTitle('Home')
  const reload = byTitle('Reload'), star = byTitle('Bookmark'), add = byTitle('New tab')
  const reloadIcon = reload.innerHTML
  const tabs = []
  const bookmarks = new Set(readList('midnightBookmarks',[]).filter(webURL))
  let current, sequence=0, editing=false
  const send = (action,value,tab=current) => engine?.send(action,tab?.id,value)
  const label = link => link ? new URL(link).hostname.replace(/^www\./,'') : 'New tab'

  // A native view must stay inside the page rectangle and behind all OS overlays.
  let lastBounds = ''
  function layout() {
    if (!engine || !current) return
    const {x,y,width,height} = pages.getBoundingClientRect()
    const show = !pages.hidden && !w.hidden && stack.at(-1)===w && popup.hidden && width>1 && height>1
    const bounds = {x,y,width,height}
    const key = show ? current.id+JSON.stringify(bounds) : 'hidden'
    if (key===lastBounds) return
    lastBounds=key
    send(show?'show':'hide',bounds)
  }

  function favorites(){
    const list = find('.bookmarks')
    list.replaceChildren()
    for (const link of bookmarks) {
      const item = document.createElement('button')
      item.title = link
      const site = new URL(link)
      const path = site.pathname.split('/').filter(Boolean).at(-1) || ''
      item.textContent = '★ '+(site.searchParams.get('q') || (path ? path.replaceAll('_',' ')+' · ':'')+label(link))
      item.onclick = () => navigate(link)
      list.append(item)
    }
  }

  function render(){
    const t = current
    const url = t.url
    if (!editing) address.value = url
    back.disabled = !(t.back || (engine && url))
    forward.disabled = !t.forward
    star.disabled = reload.disabled = !url
    star.classList.toggle('saved',bookmarks.has(url))
    star.setAttribute('aria-pressed',bookmarks.has(url))
    reload.innerHTML = t.loading ? glyph('M6 6L18 18M6 18L18 6') : reloadIcon
    reload.title = t.loading ? 'Stop' : 'Reload'
    reload.setAttribute('aria-label',reload.title)
    a.classList.toggle('loading',!!t.loading)
    start.hidden = !!url
    pages.hidden = !url || !!t.error
    error.hidden = !t.error
    if (t.error) {
      find('.page-message h3').textContent = 'Couldn’t open '+label(url)
      find('.page-message p').textContent = t.error
      find('.page-message button').textContent=t.desktopRequired?'Back to search':'Try again'
    }
    find('footer').hidden = !!engine || pages.hidden || !t.frame?.matches('iframe')
    for (const tab of tabs) {
      tab.group.classList.toggle('active',tab===t)
      tab.button.textContent = tab.url && tab.title || label(tab.url)
      tab.button.title = tab.url || 'Start page'
      if (tab.frame) tab.frame.hidden = tab!==t
    }
    layout()
  }

  function closeFind(){
    if (findbar.hidden) return
    send('find',null)
    findbar.hidden=true
    layout()
  }
  function activate(tab){
    closeFind()
    current=tab
    editing=false
    const search=find('.start-search input')
    search.value=tab.draft||''
    search.setCustomValidity('')
    address.setCustomValidity('')
    render()
    tab.group.scrollIntoView({block:'nearest',inline:'nearest'})
    if (!tab.url) address.focus()
  }
  function closeTab(tab){
    const index = tabs.indexOf(tab)
    if (tab===current) closeFind()
    tabs.splice(index,1)
    tab.group.remove()
    tab.frame?.remove()
    tab.abort?.abort()
    send('close',null,tab)
    if (!tabs.length) newTab()
    else if (current===tab) activate(tabs[index] || tabs.at(-1))
  }
  function newTab(link=''){
    const group = document.createElement('div')
    group.innerHTML = '<button></button><button title="Close tab" aria-label="Close tab">×</button>'
    find('.tabs').append(group)
    const tab = {id:++sequence,group,button:group.firstChild,url:'',title:'',history:[''],index:0}
    tabs.push(tab)
    tab.button.onclick = () => activate(tab)
    group.lastChild.onclick = () => closeTab(tab)
    group.onauxclick = e => {if (e.button===1) closeTab(tab)}
    activate(tab)
    if (link) navigate(link)
  }

  // The static edition can only display content that permits framing.
  async function webPage(tab) {
    tab.abort?.abort()
    tab.frame?.remove()
    tab.frame=null
    tab.loading=false
    tab.desktopRequired=false
    tab.title=tab.error=''
    tab.url=tab.history[tab.index]
    tab.back=tab.index>0
    tab.forward=tab.index<tab.history.length-1
    if (!tab.url) return render()
    const u = new URL(tab.url)
    if (/^(?:www\.)?google\.(?:com|[a-z]{2}|(?:com|co)\.[a-z]{2})$/i.test(u.hostname)){
      tab.desktopRequired=true
      tab.error='Google requires the desktop edition of Midnight OS. In the web edition, enter a topic in the address bar to search Wikipedia.'
      return render()
    }
    tab.loading=true
    if (u.hostname==='en.wikipedia.org' && u.pathname==='/w/index.php' && u.searchParams.has('search')){
      const term = u.searchParams.get('search')
      const panel = document.createElement('div')
      tab.frame=panel
      tab.title=term+' · Wikipedia'
      panel.className='results'
      panel.textContent='Searching Wikipedia…'
      pages.append(panel)
      render()
      tab.abort = new AbortController()
      try {
        const response = await fetch('https://en.wikipedia.org/w/api.php?action=opensearch&origin=*&format=json&limit=12&search='+encodeURIComponent(term),{signal:tab.abort.signal})
        if (!response.ok) throw Error()
        const [,titles,,links] = await response.json()
        panel.textContent = titles.length ? 'Wikipedia results' : 'No matches. Try a different topic.'
        links.forEach((link,i) => {
          if (!webURL(link)) return
          const result = document.createElement('button')
          result.textContent=titles[i]
          result.onclick=()=>navigate(link)
          panel.append(result)
        })
      } catch(e) {
        if (tab.frame!==panel) return
        tab.error='Search unavailable. Check your connection and try again.'
      }
      if (tab.frame!==panel) return
      tab.loading=false
      render()
      return
    }
    const frame = document.createElement('iframe')
    frame.title=label(tab.url)
    frame.sandbox='allow-forms allow-scripts'+(u.origin!==location.origin?' allow-same-origin':'')
    frame.referrerPolicy='no-referrer'
    frame.onload=()=>{if(tab.frame===frame){tab.loading=false;render()}}
    frame.src=tab.url
    tab.frame=frame
    pages.append(frame)
    render()
  }

  function navigate(link) {
    if (link && !webURL(link)) return
    editing=false
    address.blur()
    address.setCustomValidity('')
    closeFind()
    if (engine) {
      if (!link && !current.url) return activate(current)
      if (current.atStart) {
        send('close')
        current.id=++sequence
        current.atStart=false
      }
      if (link) send('open',link)
      else send('home')
    } else {
      if (link!==current.url) current.history.splice(++current.index,Infinity,link)
      webPage(current)
    }
  }
  function travel(step) {
    editing=false
    closeFind()
    if (engine) {
      if (step===-1 && !current.back) {
        current.atStart=true
        current.previous={url:current.url,title:current.title,error:current.error,forward:current.forward,loading:current.loading}
        current.url=current.title=current.error=''
        current.loading=false
        current.forward=true
        render()
      } else if (step===1 && current.atStart) {
        current.atStart=false
        Object.assign(current,current.previous)
        render()
      } else send(step===1?'forward':'back')
    } else {
      current.index+=step
      webPage(current)
    }
  }

  for (const form of [find('.toolbar'),find('.start-search')]){
    const input = form.querySelector('input')
    input.oninput=()=>{
      input.setCustomValidity('')
      if (input===address) editing=true
      else current.draft=input.value
    }
    form.onsubmit=e=>{
      e.preventDefault()
      try {
        const link=destination(input.value,!!engine,provider)
        if (link) {
          navigate(link)
          if (input!==address) current.draft=input.value=''
        }
      } catch(err) {
        input.setCustomValidity(err.message)
        input.reportValidity()
      }
    }
  }
  address.onfocus=()=>address.select()
  address.onblur=()=>{
    if (editing && address.value!==current.url) {
      editing=false
      address.setCustomValidity('')
      address.value=current.url
    }
  }
  address.onkeydown=e=>{if(e.key==='Escape'){editing=false;address.setCustomValidity('');address.value=current.url;address.blur()}}
  add.onclick=()=>newTab()
  back.onclick=()=>travel(-1)
  forward.onclick=()=>travel(1)
  home.onclick=()=>navigate('')
  reload.onclick=()=>{
    editing=false
    if (engine) return send(current.loading?'stop':'reload')
    if (current.loading) {
      current.abort?.abort()
      current.frame?.remove()
      current.frame=null
      current.loading=false
      current.error='Loading stopped.'
      render()
    } else webPage(current)
  }
  find('.page-message button').onclick=()=>current.desktopRequired?home.click():reload.click()
  star.onclick=()=>{
    if (bookmarks.has(current.url)) bookmarks.delete(current.url)
    else bookmarks.add(current.url)
    saveList('midnightBookmarks',[...bookmarks])
    favorites()
    render()
  }

  if (engine) {
    const select=find('select')
    for(const name of Object.keys(searchProviders)) select.add(new Option(name,name))
    select.value=provider
    select.onchange=()=>{
      provider=select.value
      address.placeholder=find('.start-search input').placeholder=hint()
      localStorage.searchProvider=provider
    }
    pages.innerHTML='<button class="resume">Return to page</button>'
    find('.resume').onclick=()=>focusApp(w)
    byTitle('Find').onclick=()=>{
      if (pages.hidden) return
      findbar.hidden=false
      query.focus()
      query.select()
      layout()
      if (query.value) query.oninput()
    }
    query.oninput=()=>{
      find('output').textContent=''
      send('find',{text:query.value,first:true})
    }
    query.onkeydown=e=>{if (e.key==='Escape') closeFind()}
    findbar.onsubmit=e=>{e.preventDefault();send('find',{text:query.value})}
    byTitle('Previous match').onclick=()=>send('find',{text:query.value,reverse:true})
    byTitle('Close find').onclick=closeFind
    const stopListening = engine.listen(message=>{
      if (message.event==='new') return newTab(message.url)
      if (message.event==='command') {
        if (stack.at(-1)!==w) return
        const commands={new:add,close:current.group.lastChild,back,forward,reload,bookmark:star,find:byTitle('Find')}
        if (message.action==='address') {address.focus();address.select()}
        else if (['in','out','reset'].includes(message.action)) send('zoom',{in:1,out:-1,reset:0}[message.action])
        else commands[message.action]?.click()
        return
      }
      const tab=tabs.find(t=>t.id===message.id)
      if (!tab) return
      if (message.event==='matches') {
        if (current===tab) find('output').textContent=message.active+' / '+message.total
        return
      }
      if (tab.atStart) {tab.previous=message;return}
      Object.assign(tab,message)
      if (!tab.url && tab===current) closeFind()
      render()
    })
    w.updateView=layout
    const sizes=new ResizeObserver(layout)
    sizes.observe(pages)
    const changes=new MutationObserver(layout)
    for (const element of [w,popup]) changes.observe(element,{attributes:true})
    w.cleanup=()=>{stopListening();changes.disconnect();sizes.disconnect();send('reset')}
  } else {
    w.cleanup=()=>tabs.forEach(tab=>tab.abort?.abort())
  }
  favorites()
  newTab()
}
