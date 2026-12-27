const keys={4:'BC',6:'ABD',20:'A',22:'D',24:'A',26:'D',30:'A',32:'A',37:'A',38:'C',39:'C',40:'C',41:'A',44:'C'}
function quiz(){
 const ans=keys[page],multi=ans?.length>1
 const opts=[...sheet.querySelectorAll('.opts button')]
 grade.hidden=!opts.length
 if(!opts.length)return
 if(!ans)throw Error('缺少答案 '+page)
 tag.textContent=multi?'多选题':'单选题'
 let done=false
 function paint(){
 let picked='',wrong=false
 opts.forEach((b,i)=>{
 const c='ABCD'[i],s=b.classList.contains('on'),ok=ans.includes(c)
 if(s){picked+=c;if(!ok)wrong=true}
 b.setAttribute('aria-pressed',s)
 b.disabled=done
 b.dataset.mark=!done?'':s?ok?'✓':'×':ok?multi?'漏选':'正确':''
 b.dataset.state=!done?'':s?ok?'yes':'no':ok?multi?'miss':'yes':''
 })
 check.disabled=!picked;check.textContent=done?'重做':'提交检查'
 verdict.textContent=done?(picked===ans?'✓ 正确':wrong?'× 错选 · 正解':'△ 漏选 · 正解')+' '+ans:''
 verdict.style.color=picked===ans?mint:wrong?red:gold
 }
 opts.forEach(b=>b.onclick=()=>{
 if(done)return
 if(!multi)opts.forEach(o=>{if(o!==b)o.classList.remove('on')})
 b.classList.toggle('on');paint()
 })
 check.onclick=()=>{if(done)opts.forEach(b=>b.classList.remove('on'));done=!done;paint()}
 paint()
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
try{const stored=localStorage.getItem(window.zxPrefix+'sine.penOnly');if(stored!==null)onlyPen=stored==='1'}catch{}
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
 try{localStorage.setItem(window.zxPrefix+'sine.penOnly',onlyPen?'1':'0')}catch{}
}
const accepted=e=>!onlyPen||e.pointerType==='pen'||e.pointerType==='mouse'
const atlas=window.atlas=window.zxAtlas({main,overlay,finishInk,repaint,paint:(s,c)=>trace(s,0,true,c),
 describe(){
  if(!page)return
  const branch=page===6?'ABCD'[mode]||'A':[38,39,29].includes(page)?mode?'情形二':'情形一':page===12?['锐角','直角','钝角'][mode]||'锐角':[21,23,24,27].includes(page)?(ang>90?'钝角':ang===90?'直角':'锐角'):'主图'
  return {page,number:n+1,branch,mode:freeMode?'black':annotating?'note':'guide',legacy:inkKey(),sine:true}
 },
 readView(){return {x,y,u,ang,yaw,pitch,mode,labels,zoomLab,panX,panY,touched,elapsed,k,playing:!!timer,lab:window.zxExperiment?.read()}},
 applyView(v){
  if(!hasLab||freeMode)return
  ;({x,y,u,ang,yaw,pitch,mode,labels,zoomLab,panX,panY,touched,elapsed}=v)
  if(window.slider)slider.value=u
  draw()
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
  if(!accepted(e)||(freeMode&&el===paper))return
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
