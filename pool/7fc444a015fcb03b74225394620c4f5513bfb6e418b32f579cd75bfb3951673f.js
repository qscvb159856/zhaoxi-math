// Guard only classroom controls and writing surfaces. Shadow-local events do
// not necessarily cross their host, so the notebook registers its root too.
window.zxGuardInput=function(root){
 let keyboardMenu=false
 root.addEventListener('keydown',e=>{
  keyboardMenu=e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'
  if(keyboardMenu)setTimeout(()=>keyboardMenu=false,500)
 },true)
 for(const type of ['selectstart','contextmenu','dragstart'])root.addEventListener(type,e=>{
  const path=e.composedPath(),inside=selector=>path.some(el=>el.matches?.(selector))
  if(inside('input,textarea,select,option,a[href],[contenteditable]:not([contenteditable=false]),[data-zx-copy],#results')||path.some(el=>el.isContentEditable))return
  if(type==='contextmenu'&&keyboardMenu)return
  if(type==='selectstart'&&inside('main.zxTap:not([data-zx-touch])')&&inside('#content,#sheet,#board,article,#quizbox'))return
  // Only the notebook registers a shadow root. Non-composed events end there.
  if(root!==document||inside('main,.shell,body>header,body>footer,.zxDock,#pens,#zxTray,#zxNotebook,#zxDisplay,#zxResume,#track,#toast,#menu,#lightbox,[data-zx-surface]'))e.preventDefault()
 },true)
}
window.zxGuardInput(document)

// Shared by all five classrooms. The existing canvas owns the stroke history.
window.zxTools=function({main,key,only,ink,stopWriting,resetView}){
 const by=id=>document.getElementById(id)
 const bar=by('pens'),overlay=by('overlay')
 const button=(id,text)=>{
  const b=document.createElement('button')
  b.type='button';b.id=id;b.textContent=text;return b
 }
 const tap=by('btn-hl')||button('btn-hl','高亮'),marker=button('marker','荧光笔')
 tap.title='轻点句段或公式，鼠标可拖选文字。再点取消'
 const more=button('moreInk','更多 ▴'),tray=document.createElement('div')
 tray.id='zxTray';tray.hidden=true
 for(const id of ['colors','sizes','wipe','visibilityInk'])tray.append(by(id))
 const label=document.createElement('label'),snap=document.createElement('input')
 snap.type='checkbox';snap.id='zxLineToggle';snap.checked=true
 snap.onchange=()=>zxLineToggle(snap.checked)
 label.append(snap,'按住拉直');tray.append(label)
 zxTheme.menu(tray)
 bar.prepend(tap,marker);bar.append(more,tray)
 function placeTray(){
  if(tray.hidden||!tray.getClientRects().length)return
  const view=window.visualViewport,style=getComputedStyle(tray)
  const inset=side=>parseFloat(style.getPropertyValue('--safe-'+side))||0
  const l=(view?.offsetLeft||0)+8+inset('left'),t=(view?.offsetTop||0)+8+inset('top')
  const r=(view?.offsetLeft||0)+(view?.width||innerWidth)-8-inset('right')
  const bottom=(view?.offsetTop||0)+(view?.height||innerHeight)-8-inset('bottom')
  const anchor=more.getBoundingClientRect()
  tray.style.maxWidth=Math.max(0,r-l)+'px'
  const up=anchor.top-t>bottom-anchor.bottom
  tray.style.maxHeight=Math.max(88,(up?anchor.top-t:bottom-anchor.bottom)-8)+'px'
  const box=tray.getBoundingClientRect()
  tray.style.left=Math.max(l,Math.min(anchor.right-box.width,r-box.width))+'px'
  tray.style.top=Math.max(t,Math.min(up?anchor.top-box.height-8:anchor.bottom+8,bottom-box.height))+'px'
 }
 function expand(v){
  tray.hidden=!v;more.setAttribute('aria-expanded',v)
  if(v)placeTray()
 }
 const layout=new ResizeObserver(placeTray)
 layout.observe(tray);layout.observe(bar)
 for(const ev of ['scroll','resize']){
  window.addEventListener(ev,placeTray,true)
  window.visualViewport?.addEventListener(ev,placeTray)
 }
 document.addEventListener('fullscreenchange',placeTray)

 more.onclick=()=>expand(tray.hidden)
 document.addEventListener('pointerdown',e=>{if(!tray.contains(e.target)&&e.target!==more)expand(false)},true)
 let enabled=false
 function sync(active,fluor,erase){
  if(active)enabled=false
  if(arguments.length===3){
   const id=!active?'':erase?'rub':fluor?'marker':'pencil'
   if(main.dataset.zxTool!==id){
    main.dataset.zxTool=id
    main.dispatchEvent(new Event('zxtool'))
   }
  }
  tap.setAttribute('aria-pressed',enabled)
  if(arguments.length===3)marker.setAttribute('aria-pressed',fluor)
  main.classList.toggle('zxTap',enabled)
 }
 tap.onclick=()=>{ink(false);enabled=!enabled;sync(false,false)}
 marker.onclick=()=>ink(marker.getAttribute('aria-pressed')!=='true',false,true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){enabled=false;sync(false,false);expand(false)}})
 sync(false,false)
 const editable='.zxGUi,.zxGRestore,input,textarea,select,[contenteditable]:not([contenteditable=false])'
 const roots='#content,#sheet,#board,article,#quizbox,#read,#cue,#live,#hud-telemetry'
 const atom='.prop,.katex,m'
 const ignored='svg:not(.katex svg),script,style,#lens,.sliders,.solstepbar,.steps-head,.q-actions,.q-feedback'
 const data=window.zxInk
 const storageKey=k=>'highlight:'+k
 const marks=()=>window.atlas?.marks()||[]
 window.zxRestore=restore
 // Index only semantic content. Never split a formula or a property button.
 function units(){
  const out=[],counts=new Map()
  function visit(n){
   if(n.nodeType===1){
    if(n.matches(editable+','+ignored)||n.matches('button:not(.prop,.opt-btn,.opts button)'))return
    if(!n.matches(atom)){for(const child of n.childNodes)visit(child);return}
   }else if(n.nodeType!==3||!n.data.trim())return
   const text=n.textContent,i=counts.get(text)||0
   counts.set(text,i+1);out.push({n,text,i})
  }
  for(const root of main.querySelectorAll(roots))if(!root.parentElement.closest(roots))visit(root)
  return out
 }
 function observe(){observer.observe(main,{childList:true,subtree:true})}
 function restore(){
  observer.disconnect()
  try{
   const parents=new Set()
   for(const el of main.querySelectorAll('.zxGold')){
    if(el.localName==='mark'){parents.add(el.parentNode);el.replaceWith(el.textContent)}
    else el.classList.remove('zxGold')
   }
   for(const p of parents)p.normalize()
   const list=marks()
   if(!list.length)return
   for(const {n,text,i} of units()){
    for(const item of list.filter(a=>a.text===text&&a.i===i).sort((a,b)=>b.start-a.start)){
     let el=n
     if(n.nodeType===3){
      const range=new Range()
      range.setStart(n,item.start);range.setEnd(n,item.end)
      el=document.createElement('mark');range.surroundContents(el)
     }
     el.classList.add('zxGold');el.dataset.zx=item.group
    }
   }
  }finally{observe()}
 }
 const observer=new MutationObserver(records=>{
  if(records.some(r=>r.target.closest?.(roots)||[...r.addedNodes].some(n=>n.matches?.(roots)))&&marks().length)restore()
 })
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',restore,{once:true})
 else restore()
 function save(list){
  window.atlas.setMarks(list);restore()
 }
 function hit(r,e){
  return [...r.getClientRects()].some(a=>e.clientX>=a.left-1&&e.clientX<=a.right+1&&e.clientY>=a.top-2&&e.clientY<=a.bottom+2)
 }
 function mark(e,selection){
  const list=marks(),old=e.target.closest('.zxGold')
  if(!selection&&old)return save(list.filter(a=>a.group!==old.dataset.zx))
  const legacy=e.target.closest('.hl.man')
  if(!selection&&legacy){legacy.dispatchEvent(new CustomEvent('zxunmark',{bubbles:true}));return}
  // Recover original offsets even if earlier word selections split a text node.
  const group=Date.now().toString(36),add=[]
  const parts=new Map()
  for(const {n,text} of units()){
   let start=0,end=text.length
   if(selection){
    if(!selection.intersectsNode(n))continue
    if(selection.startContainer===n)start=selection.startOffset
    if(selection.endContainer===n)end=selection.endOffset
   }else if(n.nodeType===1){
    if(!n.contains(e.target)&&!hit(n,e))continue
   }else{
    const range=new Range()
    const part=[...text.matchAll(/[^。！？；\n]+[。！？；]?/g)].find(m=>{
     range.setStart(n,m.index);range.setEnd(n,m.index+m[0].length);return hit(range,e)
    })
    if(!part)continue
    start=part.index;end=start+part[0].length
   }
   if(end>start)parts.set(n,{start,end})
   if(!selection)break
  }
  if(!parts.size)return
  // A prose sentence may contain inline math. Tapping the math itself
  // still selects only the formula. Stop at punctuation or block boundaries.
  if(!selection){
   const [[node,bounds]]=parts
   if(node.nodeType===3){
    for(const forward of [false,true]){
     let current=node
     if(forward?bounds.end<node.length||/[。！？；]$/.test(node.data):bounds.start>0)continue
     while(current=forward?current.nextSibling:current.previousSibling){
      if(current.nodeType===1&&current.matches('.katex:not(.zxGold),m:not(.zxGold)')){
       parts.set(current,{start:0,end:current.textContent.length})
      }else if(current.nodeType===3){
       const text=current.data,delimiters=[...text.matchAll(/[。！？；\n]/g)]
       const start=!forward&&delimiters.length?delimiters.at(-1).index+1:0
       const end=forward&&delimiters.length?delimiters[0].index+1:text.length
       if(end>start&&text.trim())parts.set(current,{start,end})
       if(delimiters.length)break
      }else break
     }
    }
   }
  }
  getSelection().removeAllRanges()
  // Map split nodes back to their original siblings before normalizing.
  observer.disconnect()
  for(const el of main.querySelectorAll('mark.zxGold')){
   if(el.previousSibling?.nodeType===3&&!el.previousSibling.length)el.previousSibling.remove()
   el.replaceWith(...el.childNodes)
  }
  const offsets=new Map()
  for(const [n,range] of parts){
   let head=n,offset=0
   if(n.nodeType===3)while(head.previousSibling?.nodeType===3){head=head.previousSibling;offset+=head.length}
   if(!offsets.has(head))offsets.set(head,[])
   offsets.get(head).push({start:offset+range.start,end:offset+range.end})
  }
  for(const root of main.querySelectorAll(roots))root.normalize()
  for(const {n,text,i} of units())for(const {start,end} of offsets.get(n)||[]){
   if(!list.some(a=>a.text===text&&a.i===i&&a.start<end&&a.end>start))add.push({text,i,start,end,group,fixed:!n.parentElement.closest('#board,.sollist,.steps,.steps-card,#read,#cue,#live,#hud-telemetry,#quizbox')})
  }
  save(list.concat(add))
 }
 let gesture,scroll,stylus,palmUntil=0
 const contacts=new Map(),palms=new Set(),touches=new Set()
 let exit
 const exitButton=el=>{
  const b=el?.closest?.('[data-zx-exit]')
  return b&&main.dataset.zxTool&&b.dataset.zxExit===main.dataset.zxTool?b:null
 }
 // A prevented touch can still yield a compatibility click on a toolbar.
 window.addEventListener('click',e=>{
  if((e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)&&(stylus!=null||performance.now()<palmUntil||palms.has(e.pointerId))&&e.target.closest?.('.zxDock,#pens,body>header,body>footer')){
   palms.delete(e.pointerId);e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 window.addEventListener('pointerover',e=>document.documentElement.toggleAttribute('data-zx-mouse',e.pointerType==='mouse'),true)
 // Touch state only controls the optional mouse range highlighter.
 const touch=v=>main.toggleAttribute('data-zx-touch',v)
 touch(navigator.maxTouchPoints>0)
 function releaseTouch(){
  for(const [id,{target}] of contacts){
   if(target.hasPointerCapture(id))target.releasePointerCapture(id)
  }
  contacts.clear();gesture=scroll=null;resetView()
 }
 function interrupt(){
  stopWriting(false);releaseTouch();touches.clear();exit=null;stylus=null;palmUntil=performance.now()+320
 }
 for(const name of ['blur','pagehide'])window.addEventListener(name,interrupt)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()})
 window.addEventListener('pointerdown',e=>{
  touch(e.pointerType!=='mouse')
  if(e.target.closest?.('.zgSplit'))return
  const id=e.pointerId,prior=touches.size
  document.documentElement.toggleAttribute('data-zx-mouse',e.pointerType==='mouse')
  exit=null;palms.delete(id)
  if(e.pointerType==='touch')touches.add(id)
  if(e.pointerType==='touch'&&(stylus!=null||performance.now()<palmUntil)&&(main.contains(e.target)||e.target.closest?.(".zxDock"))){
   const b=exitButton(e.target)
   if(stylus==null&&!prior&&e.isPrimary&&e.button===0&&b)
    exit={id,b,x:e.clientX,y:e.clientY,t:e.timeStamp,tool:main.dataset.zxTool}
   palms.add(id);e.preventDefault();e.stopImmediatePropagation();return
  }
  if(!main.contains(e.target)||e.target.closest(editable))return
  if(e.pointerType==='pen'&&e.button===0){
   for(const touchId of touches)palms.add(touchId)
   const first=contacts.values().next().value
   if(first){
    stopWriting(first.surface&&performance.now()-first.time<180)
    releaseTouch()
   }
   stylus=id
  }else if(e.pointerType==='touch'){
   // A second touch cancels provisional finger ink without trapping pan or zoom.
   if([...contacts.values()].some(c=>c.surface))stopWriting(true)
   contacts.set(id,{target:e.target,time:performance.now(),surface:e.target.matches('#overlay,#paper,#slate')})
  }
 },true)
 for(const type of ['pointermove','pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,e=>{
  if(type==='pointerup'||type==='pointercancel')touches.delete(e.pointerId)
  if(palms.has(e.pointerId)){
   // Keep the id through compatibility click without accumulating old contacts.
   if(type==='pointerup'||type==='pointercancel'){
    const id=e.pointerId
    setTimeout(()=>{if(!touches.has(id))palms.delete(id)},1200)
   }
   if(exit?.id===e.pointerId){
    const {x,y,b,t,tool}=exit
    if(type==='pointercancel'||type==='lostpointercapture'||Math.hypot(e.clientX-x,e.clientY-y)>7||e.timeStamp-t>350)exit=null
    if(type==='pointerup'){
     if(exit&&stylus==null&&!touches.size&&tool===main.dataset.zxTool&&exitButton(document.elementFromPoint(e.clientX,e.clientY))===b)ink(false)
     exit=null
    }
   }
   e.stopImmediatePropagation();return
  }
  if(type==='pointermove')return
  if(e.pointerId===stylus){stylus=null;palmUntil=performance.now()+320}
  contacts.delete(e.pointerId)
  if(scroll?.id===e.pointerId)scroll=null
  if(type!=='pointerup'&&gesture?.id===e.pointerId)gesture=null
 },true)
 main.addEventListener('touchstart',()=>touch(true),{capture:true,passive:true})

 main.addEventListener('pointerdown',e=>{
  gesture=null
  if(e.target.closest?.('.zgSplit'))return
  if(!e.isPrimary||e.button!==0||e.target.closest(editable))return
  if(e.target===overlay&&only()&&e.pointerType==='touch'){
   const el=[...main.querySelectorAll('#sheet,#board,#content,#quizbox,section')].find(el=>el.scrollHeight>el.clientHeight&&hit(el,e))
   if(el){scroll={el,y:e.clientY,id:e.pointerId};overlay.setPointerCapture(e.pointerId);e.stopImmediatePropagation()}
  }
  if(!enabled||!e.target.closest(roots)||only()&&e.pointerType==='touch')return
  gesture={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}
 },true)
 const moved=e=>Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8
 main.addEventListener('pointermove',e=>{
  if(scroll?.id===e.pointerId){scroll.el.scrollTop+=scroll.y-e.clientY;scroll.y=e.clientY}
  if(gesture?.id===e.pointerId&&moved(e))gesture.drag=true
 },true)
 main.addEventListener('scroll',()=>gesture=null,true)
 main.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  const sel=getSelection()
  if(e.pointerType==='mouse'&&!sel.isCollapsed&&sel.rangeCount)mark(e,sel.getRangeAt(0))
  else if(!gesture.drag&&!moved(e)&&e.timeStamp-gesture.t<450)mark(e)
  gesture=null
 },true)
 main.addEventListener('click',e=>{
  if(enabled&&e.target.closest('.prop,.opt-btn,.opts button')){e.stopImmediatePropagation();e.preventDefault()}
 },true)
 window.zxPalmBlocked=()=>stylus!=null||performance.now()<palmUntil
 return {sync,restore,palmBlocked:window.zxPalmBlocked}
}
window.zxGoldBoxes=(root,op)=>{
 for(const el of root.querySelectorAll('.zxGold'))for(const a of el.getClientRects())
  if(a.width&&a.height)op('box',a.x,a.y,a.width,a.height,'#795721',4)
}