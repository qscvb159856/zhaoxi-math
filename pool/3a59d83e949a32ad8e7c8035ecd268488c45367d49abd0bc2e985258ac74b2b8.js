let panX=0,panY=0
const lensBar=document.createElement('div')
lensBar.id='lens'
lensBar.innerHTML='<button aria-label="缩小">−</button><input aria-label="图形缩放百分比" type="range" min="30" max="300" value="100"><button aria-label="放大">＋</button><output>100%</output><button title="缩放复位" aria-label="缩放复位">⟲</button>'
stage.append(lensBar)
const [smaller,magnify,larger,percent,homeLens]=lensBar.children

const lockedViews=new Set()
const viewLocked=()=>lockedViews.has(page)
const lockButton=document.createElement('button')
lockButton.id='viewLock'
lockButton.type='button'
lockButton.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M12 14v3M8 10V7a4 4 0 0 1 8 0"/><path class="shackle" d="M16 7v3"/></svg>'
lensBar.append(lockButton)
function syncLock(){
 const locked=viewLocked()
 lensBar.classList.toggle('locked',locked)
 lockButton.title=locked?'解锁视角':'锁定视角'
 lockButton.setAttribute('aria-label',lockButton.title)
 lockButton.setAttribute('aria-pressed',String(locked))
 for(const el of [smaller,magnify,larger,homeLens,...document.querySelectorAll('#tools button[onclick="view();draw()"],#tools button[onclick="stop();initLab();draw()"],button[onclick="resetPage()"]')])el.disabled=locked
 
}
lockButton.onclick=()=>{
 fingers.clear()
 if(viewLocked())lockedViews.delete(page)
 else lockedViews.add(page)
 syncLock()
}
function syncCamera(){
 const value=Math.round(100*zoomLab)
 if(percent.textContent!==value+'%'){percent.textContent=value+'%';magnify.value=value}
}
function lensMove(z,X=0,Y=0,dx=0,dy=0){
 if(viewLocked()||stroke||!plot.clientWidth)return
 const nextZoom=clamp(z,.3,3),r=nextZoom/zoomLab
 panX=clamp(panX*r+(X*(1-r)+dx)/plot.clientWidth,-nextZoom*.48,nextZoom*.48)
 panY=clamp(panY*r+(Y*(1-r)+dy)/plot.clientHeight,-nextZoom*.48,nextZoom*.48)
 zoomLab=nextZoom;draw()
}
smaller.onclick=()=>lensMove(zoomLab-.1)
larger.onclick=()=>lensMove(zoomLab+.1)
magnify.oninput=()=>lensMove(+magnify.value/100)
homeLens.onclick=()=>{if(viewLocked())return;panX=panY=0;lensMove(1)}
function localPoint(e){
 const r=plot.getBoundingClientRect()
 return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
}
main.addEventListener('wheel',e=>{
 if(!hasLab||freeMode||!plot.clientWidth||e.target.closest('#lens'))return
 const p=localPoint(e)
 if(abs(p.x)>plot.clientWidth/2||abs(p.y)>plot.clientHeight/2)return
 e.preventDefault();lensMove(zoomLab*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.0016),p.x,p.y)
},{passive:false})
const fingers=new Map()
function pair(){
 const [a,b]=fingers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(1,hypot(a.x-b.x,a.y-b.y))}
}
main.addEventListener('pointerdown',e=>{
 if(viewLocked()){if(e.target===plot){e.preventDefault();e.stopPropagation()}return}
 if(onlyPen&&writing&&e.pointerType==='touch')return; if(e.target!==plot&&!(e.target===overlay&&e.pointerType==='touch'&&onlyPen))return
 const p=localPoint(e)
 if(stroke||!plot.clientWidth||abs(p.x)>plot.clientWidth/2||abs(p.y)>plot.clientHeight/2||fingers.size>=2)return
 fingers.set(e.pointerId,p);e.target.setPointerCapture(e.pointerId)
},true)
main.addEventListener('pointermove',e=>{
 if(viewLocked()){if(e.target===plot)e.stopPropagation();return}
 const old=fingers.get(e.pointerId)
 if(!old)return
 const p=localPoint(e),prevPair=fingers.size===2&&pair()
 fingers.set(e.pointerId,p)
 if(prevPair){
  const now=pair()
  lensMove(zoomLab*now.d/prevPair.d,prevPair.x,prevPair.y,now.x-prevPair.x,now.y-prevPair.y)
  for(const q of fingers.values())q.pinched=true
 }else if(old.pinched)p.pinched=true
 else if(e.shiftKey)lensMove(zoomLab,0,0,p.x-old.x,p.y-old.y)
 else if(!writing){
  touched=true
  moveFigure({movementX:p.x-old.x,movementY:p.y-old.y},(p.x-panX*plot.clientWidth)/scale+300,(p.y-panY*plot.clientHeight)/scale+205)
 }
},true)
for(const name of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(name,e=>fingers.delete(e.pointerId),true)
window.addEventListener('blur',()=>fingers.clear())