// Shared by all four classrooms. The existing canvas owns the stroke history.
window.zxTools=function({main,key,only,ink}){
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
 zxTheme.menu(tray)
 bar.prepend(tap,marker);bar.append(more,tray)
 function expand(v){tray.hidden=!v;more.setAttribute('aria-expanded',v)}
 more.onclick=()=>expand(tray.hidden)
 document.addEventListener('pointerdown',e=>{if(!tray.contains(e.target)&&e.target!==more)expand(false)},true)
 let enabled=false
 function sync(active,fluor){
  if(active)enabled=false
  tap.setAttribute('aria-pressed',enabled)
  marker.setAttribute('aria-pressed',fluor)
  main.classList.toggle('zxTap',enabled)
 }
 tap.onclick=()=>{ink(false);enabled=!enabled;sync(false,false)}
 marker.onclick=()=>ink(marker.getAttribute('aria-pressed')!=='true',false,true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){enabled=false;sync(false,false);expand(false)}})
 sync(false,false)
 const editable='input,textarea,select,[contenteditable]:not([contenteditable=false])'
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
 let gesture,scroll
 function touch(v){main.classList.toggle('zxTouch',v)}
 touch(navigator.maxTouchPoints>0)
 for(const name of ['selectstart','contextmenu','dragstart'])main.addEventListener(name,e=>{
  if(main.classList.contains('zxTouch')&&!e.target.closest(editable))e.preventDefault()
 },true)
 main.addEventListener('touchstart',()=>touch(true),{capture:true,passive:true})
 main.addEventListener('pointerdown',e=>{
  touch(e.pointerType!=='mouse')
  gesture=null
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
  if(gesture&&moved(e))gesture.drag=true
 },true)
 main.addEventListener('scroll',()=>gesture=null,true)
 main.addEventListener('pointercancel',()=>{gesture=scroll=null},true)
 main.addEventListener('pointerup',e=>{
  scroll=null
  if(!gesture||gesture.id!==e.pointerId)return
  const sel=getSelection()
  if(e.pointerType==='mouse'&&!sel.isCollapsed&&sel.rangeCount)mark(e,sel.getRangeAt(0))
  else if(!gesture.drag&&!moved(e)&&e.timeStamp-gesture.t<450)mark(e)
  gesture=null
 },true)
 main.addEventListener('click',e=>{
  if(enabled&&e.target.closest('.prop,.opt-btn,.opts button')){e.stopImmediatePropagation();e.preventDefault()}
 },true)
 return {sync,restore}
}
window.zxGoldBoxes=(root,op)=>{
 for(const el of root.querySelectorAll('.zxGold'))for(const a of el.getClientRects())
  if(a.width&&a.height)op('box',a.x,a.y,a.width,a.height,'#795721',4)
}
