function readList(key,fallback){
 try {
  const value=JSON.parse(localStorage.getItem(key))
  return Array.isArray(value)?value:fallback
 } catch {return fallback}
}
function saveList(key,value){
 try {localStorage.setItem(key,JSON.stringify(value))}
 catch {show('Storage unavailable. Your latest change is only in memory.')}
}
const $=s=>document.querySelector(s)
const icons={
Launcher:['a68fff','6047db',[18,38].map(x=>[18,38].map(y=>`<rect x="${x-8}" y="${y-8}" width="16" height="16" rx="5"/>`).join('')).join('')],
Files:['','', '<path fill="#71caff" d="M2 14Q2 8 8 8H21L27 14H49Q54 14 54 20V42H2Z"/><rect x="5" y="17" width="46" height="23" rx="4" fill="#dcf5ff"/><rect x="1" y="20" width="54" height="29" rx="6" fill="url(#Files)"/>'],
Browser:['52e0ff','1954e9','<circle cx="28" cy="28" r="21" fill="none" stroke="white" stroke-width="2"/><circle cx="28" cy="28" r="17" fill="none" stroke="white" stroke-width="3" stroke-dasharray="1 4.34"/><path d="M40 16L32 32L16 40L24 24Z"/><path fill="#ff485a" d="M40 16L32 32L24 24Z"/>'],
Terminal:['41465a','0c0e19','<path d="M13 17L24 27L13 37M28 38H42" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'],
Notes:['fffefb','e1e3f2','<path fill="#ffca42" d="M1 17V14Q1 1 15 1H41Q55 1 55 15V17Z"/><path d="M11 26H45M11 34H45M11 42H36" stroke="#9599ac" stroke-width="2"/>'],
Music:['ff809c','ea124b','<path d="M22 16L42 12V37C42 44 29 46 29 39Q29 34 38 34V21L25 24V40C25 47 12 49 12 42Q12 37 21 37V18Z"/>'],
Arcade:['b68aff','7231e2','<path d="M17 17Q10 17 8 36Q8 46 18 38L22 34H34L38 38Q48 46 48 36Q46 17 39 17Z"/><path stroke="#8651de" stroke-width="3" d="M14 26H24M19 21V31"/><g fill="#8651de"><circle cx="35" cy="28" r="2.4"/><circle cx="40" cy="24" r="2.4"/></g>'],
Calculator:['ffbe61','f57519','<path stroke="white" stroke-linecap="round" stroke-width="3" d="M11 18H23M17 12V24M33 18H45M13 33L22 42M13 42L22 33M33 35H45M33 41H45"/>'],
Settings:['b2bccc','576176','<g stroke="white" fill="none"><circle cx="28" cy="28" r="14" stroke-width="6"/><circle cx="28" cy="28" r="17" stroke-width="7" stroke-dasharray="6 4.68"/><circle cx="28" cy="28" r="6" stroke-width="2"/></g>'],
Trash:['','','<path d="M9 15H47L43 48Q42 52 38 52H18Q13 52 13 48Z" fill="#e3e8fa"/><path stroke="#919ab8" stroke-width="3" d="M19 21L21 45M28 21V45M37 21L35 45"/><rect x="6" y="9" width="44" height="5" rx="2"/><rect x="21" y="5" width="14" height="6" rx="2"/>']
}
let gradientId=0
function icon(name){
 const [a,b,shape]=icons[name]
 const id="gradient"+gradientId++
 return `<svg class="icon" viewBox="0 0 56 56" fill="white"><defs><linearGradient id="${id}" x2="0%" y2="100%"><stop stop-color="#${a||'78d8ff'}"/><stop offset="100%" stop-color="#${b||'2486ed'}"/></linearGradient></defs>${a?`<rect x="1" y="1" width="54" height="54" rx="14" stroke="#ffffff50" fill="url(#${id})"/>`:''}${shape.replace("#Files","#"+id)}</svg>`
}
const names=Object.keys(icons)
function shortcut(name,label=true){
 return `<button data-app="${name}" aria-label="${name}">${icon(name)}${label?name:''}</button>`
}
$('nav').innerHTML=names.map(n=>(n==='Trash'?'<i></i>':'')+shortcut(n,false)).join('')
$('#shortcuts').innerHTML=['Files','Terminal','Notes','Arcade'].map(n=>shortcut(n)).join('')
function glyph(d){return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`}
$('#search').innerHTML=glyph('M17 17L22 22M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10')
$('#controls').innerHTML=glyph('M3 7H9M15 7H21M3 17H6M12 17H21M15 7a3 3 0 1 1-6 0a3 3 0 1 1 6 0M12 17a3 3 0 1 1-6 0a3 3 0 1 1 6 0')
function network(){$('#network').innerHTML=glyph(navigator.onLine?'M2 8Q12 0 22 8M5 12Q12 6 19 12M9 16Q12 13 15 16M12 20h.1':'M4 4L20 20M3 9L5 8M10 5Q16 4 22 8M12 20h.1')}
network();ononline=onoffline=network
const popup=$('aside'),wall=$('#wall')
function show(html){popup.innerHTML=html;popup.hidden=false}
function launcher(){
 if(!popup.hidden && popup.querySelector('input')){popup.hidden=true;return}
 show('<input placeholder="Search apps…" aria-label="Search apps"><div class="grid"></div>')
 const input=$('aside input')
 input.oninput=()=>$('.grid').innerHTML=names.slice(1).filter(n=>n.toLowerCase().includes(input.value.toLowerCase())).map(n=>shortcut(n)).join('')||'No results'
 input.onkeydown=e=>{if(e.key==='Enter')$('.grid button')?.click()}
 input.oninput();input.focus()
}
$('#brand').onclick=$('#search').onclick=launcher
$('#controls').onclick=()=>launch('Settings')
$('#network').onclick=()=>show(navigator.onLine?'Connected · Midnight OS also works offline from local files.':'Offline · Local apps are available.')
$('#date').onclick=()=>show(new Date().toLocaleDateString('en-US',{dateStyle:'full'}))
function tick(){
 const now=new Date(),t=now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',hour12:!localStorage.military})
 $('time').textContent=t.replace(/\s*[AP]M/,'')
 $('#clock div').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})
 $('#date').textContent=now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})+'   '+t
}
tick();setInterval(tick,1000)
let stack=[]
function focusApp(w){
 stack=stack.filter(v=>v!==w)
 if(w&&!w.hidden&&w.isConnected)stack.push(w)
 stack.forEach((v,i)=>v.style.zIndex=i+1)
 $('#active').textContent=stack.at(-1)?.id||'Desktop'
 document.getElementById('Browser')?.updateView?.()
}
function fit(w,x,y){
 w.style.left=Math.max(0,Math.min(innerWidth-w.offsetWidth,x))+'px'
 w.style.top=Math.max(36,Math.min(innerHeight-85-w.offsetHeight,y))+'px'
}
onresize=()=>stack.forEach(w=>{if(!w.classList.contains('max')) fit(w,w.offsetLeft,w.offsetTop)})
function launch(name){
 if(name==='Launcher')return launcher()
 popup.hidden=true
 let w=document.getElementById(name)
 if(w){w.hidden=false;focusApp(w);if(!w.classList.contains('max')) fit(w,w.offsetLeft,w.offsetTop);return}
 w=document.createElement('section');w.id=name
 w.innerHTML=`<div class="title"><span><button aria-label="Close">×</button><button aria-label="Minimize">−</button><button aria-label="Maximize">+</button></span>${name}</div><article></article>`
 $('main').append(w)
 const title=w.firstChild,[close,min,max]=title.querySelectorAll('button'),dock=$('nav [data-app='+name+']')
 dock.classList.add('running')
 close.onclick=()=>{w.cleanup?.();w.remove();focusApp(w);dock.classList.remove('running')}
 min.onclick=()=>{w.hidden=true;focusApp(w)}
 max.onclick=()=>{
 const zoom=w.classList.toggle('max')
 if(!zoom) fit(w,w.offsetLeft,w.offsetTop)
 max.ariaLabel=zoom?'Restore':'Maximize'
}
 title.ondblclick=e=>{if(e.target===title)max.click()}
 title.onpointerdown=e=>{
 if(e.target!==title||w.classList.contains('max'))return
 const dx=e.clientX-w.offsetLeft,dy=e.clientY-w.offsetTop
 title.setPointerCapture(e.pointerId)
 title.onpointermove=p=>fit(w,p.clientX-dx,p.clientY-dy)
 title.onlostpointercapture=()=>title.onpointermove=null
 }
 w.onpointerdown=()=>{popup.hidden=true;focusApp(w)}
 w.onfocusin=()=>{if(stack.at(-1)!==w) focusApp(w)}
 fit(w,(innerWidth-w.offsetWidth)/2+stack.length*18,(innerHeight-w.offsetHeight)/2-20+stack.length*18)
 focusApp(w);apps[name](w.lastChild,w)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-app]')
 if(b)launch(b.dataset.app)
 else if(!e.target.closest('header,aside'))popup.hidden=true
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')popup.hidden=true
 if(e.ctrlKey&&e.key===' '){e.preventDefault();launcher()}
})
