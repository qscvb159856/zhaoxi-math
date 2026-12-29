(()=>{
 const main=$('main'),overlay=$('overlay'),nib=$('nib'),pencil=$('pencil'),rub=$('rub'),penOnly=$('penOnly'),sizes=$('sizes'),colors=$('colors'),undoInk=$('undoInk')
 let freeMode=false
 const inkKey=()=>q+'-'+k
 const {min,max}=Math,mint='#75f4c8',white='#edf6ff'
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
try{const stored=localStorage.getItem(window.zxPrefix+'tri.penOnly');if(stored!==null)onlyPen=stored==='1'}catch{}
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
 try{localStorage.setItem(window.zxPrefix+'tri.penOnly',onlyPen?'1':'0')}catch{}
}
const accepted=e=>!onlyPen||e.pointerType==='pen'||e.pointerType==='mouse'
const atlas=window.atlas=window.zxAtlas({main,overlay,finishInk,repaint,paint:(s,c)=>trace(s,0,true,c),
 describe(){return {page:q,number:q+1,branch:q===1?(k===6?useB:k>=4)?'B · 120°':'A · 45°':!q&&k>=1&&k<=4?'函数法':'几何法',mode:main.dataset.mode||'guide',legacy:inkKey(),tri:true}},
 readView(){return {x,zoom,k}},
 applyView(v){setZoom(v.zoom);if(k===v.k)change(v.x)}})
let choosingGeometry=false;window.zxPickTool=t=>{dropStroke();choosingGeometry=t==="geo";try{toggleInk(!choosingGeometry,t==="erase",t==="marker")}finally{choosingGeometry=false}};let fluorescent=false
const zx=window.zxTools({main,key:()=>inkKey(),only:()=>onlyPen,ink:toggleInk,
 stopWriting(discard){
  if(stroke){lineInput.cancel();stroke=null;atlas.discard();repaint()}
  else finishInk()
  nib.hidden=true
 },
 resetView:()=>{drag=null;fingers.clear()}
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
for(const el of [overlay]){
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

 const modes=document.createElement('select'),lock=document.createElement('button')
 modes.id='triModes';modes.setAttribute('aria-label','板书模式')
 modes.innerHTML='<option value="guide">内置板书</option><option value="note">自由批注</option><option value="black">自由黑板</option>'
 lock.id='viewLock';lock.textContent='锁定视角';lock.setAttribute('aria-pressed','false')
 const locked=new Set(),isLocked=()=>locked.has(q)
 const syncLock=()=>{lock.textContent=isLocked()?'解锁视角':'锁定视角';lock.setAttribute('aria-pressed',isLocked())}
 lock.onclick=()=>{if(isLocked())locked.delete(q);else locked.add(q);syncLock()}
 document.querySelector('header').append(modes,lock)
 modes.onchange=()=>{
  finishInk();atlas.persist();atlas.snapshot()
  freeMode=modes.value==='black'
  main.dataset.mode=modes.value
  atlas.sync();toggleInk(modes.value!=='guide');repaint()
 }
 $('wipe').onclick=clearInk
 const fingers=new Map(),fig=$('fig')
 let zoom=1
 function setZoom(z){
  zoom=max(.6,min(3,z))
  fig.setAttribute('viewBox',[(700-700/zoom)/2,(475-475/zoom)/2,700/zoom,475/zoom].join(' '))
 }
 window.zxZoom=z=>{if(!isLocked())setZoom(z)}
 setZoom(700/fig.viewBox.baseVal.width)
 function distance(){
  const [a,b]=fingers.values()
  return max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
 }
 main.addEventListener('pointerdown',e=>{
  if(isLocked()||freeMode||e.pointerType!=='touch'||fingers.size>=2||writing&&!onlyPen)return
  const r=fig.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return
  fingers.set(e.pointerId,e)
  if(fingers.size===2){drag=null;e.target.setPointerCapture(e.pointerId);e.stopPropagation()}
 },true)
 main.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId)||fingers.size!==2)return
  const d=distance()
  fingers.set(e.pointerId,e);setZoom(zoom*distance()/d);e.stopPropagation()
 },true)
 for(const name of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(name,e=>fingers.delete(e.pointerId),true)
 window.zxLeave=()=>{finishInk();atlas.persist();atlas.snapshot();finishInk();toggleInk(false);fingers.clear()}
 window.zxEnter=()=>{syncLock();repaint()}
 new ResizeObserver(repaint).observe(main)
 repaint()
 addEventListener('keydown',e=>{if(e.key==='Escape')toggleInk(false)})
 async function composite(frame,include){
 const {ops,W,H,left,top}=frame
 const canvas=document.createElement('canvas'),ratio=min(2.5,(frame.trial?1920:3200)/max(W,H))
 const w=canvas.width=Math.round(max(W,H)*ratio),h=canvas.height=Math.round(H*ratio)
 try{
 const c=canvas.getContext('2d',{alpha:false})
 c.fillStyle=zxTheme.light?'#fff':'#080f19';c.fillRect(0,0,w,h);c.scale(ratio,ratio);c.translate((max(W,H)-W)/2-left,-top)
 function clipBox(x,y,w,h){c.beginPath();c.rect(x,y,w,h);c.clip()}
 const actions={
  clipBox,
  box(x,y,w,h,color,r,edge){
   c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)
   c.fillStyle=color;c.fill()
   if(edge){c.strokeStyle=edge;c.stroke()}
  },
  grid(x,y,w,h,dots){
   c.save();clipBox(x,y,w,h);c.translate(x+w/2,y+h/2)
   const grd=c.createRadialGradient(0,-h*.08,0,0,0,max(w,h)*.6)
   grd.addColorStop(0,'#173551');grd.addColorStop(1,'#070d16')
   c.fillStyle=zxTheme.light?'#fff':dots?'#0b1621':grd;c.fillRect(-w/2,-h/2,w,h)
   c.fillStyle=zxTheme.light?zxTheme.p.grid:dots?'#34485a':'#8dbcea1c'
   const d=dots?24:28
   for(let i=d/2-Math.ceil(w/(2*d))*d;i<w/2;i+=d){
    if(dots){for(let j=-h/2;j<h/2;j+=d)c.fillRect(i,j,2,2)}
    else c.fillRect(i,-h/2,1,h)
   }
   if(!dots)for(let j=14-Math.ceil(h/56)*28;j<h/2;j+=28)c.fillRect(-w/2,j,w,1)
   c.restore()
  },
  text(str,font,color,x,y,width,halo){
   c.save();c.font=font;c.fillStyle=color;c.textBaseline='alphabetic'
   const m=c.measureText(str)
   const baseline=y+((m.fontBoundingBoxAscent||parseFloat(font.split(' ')[2])*.8)-(m.fontBoundingBoxDescent||0))/2
   if(halo){c.strokeStyle=zxTheme.light?'#fff':'#071625';c.lineWidth=3;c.strokeText(str,x,baseline,width)}
   c.fillText(str,x,baseline,width);c.restore()
  },
  svg(bounds,m,path,fill,stroke,width,str,x,y,font){
   c.save();clipBox(...bounds);c.transform(...m)
   c.fillStyle=fill;c.strokeStyle=stroke;c.lineWidth=width
   if(path){if(fill!=='none')c.fill(path);if(stroke!=='none')c.stroke(path)}
   else{c.font=font;c.textAlign='center';c.fillText(str,x,y)}
   c.restore()
  },
  async image(src,x,y,w,h,invert,panels=[]){
   const img=new Image()
   await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=src})
   c.save()
   if(invert){
    const f=min(w/img.width,h/img.height)
    x+=(w-img.width*f)/2;y+=(h-img.height*f)/2;w=img.width*f;h=img.height*f
    if(!zxTheme.light){c.filter='invert(1)';c.globalCompositeOperation='screen'}
   }
   c.save()
   c.beginPath();c.rect(x,y,w,h)
   for(const [l,t,a,b,f,sx,sy,opt] of panels)if(!opt||include)c.rect(l,t,a,b)
   c.clip('evenodd');c.drawImage(img,x,y,w,h);c.restore()
   for(const [l,t,a,b,f,sx,sy,opt] of panels){
    if(opt&&!include)continue
    c.save();c.translate(l,t);c.scale(f,f);c.translate(sx-l,sy-t)
    clipBox(l,t,a,b);c.drawImage(img,x,y,w,h);c.restore()
   }
   c.restore();img.removeAttribute('src')
  }
 }
 for(const [opt,name,args] of ops){
  if(opt&&!include)continue
  if(name==='handwriting'){if(overlay.style.opacity!=='0')await actions.image(...args);continue}
  if(name==='image')await actions.image(...args)
  else if(actions[name])actions[name](...args)
  else c[name](...args)
 }
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
 if(!blob)throw Error('画布空间不足')
 return {w,h,blob}
 }finally{canvas.width=canvas.height=0}
}
// PDF 1.4, one JPEG XObject per page. Count bytes, including binary streams.
async function makePDF(images){if(images.some(v=>v.geo))return zxGeoOutput.pdf(images,typeof diagramPDF==="function"?diagramPDF:null);await Promise.all(images.map(zxGeoOutput.checkJPEG))

 const parts=[],offsets=[0],enc=new TextEncoder()
 let size=0
 const push=v=>{const b=typeof v==='string'?enc.encode(v):v;size+=b.size??b.length;parts.push(b)}
 const obj=(i,s)=>{offsets[i]=size;push(i+' 0 obj\n'+s)}
 push('%PDF-1.4\n%âãÏÓ\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
 obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj\n')
 images.forEach(({w,h,blob,a4},i)=>{
  const id=3+i*3,W=a4?595.276:1000,H=a4?841.89:Math.round(1000*h/w),cmd='q\n'+W+' 0 0 '+H+' 0 0 cm\n/P Do\nQ\n'
  obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /XObject << /P '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>\nendobj\n')
  obj(id+1,'<< /Length '+cmd.length+' >>\nstream\n'+cmd+'endstream\nendobj\n')
  obj(id+2,'<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width '+w+' /Height '+h+' /Filter /DCTDecode /Length '+blob.size+' >>\nstream\n')
  push(blob);push('\nendstream\nendobj\n')
 })
 const pos=size
 push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n')
 for(const v of offsets.slice(1))push(String(v).padStart(10,'0')+' 00000 n \n')
 push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n')
 return new Blob(parts,{type:'application/pdf'})
}

 // Keep dashed construction lines, arrowheads, track labels and zoom insets.
 function snapshotSVG(root,op){
  for(const svg of root.querySelectorAll('svg')){
   const r=svg.getBoundingClientRect()
   if(!r.width||!r.height)continue
   const copy=svg.cloneNode(true)
   copy.setAttribute('width',r.width*3)
   copy.setAttribute('height',r.height*3)
   const original=svg.querySelectorAll('*')
   copy.querySelectorAll('*').forEach((el,i)=>{
    const style=getComputedStyle(original[i])
    for(const k of ['fill','stroke','stroke-width','color','text-anchor','font-size','font-style','font-family','font-weight','paint-order','stroke-linejoin'])el.style.setProperty(k,style.getPropertyValue(k))
   })
   op('image','data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy)),r.x,r.y,r.width,r.height)
  }
 }
 function capture(){
   const base=main.getBoundingClientRect(),ops=[],W=base.width,H=base.height
 let optional=false;const panels=[]
 const op=(name,...args)=>ops.push([optional,name,args])
 const rect=el=>el.getBoundingClientRect()
 const box=(el,color,r=0,edge=null)=>{
  const a=rect(el)
  if(a.width&&a.height)op('box',a.x,a.y,a.width,a.height,color,r,edge)
 }
 function glyphs(root){
  window.zxGoldBoxes(root,op)
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),range=document.createRange()
  for(let node;node=walker.nextNode();){
   const el=node.parentElement
   if(!node.data.trim()||el.closest('svg,[hidden],#lens,#control,#presets,.katex-mathml'))continue
   const s=getComputedStyle(el)
   if(s.visibility==='hidden')continue
   range.selectNodeContents(node)
   const font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily
   const paint=str=>{
    const a=range.getBoundingClientRect()
    if(a.width&&a.height)op('text',str,font,el.closest('.opts')?(el.closest('b')?mint:white):s.color,a.x,a.y+a.height/2,a.width,!!el.closest('.geo'))
   }
   if(range.getClientRects().length<=1)paint(node.data)
   else for(let i=0;i<node.length;){const t=String.fromCodePoint(node.data.codePointAt(i));range.setStart(node,i);i+=t.length;range.setEnd(node,i);paint(t)}
  }
  for(const el of root.querySelectorAll('f span+span')){
   const r=rect(el)
   if(r.width)op('box',r.x,r.y,r.width,1,getComputedStyle(el).color,0)
  }
  snapshotSVG(root,op)
 }
 function panel(el){
  const a=rect(el)
  if(!a.width||!a.height)return
  const fixed=!!window.atlas?.layout().protected, factor=fixed?1:min(1,a.height/el.scrollHeight,a.width/el.scrollWidth)
  if(!fixed&&(factor<.999||el.scrollTop))panels.push([a.x,a.y,a.width,a.height,factor,el.scrollLeft,el.scrollTop,optional]);op('save');op('clipBox',a.x,a.y,a.width,a.height);op('translate',a.x,a.y);op('scale',factor,factor);op('translate',fixed?-a.x:el.scrollLeft-a.x,fixed?-a.y:el.scrollTop-a.y)
  for(const b of el.querySelectorAll('.opts button,.line'))box(b,b.matches('button')?'#152638':getComputedStyle(b).backgroundColor,8,'#293d52')
  glyphs(el)
  for(const img of el.querySelectorAll('img')){
   const r=rect(img)
   op('image',img.src,r.x,r.y,r.width,r.height,true)
  }
  op('restore')
 }

  for(const el of main.querySelectorAll('section')){
   box(el,'#101b29',16,'#293d52')
   if(el.querySelector('article')){panel($('triQuestion'));panel($('board'))}
   else if(!freeMode)panel(el)
  }
  op('handwriting',zxMedia.recording?null:overlay.toDataURL(),base.x,base.y,W,H,false,panels)
  return {details:window.zxDetails(ops,glyphs,main),ops,W,H,left:base.x,top:base.y}
 }
 atlas.pdf({capture,composite,makePDF});const btn=$('exportBtn'),link=document.createElement('a')
 link.download='三角形多解问题-课堂板书.pdf'
 link.target='_blank'
 btn.title='导出当前步骤的课堂板书'
 btn.onclick=async()=>{
  btn.disabled=true
  try{
   finishInk()
   await document.fonts.ready
   const frame=capture()
   const image=await composite(frame,true)
   if(link.href)URL.revokeObjectURL(link.href)
   link.href=URL.createObjectURL(await makePDF([image]))
   document.body.append(link);link.click();link.remove()
  }catch(err){console.error(err);alert('导出未完成，请重试')}
  finally{btn.disabled=false}
 }
})()
