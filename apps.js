const apps={}
const palettes={'Twilight':'none','Aurora':'hue-rotate(-70deg)','Rose':'hue-rotate(60deg)','Silver':'grayscale(1)'}
function apply(){
 wall.style.filter=palettes[localStorage.palette]||'none'
 $('#clock').hidden=!!localStorage.hideClock
 $('#shortcuts').hidden=!!localStorage.hideIcons
 tick()
}
apply()
apps.Settings=a=>{
 a.innerHTML='<h3>Wallpaper</h3><div class="row">'+Object.keys(palettes).map(n=>`<button style="flex:1"><div class="cover" style="height:60px;filter:${palettes[n]}"></div>${n}</button>`).join('')+'</div><h3>Desktop</h3>'
 a.querySelectorAll('button').forEach(b=>b.onclick=()=>{localStorage.palette=b.textContent;apply();apps.Settings(a)})
 for(const [k,label] of Object.entries({hideClock:'Hide clock',hideIcons:'Hide shortcuts',military:'24-hour time'})){
 const b=document.createElement('button');b.className='row';b.textContent=(localStorage[k]?'✓ ':'○ ')+label
 b.onclick=()=>{localStorage[k]?localStorage.removeItem(k):localStorage[k]='1';apply();apps.Settings(a)}
 a.append(b)
 }
}
const welcome = {title:'Welcome',body:'Welcome to Midnight OS!\n\nOpen the launcher with Ctrl + Space. Drag windows by their title bar or double-click to maximize.\n\nTry typing stars in Terminal to unlock a secret.\n\nYour notes stay on this device.'}
let notes=readList('notes',[welcome]).filter(n=>n && typeof n==='object' && typeof n.body==='string' && typeof n.title==='string')
let current=notes.find(n=>!n.deleted)
function save(){
 saveList('notes',notes)
 for(const name of ['Files','Trash'])if($('#'+name))apps[name]($('#'+name+' article'))
}
function edit(n){
 current=n;launch('Notes');apps.Notes($('#Notes article'))
}
function newNote(){
 const n={title:'',body:''};notes.unshift(n);save();edit(n);$('#Notes input').focus()
}
for(const name of ['Files','Trash'])apps[name]=a=>{
 const trash=name==='Trash'
 a.innerHTML=trash?'<h3>Deleted notes</h3>':'<div class="row"><strong>My notes</strong><button>+ New note</button></div>'
 if(!trash)a.querySelector('button').onclick=newNote
 const list=notes.filter(n=>!!n.deleted===trash)
 if(!list.length)a.insertAdjacentHTML('beforeend','<p>Nothing here yet.</p>')
 for(const n of list){
 const b=document.createElement('button');b.className='row';b.style.overflowWrap='anywhere'
 b.textContent=(trash?'Restore · ':'')+(n.title||'Untitled')
 b.onclick=()=>{n.deleted=false;save();edit(n)}
 a.append(b)
 }
}
apps.Notes=a=>{
 a.innerHTML='<div class="row" style="margin-top:0;flex-wrap:nowrap"><input placeholder="Untitled"><button title="New note">+</button><button>Files</button><button>Trash</button></div><textarea placeholder="Write a note…"></textarea>'
 const [add,files,trash]=a.querySelectorAll('button')
 add.onclick=newNote;files.onclick=()=>launch('Files')
 const title=a.querySelector('input'),body=a.querySelector('textarea')
 title.style.minWidth='0'
 title.value=current?.title||'';body.value=current?.body||''
 title.oninput=body.oninput=()=>{
 if(!current){current={title:'',body:''};notes.unshift(current)}
 current.title=title.value;current.body=body.value;save()
 }
 trash.onclick=()=>{if(current)current.deleted=true;current=notes.find(n=>!n.deleted);save();apps.Notes(a)}
}
apps.Terminal=a=>{
 a.className='terminal'
 a.innerHTML='<div>Midnight shell · Type help for commands.\n</div><label>guest ~ $ <input spellcheck="false" autocomplete="off"></label>'
 const input=a.querySelector('input'),out=a.firstChild
 a.onclick=()=>input.focus();input.focus()
 input.onkeydown=e=>{
 if(e.key!=='Enter')return
 const raw=input.value.trim(),[cmd,...args]=raw.toLowerCase().split(/ +/)
 input.value=''
 const app=names.find(n=>n.toLowerCase()===args[0])
 let response='Command not found. Try help.'
 if(cmd==='clear'){out.textContent='';return}
 if(cmd==='help')response='ls · open <app> · date · echo <text> · clear · stars'
 if(cmd==='ls')response=names.slice(1).join('  ')
 if(cmd==='date')response=new Date().toString()
 if(cmd==='echo')response=raw.slice(5)
 if(cmd==='open'&&app){launch(app);response='Opened '+app}
 if(cmd==='stars'){
 response='Make a wish ✦'
 for(let i=0;i<45;i++){
 const s=document.createElement('div');s.textContent='✦'
 s.style.cssText='position:fixed;pointer-events:none;z-index:12000;top:-24px;left:'+Math.random()*100+'vw'
 document.body.append(s)
 s.animate([{transform:'translate(0,0)'},{transform:'translate(-30vw,110vh)',opacity:0}],{duration:1800+Math.random()*3000,delay:Math.random()*1200}).onfinish=()=>s.remove()
 }
 }
 out.textContent+='guest ~ $ '+raw+'\n'+response+'\n';a.scrollTop=a.scrollHeight
 }
}
apps.Calculator=a=>{
 a.innerHTML='<input readonly value="0" style="text-align:right;margin-bottom:8px;font-size:20px"><div class="calc"></div>'
 const screen=a.firstChild
 let first,op,reset=true
 for(const key of 'C ± % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 . ⌫ ='.split(' ')){
 const b=document.createElement('button');b.textContent=key;a.lastChild.append(b)
 b.onclick=()=>{
 let x=Number(screen.value)||0
 if(key==='C'){first=op=null;reset=true;screen.value=0}
 else if(key==='±')screen.value=-x
 else if(key==='%')screen.value=x/100
 else if(key==='⌫'){
   if(reset||screen.value==='Error') screen.value=0
   else screen.value=screen.value.slice(0,-1).replace(/^-$|^-0$/,'0')||0
 }
 else if(/[0-9.]/.test(key)){
 if(reset)screen.value='0'
 reset=false
 if(key==='.'&&screen.value.includes('.'))return
 screen.value=(screen.value==='0'&&key!=='.'?'':screen.value)+key
 }else{
 if(op&&(!reset||key==='=')){
 x={'+':first+x,'−':first-x,'×':first*x,'÷':first/x}[op]
 screen.value=isFinite(x)?Number(x.toPrecision(12)):'Error'
 }
 first=x;op=key==='='?null:key;reset=true
 }
 }
 }
 a.tabIndex=0
 a.onkeydown=e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return
   const key=({'*':'×','/':'÷','-':'−',Enter:'=',Escape:'C',Backspace:'⌫'})[e.key]||e.key
   const target=[...a.querySelectorAll('button')].find(b=>b.textContent===key)
   if(target){e.preventDefault();target.click()}
 }
 a.focus()
}
let ctx,volume,muted=false
function soundIcon(){
 $('#sound').innerHTML=glyph('M3 9H7L12 5V19L7 15H3Z '+(muted?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 5Q26 12 19 19'))
 $('#sound').ariaLabel=muted?'Unmute':'Mute'
 if(volume)volume.gain.value=muted?0:.35
}
soundIcon()
$('#sound').onclick=()=>{muted=!muted;soundIcon()}
apps.Music=(a,w)=>{
 const songs=[['Afterglow',[57,64,69,72,71,64,60,67]],['Night Train',[50,57,65,69,62,65,72,69]],['Cloud Atlas',[53,60,67,69,72,76,72,67]]]
 let track=0,step=0,timer,bus
 a.className='center'
 a.innerHTML='<div class="cover"></div><h2></h2><p>Midnight OS · Ambient loops</p><div class="row"><button>Previous</button><button>Play</button><button>Next</button></div>'
 const [prev,play,next]=a.querySelectorAll('button')
 function update(){a.querySelector('h2').textContent=songs[track][0];play.textContent=timer?'Pause':'Play'}
 function beat(){
 const m=songs[track][1]
 for(const pitch of [m[step%8],...(step%4?[]:[m[0]-12,m[0]-5])]){
 const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime
 o.frequency.value=440*2**((pitch-69)/12)
 g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.24,now+.065);g.gain.exponentialRampToValueAtTime(.0001,now+2.6)
 o.connect(g).connect(bus);o.start();o.stop(now+2.7)
 }
 step++
 }
 function stop(){clearInterval(timer);timer=null;bus?.disconnect();update()}
 function start(){
 if(!ctx){ctx=new AudioContext();volume=ctx.createGain();volume.connect(ctx.destination);soundIcon()}
 ctx.resume();bus=ctx.createGain();bus.connect(volume);beat();timer=setInterval(beat,[480,330,600][track]);update()
 }
 function change(d){track=(track+3+d)%3;step=0;if(timer){stop();start()}update()}
 next.onclick=()=>change(1);prev.onclick=()=>change(-1);play.onclick=()=>timer?stop():start();w.cleanup=stop;update()
}
apps.Arcade=(a,w)=>{
 a.innerHTML='<div class="row" style="margin-top:0"><button>Starfall</button><button>Memory</button><span></span></div><div></div>'
 const [stars,memory]=a.querySelectorAll('button'),status=a.querySelector('span'),game=a.lastChild
 memory.onclick=()=>{
 w.cleanup?.()
 const deck=Array.from('🌙🪐⭐🚀💎👾🌙🪐⭐🚀💎👾')
 for(let i=11;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 game.className='calc';game.innerHTML=''
 let first,locked=false,pairs=0,moves=0
 status.textContent='Match the pairs'
 deck.forEach(item=>{
 const b=document.createElement('button');game.append(b);b.style.cssText='font-size:24px;height:58px';b.textContent='?'
 b.onclick=()=>{
 if(locked||b===first||b.disabled)return
 b.textContent=item
 if(!first){first=b;return}
 status.textContent=++moves+' moves'
 if(first.textContent===item){
 first.disabled=b.disabled=true;first=null
 if(++pairs===6){localStorage.bestMemory=Math.min(moves,localStorage.bestMemory||Infinity);status.textContent='Won in '+moves+' · Best '+localStorage.bestMemory}
 }else{
 locked=true
 const t=setTimeout(()=>{first.textContent=b.textContent='?';first=null;locked=false},650)
 w.cleanup=()=>clearTimeout(t)
 }
 }
 })
 }
 stars.onclick=()=>{
 w.cleanup?.();game.className=''
 game.innerHTML='<canvas width="448" height="220"></canvas>'
 const c=game.firstChild,g=c.getContext('2d')
 let x=224,rocks=[],score=0,id,playing=false,dir=0,started=false
 function draw(){
 g.clearRect(0,0,448,220);g.fillStyle='#ad91ff'
 rocks.forEach(([u,v])=>{g.beginPath();g.arc(u,v,8,0,7);g.fill()})
 g.fillStyle='#8cecff';g.beginPath();g.moveTo(x,181);g.lineTo(x-11,204);g.lineTo(x+11,204);g.fill()
 if(!playing){g.font='16px sans-serif';g.fillStyle='white';g.textAlign='center';g.fillText(started?'Game over · Click to retry':'Click to start · Move with pointer or ← →',224,105)}
 status.textContent=score+' pts · Best '+(localStorage.bestStars||0)
 }
 function frame(){
 if(!w.hidden&&stack.at(-1)===w&&!document.hidden){
 x=Math.min(437,Math.max(11,x+dir*6))
 if(Math.random()<.058)rocks.push([8+432*Math.random(),-10])
 for(const r of rocks){
 r[1]+=3+score*.035
 if(Math.hypot(r[0]-x,r[1]-195)<17){playing=false;localStorage.bestStars=Math.max(score,localStorage.bestStars||0);clearInterval(id);break}
 }
 rocks=rocks.filter(r=>{if(r[1]>230){score++;return false}return true})
 draw()
 }
 }
 c.onpointermove=e=>x=Math.max(11,Math.min(437,(e.clientX-c.getBoundingClientRect().left)*448/c.clientWidth))
 c.onpointerdown=e=>{c.onpointermove(e);if(!playing){rocks=[];score=0;playing=started=true;id=setInterval(frame,17)}}
 function keys(e){
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return
   if(e.type==='keyup')dir=0
   else if(stack.at(-1)===w && popup.hidden)dir=e.key==='ArrowLeft'?-1:1
 }
 const resetDirection=()=>{dir=0}
 addEventListener('blur',resetDirection)
 addEventListener('keydown',keys);addEventListener('keyup',keys)
 w.cleanup=()=>{clearInterval(id);removeEventListener('keydown',keys);removeEventListener('keyup',keys);removeEventListener('blur',resetDirection)}
 draw()
 }
 stars.click()
}
