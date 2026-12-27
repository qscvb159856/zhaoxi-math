
function createDesk({stage3d,quiz,state,ui,LESSONS}){
const id=v=>document.getElementById(v)
const [main,stage,plot,overlay,paper,slate,nib,pencil,rub,penOnly,sizes,colors,undoInk,modes,content]=
 'main stage gl overlay paper slate nib pencil rub penOnly sizes colors undoInk modes content'.split(' ').map(id)
const {min,max,hypot,abs}=Math,clamp=(x,l,h)=>min(h,max(l,x))
let page=null,hasLab=false,freeMode=false,zoomLab=1
const saved=new Map(),inkKey=()=>page+'-'+main.dataset.mode
function hasMarks(key){
 if(layers.has('highlight:'+key))return true
 const h=layers.get(key)||[]
 return h.slice(h.map(i=>!!i.clear).lastIndexOf(true)+1).some(i=>!i.erase)
}
const layers=window.zxInk,tone=zxPalette.themes.dark.pen
let writing=false,erasing=false,color=0,stroke=null
const visibilityButton=document.getElementById('visibilityInk')
function showInk(show){
 overlay.style.opacity=show?'1':'0'
 visibilityButton.textContent=show?'隐藏笔迹':'显示笔迹'
 visibilityButton.setAttribute('aria-pressed',String(!show))
 if(!show)toggleInk(false)
}
visibilityButton.onclick=()=>showInk(overlay.style.opacity==='0')
showInk(true)
const ctxInk=overlay.getContext('2d')
let onlyPen=/iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
try{const stored=localStorage.getItem(window.zxPrefix+'rev59.penOnly');if(stored!==null)onlyPen=stored==='1'}catch{}
let diameter=36
function selectRadius(d){
 diameter=d;nib.style.width=nib.style.height=d+'px'
 for(const b of sizes.children)b.setAttribute('aria-pressed',Number(b.dataset.size)===d)
}
for(const b of sizes.children)b.onclick=()=>selectRadius(Number(b.dataset.size))
selectRadius(36)
penOnly.setAttribute('aria-pressed',onlyPen)
penOnly.onclick=()=>{
 finishInk();onlyPen=!onlyPen;penOnly.setAttribute('aria-pressed',onlyPen)
 try{localStorage.setItem(window.zxPrefix+'rev59.penOnly',onlyPen?'1':'0')}catch{}
}
const accepted=e=>!onlyPen||e.pointerType==='pen'||e.pointerType==='mouse'
const atlas=window.atlas=window.zxAtlas({main,overlay,finishInk,repaint,paint:(s,c)=>trace(s,0,true,c),
 describe(){
  if(!page||!state.frame)return
  const {lesson:L,params:p}=state.frame,number=LESSONS.indexOf(L)+1||LESSONS.findIndex(l=>l.id===page)+1
  const stage=p.stage||0,t=L.steps?.find(s=>s.stage===stage)?.t||L.steps?.[stage]?.t||''
  const letter=t.match(/^([A-D])\s*项/)?.[1]
  let branch=letter||'主图'
  if(L.n){
   const choices=[...document.querySelectorAll('.switches button')]
   if(choices[p.tab])branch=choices[p.tab].textContent.trim()
   if([11,43].includes(number)&&stage>=1&&stage<=4)branch='ABCD'[stage-1]
  }else if(number===15&&stage>0&&stage<3)branch=['','I','II'][stage]
  else if(p.tab!=null&&L.tabs)branch='图 '+(p.tab+1)
  else if(p.demo!=null)branch=document.getElementById('example55')?.dataset.branch||(p.demo?'反例':'正例')
  return {page,number,stage,branch,mode:main.dataset.mode,legacy:inkKey(),rev:!!L.n}
 },
 readView(){
  const {theta,phi,radius,target}=stage3d.controls.state
  return {theta,phi,radius,target:target.toArray(),panX,panY,zoomLab,params:{...state.frame.params},lab:window.zxExperiment?.read()}
 },
 applyView(v){
  const s=stage3d.controls.state
  if(window.zxDraft.renderOnly||!viewLocked()){
   ;({panX,panY,zoomLab}=v)
   s.theta=s.tTheta=v.theta;s.phi=s.tPhi=v.phi;s.radius=s.tRadius=v.radius
   s.target.fromArray(v.target);s.tTarget.copy(s.target)
  }
  const {stage,progress,...params}=v.params
  if(stage===state.frame.params.stage&&progress!=null)params.progress=progress
  if(hasLab){const f=state.set(params);stage3d.renderFrame(f);ui.syncSliders(f);stage3d.controls.update();draw();window.zxRefreshPanel?.(f)}
 }})
let choosingGeometry=false;window.zxPickTool=t=>{dropStroke();choosingGeometry=t==="geo";try{toggleInk(!choosingGeometry,t==="erase",t==="marker")}finally{choosingGeometry=false}};let fluorescent=false
const zx=window.zxTools({main,key:()=>inkKey(),only:()=>onlyPen,ink:toggleInk,
 stopWriting(discard){
  if(stroke){lineInput.cancel();stroke=null;atlas.discard();repaint()}
  else finishInk()
  nib.hidden=true
 },
 resetView:()=>fingers.clear()
})
function buttonsInk(){
 zx.sync(writing,fluorescent,erasing)
 sizes.hidden=!erasing
 for(const [b,active] of [[pencil,writing&&!erasing&&!fluorescent],[rub,erasing]]){
  b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)
 }
 pencil.textContent=writing&&!erasing&&!fluorescent?'画笔':'画笔'
 rub.textContent=erasing?'橡皮':'橡皮'
 Array.from(colors.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===color&&!erasing))
 undoInk.disabled=!atlas.canUndo()
}
function toggleInk(active,erase=false,marker=false){dropStroke();if(!choosingGeometry)atlas.refreshUI(active?(erase?"erase":marker?"marker":"pen"):"pen");
 fluorescent=active&&marker
 finishInk();writing=active;erasing=active&&erase;nib.hidden=true
 if(active)showInk(true)
 overlay.style.pointerEvents=active?'auto':'none'
 overlay.style.cursor=erasing?'none':'crosshair'
 buttonsInk()
}
const inkBase=document.createElement('canvas')
function cacheBase(){
 if(inkBase.width!==overlay.width||inkBase.height!==overlay.height){
  inkBase.width=overlay.width;inkBase.height=overlay.height
 }
 const g=inkBase.getContext('2d')
 g.clearRect(0,0,inkBase.width,inkBase.height);g.drawImage(overlay,0,0)
}
function repaint(){
 const ratio=devicePixelRatio||1,w=Math.round(overlay.clientWidth*ratio),h=Math.round(overlay.clientHeight*ratio)
 if(!w||!h)return
 if(overlay.width!==w||overlay.height!==h){overlay.width=w;overlay.height=h}
 ctxInk.clearRect(0,0,w,h)
 atlas.render();if(stroke?.marker)cacheBase();if(stroke?.p.length)trace(stroke,0,true)
 buttonsInk()
}
// Draw only the newly sampled segment, joining at midpoints. Replay in original coordinates.
function trace(s,from,end,c=ctxInk){
 const p=s.p,n=p.length
 c.save();c.scale(c.canvas.width/s.w,c.canvas.height/s.h)
 if(s.clip){const [x,y,w,h]=s.clip;c.beginPath();c.rect(x*s.w,y*s.h,w*s.w,h*s.h);c.clip()}
 c.globalCompositeOperation=s.erase?'destination-out':'source-over'
 c.lineCap=c.lineJoin='round';c.lineWidth=s.erase?s.diameter:s.marker?24:3;c.fillStyle=c.strokeStyle=zxTheme.ink(s)
 const mid=i=>[(p[i][0]+p[i-1][0])/2,(p[i][1]+p[i-1][1])/2]
 if(s.marker&&!zxTheme.light)c.globalAlpha=.39
 if(!from&&(!s.marker||n===1)){c.beginPath();c.arc(...p[0],c.lineWidth/2,0,Math.PI*2);c.fill()}
 c.beginPath();c.moveTo(...(from>1?mid(from-1):p[0]))
 for(let i=Math.max(1,from);i<n;i++)c.quadraticCurveTo(...p[i-1],...mid(i))
 if(end&&n>1)c.quadraticCurveTo(...p[n-1],...p[n-1])
 c.stroke();c.restore()
}
let rawLine,hideLine
function dropStroke(){
 lineInput.cancel();rawLine=null
 if(stroke){stroke=null;atlas.discard();repaint()}
 nib.hidden=true
}
function convertLine(points,s){
 const r=overlay.getBoundingClientRect()
 return points.map(([x,y])=>[(x-r.left)*s.w/r.width,(y-r.top)*s.h/r.height])
}
const lineInput=zxGeoUI.straight({tool:()=>stroke?.erase?'erase':stroke?.marker?'marker':'pen',enabled:()=>window.zxLineEnabled!==false,
 onHold:zxGeoUI.holdRing(main),
 onPreview(points){
  if(!stroke||!points)return
  rawLine??=stroke.p.map(p=>p.slice())
  stroke.p=convertLine(points,stroke);repaint()
 }})
addEventListener('zxlinechange',dropStroke)
addEventListener('blur',dropStroke)
addEventListener('pagehide',dropStroke)
document.addEventListener('visibilitychange',()=>{if(document.hidden)dropStroke()})
function finishLine(e,s){
 const result=lineInput.end([e.clientX,e.clientY])
 if(result&&rawLine){
  s.p=convertLine(result.line,s)
  const raw=rawLine
  queueMicrotask(()=>{hideLine=zxGeoUI.offerRestore(main,atlas.restoreLast(raw),()=>zx.palmBlocked())})
 }
 rawLine=null
}

function finishInk(){lineInput.cancel();rawLine=null;
 if(stroke){if(!stroke.marker)trace(stroke,stroke.p.length,true);const done=stroke;stroke=null;atlas.commit(done);buttonsInk()}
 nib.hidden=true
}
function clearInk(){document.getElementById("wipe").onclick()}
for(const el of [paper,overlay,slate]){
 function sample(e,end=false){
  if(!accepted(e)||!stroke||stroke.id!==e.pointerId||stroke.el!==el)return
  const r=overlay.getBoundingClientRect(),s=stroke,p=s.p,start=p.length
  const samples=e.getCoalescedEvents?.()||[]
  for(const v of [...samples,e]){
   const x=(v.clientX-r.left)*s.w/r.width,y=(v.clientY-r.top)*s.h/r.height
   const last=p[p.length-1]
   if(!last||Math.hypot(x-last[0],y-last[1])>.42)p.push([x,y])
  }
  if(s.erase){nib.hidden=false;nib.style.left=e.clientX-r.left+'px';nib.style.top=e.clientY-r.top+'px'}
  for(const v of [...samples,e])lineInput.move([v.clientX,v.clientY]);if(end)finishLine(e,s);if(s.marker){if(!start)cacheBase();ctxInk.clearRect(0,0,overlay.width,overlay.height);ctxInk.drawImage(inkBase,0,0);trace(s,0,true)}else if(p.length>start||end)trace(s,start,end)
  if(end){const done=stroke;stroke=null;atlas.commit(done);buttonsInk();nib.hidden=true}
 }
 el.onpointerdown=e=>{
  if(!accepted(e))return
  if(main.classList.contains("zxTap")||!e.isPrimary||e.button!==0||stroke)return
  if(overlay.style.opacity==="0")showInk(true);e.preventDefault();el.setPointerCapture(e.pointerId)
  atlas.sync();if(!atlas.begin())return
  stroke={el,diameter,id:e.pointerId,w:overlay.clientWidth,h:overlay.clientHeight,p:[],erase:erasing,marker:fluorescent,slot:color,c:fluorescent?"#ffbf38":tone[color]}
  hideLine?.();rawLine=null;lineInput.begin([e.clientX,e.clientY]);sample(e);buttonsInk()
 }
 el.onpointermove=e=>{
  if(erasing&&accepted(e)&&!stroke&&el===overlay){
   const r=overlay.getBoundingClientRect();nib.hidden=false;nib.style.left=e.clientX-r.left+'px';nib.style.top=e.clientY-r.top+'px'
  }
  sample(e)
 }
 el.onpointerleave=()=>{if(!stroke)nib.hidden=true}
 el.onpointerup=e=>sample(e,true)
 el.onlostpointercapture=el.onpointercancel=e=>{if(stroke?.id===e.pointerId)dropStroke()}
 el.oncontextmenu=e=>e.preventDefault()
}

tone.forEach((t,i)=>{
 const b=document.createElement('button')
 b.style.setProperty('--tone',t);b.title=['琥珀金','薄荷青','珊瑚红','柔雪白','蓝笔'][i]
 const original=b.title
 const update=()=>{
  b.style.setProperty('--tone',zxTheme.p.pen[i])
  b.title=zxTheme.light?['焦糖橙','孔雀绿','胭脂红','深墨蓝','蓝笔'][i]:original
  b.setAttribute('aria-label',b.title)
 }
 update();zxTheme.listen(update)
 b.onclick=()=>{color=i;toggleInk(true)}
 colors.append(b)
})
pencil.onclick=()=>toggleInk(!writing||erasing||fluorescent)
rub.onclick=()=>toggleInk(!erasing,true)
undoInk.onclick=()=>{finishInk();layers.get(inkKey())?.pop();window.zxSave();repaint()}
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleInk(false)})

let panX=0,panY=0
const lensBar=document.createElement('div')
lensBar.id='lens'
lensBar.innerHTML='<button aria-label="缩小">−</button><input aria-label="图形缩放百分比" type="range" min="30" max="300" value="100"><button aria-label="放大">＋</button><output>100%</output><button title="缩放复位" aria-label="缩放复位">⟲</button>'
id('hud-topright').append(lensBar)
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
 for(const el of [smaller,magnify,larger,homeLens,...document.querySelectorAll('#btn-spin,#rot-range,#rot-toggle,#rot-mob-pill,#btn-reset,.vsw')])el.disabled=locked
 stage3d.setViewLocked(locked)
 id('rot-ctrl')?.classList.toggle('view-frozen',locked)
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

id('wipe').onclick=clearInk
function draw(resizing=false){
 syncCamera()
 const w=plot.clientWidth,h=plot.clientHeight
 if(!w||!h)return
 const c=stage3d.camera
 c.setViewOffset(w,h,w*(.5-(.5+panX)/zoomLab),h*(.5-(.5+panY)/zoomLab),w/zoomLab,h/zoomLab)
 if(hasLab&&resizing!==true)stage3d.capture()
}
function position(e){
 const r=plot.getBoundingClientRect()
 return {x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2}
}
function onGraph(e){
 if(!hasLab||freeMode||![plot,overlay].includes(e.target))return false
 const p=position(e)
 return abs(p.x)<=plot.clientWidth/2&&abs(p.y)<=plot.clientHeight/2
}
main.addEventListener('wheel',e=>{
 if(!onGraph(e))return
 e.preventDefault();e.stopPropagation()
 const p=position(e)
 lensMove(zoomLab*Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-200,200)*.0016),p.x,p.y)
},{capture:true,passive:false})
// OrbitControls retains single pointer rotation; the second touch transfers to our viewport.
const fingers=new Map()
function pair(){
 const [a,b]=fingers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(1,hypot(a.x-b.x,a.y-b.y))}
}
for(const name of ['touchstart','touchmove','touchend'])plot.addEventListener(name,e=>e.stopImmediatePropagation(),{capture:true,passive:true})
main.addEventListener('pointerdown',e=>{
 if(viewLocked()){if(e.target===plot){e.preventDefault();e.stopPropagation()}return}
 if(!onGraph(e)||stroke||writing&&!(onlyPen&&e.pointerType==='touch'))return
 if(fingers.size>=2){e.stopPropagation();return}
 const p=position(e)
 p.pan=e.shiftKey||e.button===2
 fingers.set(e.pointerId,p)
 if(p.pan||fingers.size>1||writing){
  e.stopPropagation();e.preventDefault();e.target.setPointerCapture(e.pointerId)
  if(fingers.size===2)for(const q of fingers.values())q.pinched=true
 }
},true)
main.addEventListener('pointermove',e=>{
 if(viewLocked()){if(e.target===plot)e.stopPropagation();return}
 const a=fingers.get(e.pointerId)
 if(!a)return
 const p=position(e),prev=fingers.size===2&&pair()
 Object.assign(a,{x:p.x,y:p.y,x0:a.x,y0:a.y})
 if(prev){
  const now=pair()
  lensMove(zoomLab*now.d/prev.d,prev.x,prev.y,now.x-prev.x,now.y-prev.y)
 }else if(a.pan)lensMove(zoomLab,0,0,a.x-a.x0,a.y-a.y0)
 else if(!a.pinched&&!writing)return
 e.stopPropagation()
},true)
for(const name of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(name,e=>fingers.delete(e.pointerId),true)
window.addEventListener('blur',()=>fingers.clear())
id('btn-reset').addEventListener('click',()=>homeLens.click())
document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r'&&!id('pdfBox').open)homeLens.click()})
const pdf=handout({id,stage3d,quiz,LESSONS,hasMarks,inkKey,finishInk})
function setMode(mode,remember=true){
 if(remember){finishInk();void 0}
 freeMode=mode==='black';main.dataset.mode=mode;zx.restore()
 for(const b of modes.children)b.setAttribute('aria-pressed',b.dataset.mode===mode)
 toggleInk((mode==='note'||mode==='black')&&(remember||(window.zxDraft.renderOnly?null:saved.get(page))?.inkActive!==false))
 if(remember){atlas.sync();stage3d.resize();draw();repaint()}
}
for(const b of modes.children)b.onclick=()=>setMode(b.dataset.mode)
function leave(){if(page){finishInk();atlas.persist();atlas.snapshot()}
 if(!page)return
 finishInk();fingers.clear()
 void 0
 const s=stage3d.controls.state
 saved.set(page,{inkActive:writing,zoomLab,panX,panY,mode:main.dataset.mode,params:{...state.frame.params},theta:s.theta,phi:s.phi,radius:s.radius,target:s.target.clone(),scroll:content.scrollTop,step:ui.getActiveStepIdx(),all:!!content.querySelector('.sollist.all'),shown:[...content.querySelectorAll('.solstep.revealed')].map(e=>+e.dataset.k)})
 stage3d.setViewLocked(false);stage3d.camera.clearViewOffset()
}
function enter(f){
 page=f.lesson.id
 hasLab=f.kind!=='quiz'&&!main.classList.contains('wide')
 const v=(window.zxDraft.renderOnly?null:saved.get(page))
 if(f.lesson.extra&&v){v.shown=[];v.all=false;v.step=0;if(v.params.stage&&!viewLocked()&&!layers.get(page)?.length){v.params={...f.params};v.scroll=0};v.params.stage=0}
 zoomLab=v?.zoomLab??1;panX=v?.panX??0;panY=v?.panY??0
 setMode(v?.mode||'guide',false)
 for(const k of v?.shown||[])ui.syncSteps(v.step,k)
 if(v)ui.syncSteps(v.step,null);if(v?.all){content.querySelector(".sollist")?.classList.add("all");const b=content.querySelector(".sbtn.toggle");if(b){b.classList.add("on");b.textContent="收起全部"}}
 return v?state.set(v.params):f
}
function restore(){
 syncLock()
 const v=(window.zxDraft.renderOnly?null:saved.get(page))
 stage3d.resize()
 if(v){
  const s=stage3d.controls.state
  s.theta=s.tTheta=v.theta;s.phi=s.tPhi=v.phi
  if(viewLocked()){s.radius=s.tRadius=v.radius;s.target.copy(v.target);s.tTarget.copy(v.target)}
  stage3d.controls.update();content.scrollTop=v.scroll
 }
 draw();repaint()
}

 window.zxResizeGraph=()=>{if(page){draw(true);stage3d.resize()}}
 new ResizeObserver(()=>{if(!document.documentElement.hasAttribute('data-zx-live-resize'))window.zxResizeGraph()}).observe(stage)
new ResizeObserver(repaint).observe(overlay)
return {leave,enter,restore,viewLocked,get lens(){return [zoomLab,panX,panY]},get marks(){return hasMarks(inkKey())}}
}