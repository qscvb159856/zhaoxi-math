export function handout({id,stage3d,quiz,LESSONS,hasMarks,inkKey,finishInk}){
const {max,min}=Math,T=Math.PI*2,mint='#75f4c8',white='#edf6ff'
const [main,stage,gl,panel,content,overlay,slate,paper,prints,pdfBox,pdfLink,pdfStatus,scopeInfo,withSteps,printAction,fallback]=
'main stage gl panel content overlay slate paper prints pdfBox pdfLink pdfStatus scopeInfo withSteps printAction fallback'.split(' ').map(id)
const frames=new Map(),history=new Map()
function record(page,force=false){
 if(!force&&!hasMarks(inkKey())&&main.dataset.mode!=="note"&&!content.querySelector(".solstep.revealed")){if(history.get(page)?.mode===main.dataset.mode)history.delete(page);if(frames.get(page)?.mode===main.dataset.mode)frames.delete(page);return}
 try{capture(page);const v=frames.get(page);if(v.ink)history.set(page,v);else if(history.get(page)?.mode===v.mode)history.delete(page)}catch(e){console.error(e);frames.set(page,{error:true})}
}
function capture(page){
 const base=main.getBoundingClientRect(),ops=[],W=base.width,H=base.height,rect=el=>el.getBoundingClientRect()
 const mode=main.dataset.mode,includeSteps=mode==='guide',panels=[]
 let optional=false
 const op=(name,...args)=>ops.push([optional,name,args])
 const box=(el,color,radius=0,edge=null)=>{
  const r=rect(el)
  if(r.width&&r.height)op('box',r.x,r.y,r.width,r.height,color,radius,edge)
 }
 function grid(el,dots=false){
  const r=rect(el)
  if(r.width&&r.height)op('grid',r.x,r.y,r.width,r.height,dots)
 }
 function photo(el,src=zxMedia.image(el)){
  const r=rect(el)
  if(r.width&&r.height)op('image',src,r.x,r.y,r.width,r.height)
 }
 function glyphs(root){
  window.zxGoldBoxes(root,op)
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),range=document.createRange()
  for(let node;node=walker.nextNode();){
   const el=node.parentElement
   if(!node.data.trim()||el.closest('svg,[hidden],.solstep:not(.revealed),.step-lock,.steps-head,.solstepbar,.q-feedback,.q-actions,.opt-mark,.btn-origin,.sliders,.qbtns,.qtip,.quizscore,.nethint,.rot-ctrl,.eval-actions,#lens,#example55 button,.katex-mathml'))continue
   optional=!!el.closest(".steps-card");const s=getComputedStyle(el)
   if(!el.getClientRects().length||s.visibility==='hidden'||el.closest('.steps-card')&&!includeSteps)continue
   range.selectNodeContents(node)
   const font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily
   const paint=str=>{
    const a=range.getBoundingClientRect()
    if(a.width&&a.height)op('text',str,font,el.closest('.sstag,.q-badge,.tag,.solidname')?mint:el.closest('.opt-list')?(el.closest('b')?mint:white):s.color,a.x,a.y+a.height/2,a.width,!!el.closest('.vlabel,.solidname'))
   }
   if(range.getClientRects().length<=1)paint(node.data)
   else for(let i=0;i<node.length;){const t=String.fromCodePoint(node.data.codePointAt(i));range.setStart(node,i);i+=t.length;range.setEnd(node,i);paint(t)}
  }
  for(const el of root.querySelectorAll('.frac-line,.overline-line,.underline-line')){
   optional=!!el.closest(".steps-card");const r=rect(el)
   if(r.width)op('box',r.x,r.y,r.width,max(1,r.height),getComputedStyle(el).color,0)
  }
  for(const el of root.querySelectorAll('svg path,svg circle,svg line,svg text,svg polygon,svg rect,svg polyline')){
   const s=getComputedStyle(el),m=el.getScreenCTM()
   if(!m||s.display==='none'||!el.getClientRects().length)continue
   optional=!!el.closest(".steps-card");const a=el.closest('.hide-tail')||el.closest('svg'),r=rect(a)
   const val=k=>+el.getAttribute(k)
   let path
   if(el.closest('.solstep:not(.revealed),.btn-origin,.q-actions,.sliders')||el.closest('.steps-card')&&!includeSteps)continue
   if(el.localName==='rect'){path=new window.zxPath();path.rect(val('x'),val('y'),val('width'),val('height'))}
   if(el.localName==='polygon'||el.localName==='polyline')path=new window.zxPath('M'+el.getAttribute('points')+(el.localName==='polygon'?'Z':''))
   if(el.localName==='path')path=new window.zxPath(el.getAttribute('d'))
   if(el.localName==='circle'){path=new window.zxPath();path.arc(val('cx'),val('cy'),val('r'),0,T)}
   if(el.localName==='line'){path=new window.zxPath();path.moveTo(val('x1'),val('y1'));path.lineTo(val('x2'),val('y2'))}
   op('svg',[r.x,r.y,r.width,r.height],[m.a,m.b,m.c,m.d,m.e,m.f],path,(el.closest('.katex'))?s.color:s.fill,s.stroke,parseFloat(s.strokeWidth),el.textContent,val('x'),val('y'),s.fontSize+' '+s.fontFamily,el.closest('.katex')?'math':null,
    {diagram:!!el.closest('.geo-svg'),dash:s.strokeDasharray==='none'?[]:s.strokeDasharray.split(/[,\s]+/).map(parseFloat),offset:parseFloat(s.strokeDashoffset)||0,cap:s.strokeLinecap,alpha:parseFloat(s.strokeOpacity)})
  }
 }

 box(panel,'#101c2a')
 glyphs(id('panelhead'))
 grid(paper,true)
 const a=rect(content)
 // Wide typesetting for long explanations. Preserve live coordinates on marked pages.
 let body=content
 if(!window.atlas?.layout().protected&&!hasMarks(inkKey())&&content.querySelector('.steps-card,.sliders')){
  body=content.cloneNode(true)
  body.removeAttribute('id')
  body.querySelectorAll('.solstep:not(.revealed),.steps-head,.solstepbar,.q-actions,.q-feedback,.sliders,.eval-actions').forEach(el=>el.remove())
  if(!includeSteps||!body.querySelector('.solstep.revealed'))body.querySelector('.steps-card')?.remove()
  body.classList.add('paperCopy')
  body.style.cssText='position:fixed;left:-5000px;top:0;pointer-events:none;overflow:visible;max-height:none!important;height:auto!important;width:'+a.width+'px'
  panel.append(body)
 }
 try{
 if(body!==content){
  for(let i=1;i<=8&&body.scrollHeight>a.height*(1+.18*i);i++)body.style.width=a.width*(1+.18*i)+'px'
 }
 const origin=rect(body)
 const fixed=!!window.atlas?.layout().protected;const factor=fixed?1:min(1,a.height/body.scrollHeight,a.width/body.scrollWidth)
 if(!fixed&&body===content&&(factor<.999||content.scrollTop))panels.push([a.x,a.y,a.width,a.height,factor,content.scrollLeft,content.scrollTop,false])
 op('save');op('clipBox',a.x,a.y,a.width,a.height);op('translate',a.x,a.y);op('scale',factor,factor);op('translate',fixed?-origin.x:body.scrollLeft-origin.x,fixed?-origin.y:body.scrollTop-origin.y)
 // On a marked solution, clip both independently scrolled panels in screen space.
 const roots=fixed&&body.querySelector(':scope>.q-card')?[...body.children]:[body]
 for(const root of roots){
 const elBox=root.matches('.steps-card')?root.querySelector('.sollist')||root:root
 if(!elBox.clientHeight)continue
 const clip=rect(elBox)
 op('save')
 if(root!==body)op('clipBox',clip.x,clip.y,clip.width,clip.height)
 for(const el of elBox.querySelectorAll('.defbox,.duocard,.opt-btn,.fcard,.prop,.qcard,.hl,.tag,.q-badge,.solstep.revealed')){
  optional=!!el.closest('.steps-card')
  box(el,el.matches('.hl')?'#645327':'#15283a',8,'#29445b')
 }
 optional=false
 for(const img of elBox.querySelectorAll('img'))photo(img,img.src)
 glyphs(elBox);optional=false
 op('restore')
 }
 op('restore')
 }finally{if(body!==content)body.remove()}
 if(mode==='black')grid(slate,true)
 else if(!main.classList.contains('wide')){
  if(stage.classList.contains('nostage')){
   quiz.tick(0)
   const boxEl=id('quizbox'),b=rect(boxEl),z=min(1,b.height/boxEl.scrollHeight,b.width/boxEl.scrollWidth)
   const offset=(b.width-boxEl.scrollWidth*z)/2
   op('save');op('translate',b.x+offset,b.y);op('scale',z,z);op('translate',boxEl.scrollLeft-b.x,boxEl.scrollTop-b.y)
   panels.push([b.x,b.y,b.width,b.height,z,boxEl.scrollLeft,boxEl.scrollTop,false,offset])
   for(const el of boxEl.querySelectorAll('.qcell'))box(el,'#101f2d',12,'#36516a')
   for(const cv of main.querySelectorAll('canvas.mini'))photo(cv)
   glyphs(boxEl);op('restore')
  }else{
   const r=rect(stage)
   box(stage,zxTheme.p.page)
   op('save');op('clipBox',r.x,r.y,r.width,r.height)
   // Refresh the WebGL drawing buffer immediately before readback.
   stage3d.capture();photo(gl);glyphs(id('labels'))
   const values=document.querySelector('.zxValues')
   if(values&&!values.hidden)glyphs(values)
   const hud=id('hud-telemetry')
   if(!hud.hidden){box(hud,'#091825ef',12,'#2b4860');glyphs(hud)}
   op('restore')
   if(id('netbox').classList.contains('on')){box(id('netbox'),'#0d1d2c');glyphs(id('netbox'))}
  }
 }
 if(zxMedia.recording||hasMarks(inkKey()))op('handwriting',zxMedia.recording?null:overlay.toDataURL(),base.x,base.y,W,H,false,panels)
 if(window.zxDraft.renderOnly)frames.clear();frames.set(page,{details:window.zxDetails(ops,glyphs,main),ops,W,H,mode,ink:hasMarks(inkKey()),note:mode==='note',steps:includeSteps&&!!content.querySelector('.solstep.revealed'),left:base.x,top:base.y})
}
async function composite(frame,include,lossless=false,ink=null){
 const lines=[],inkChecks=new Map();let enlargement=false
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
  svg(bounds,m,path,fill,stroke,width,str,x,y,font,kind,style){
   const commands=path?.ops
   c.save();clipBox(...bounds);c.transform(...m)
   c.fillStyle=fill;c.strokeStyle=stroke;c.lineWidth=width
   if(path){path=window.zxPath.build(path);if(fill!=='none')c.fill(path);if(stroke!=='none'){
    if(style){
     c.setLineDash(style.dash);c.lineDashOffset=style.offset;c.lineCap=style.cap;c.globalAlpha*=style.alpha
     if(style.diagram){
      // At 1024 CSS px across A4 landscape, 1.12px leaves room for print margins.
      const t=c.getTransform()
      const unit=Math.hypot(t.a,t.b)*1024/w
      if(unit>0)c.lineWidth=max(width,(style.dash.length?1.30:1.12)/unit)
      if(style.dash.length){
       c.strokeStyle=zxTheme.light?(style.alpha<1?'#004460':'#162f45'):(style.alpha<1?'#92efe1':'#d2e5f7')
       if(zxTheme.light&&unit<.62)c.strokeStyle=style.alpha<1?'#03101a':'#091828'
       const [on,off]=style.dash
       // Keep the original period. At small print scales
       // the two round caps otherwise consume the entire white interval.
       if(unit>0&&style.dash.length===2&&style.cap==='round'){
        const clearance=zxTheme.light?2.10:2.35
        const trim=min(on*.93,max(0,clearance/unit+c.lineWidth-off))
        c.setLineDash([on-trim,off+trim])
        // Avoid deleting a last partial pulse. For dark paper the luminous
        // round caps stay aligned with the start of the source interval.
        if(zxTheme.light&&style.offset===0&&commands?.length===2&&commands[1][0]==='lineTo'){
         const [[,[ax,ay]],[,[bx,by]]]=commands
         const tail=Math.hypot(bx-ax,by-ay)%(on+off)
         if(tail>trim/2)c.lineDashOffset=-trim/2
        }
       }
       if(ink&&commands?.length===2&&commands[0][0]==='moveTo'&&commands[1][0]==='lineTo'){
        const points=commands.map(([,p])=>new DOMPoint(...p).matrixTransform(t))
        const [bx,by,bw,bh]=bounds
        const inside=commands.every(([,p])=>{
         const q=new DOMPoint(...p).matrixTransform(new DOMMatrix(m))
         return q.x>=bx&&q.x<=bx+bw&&q.y>=by&&q.y<=by+bh
        })
        // Keep pen strokes on top. If the diagram has ink use the normal
        // canvas painter's order instead of a PDF foreground path.
        const key=bounds.join(',')
        if(!enlargement&&!inkChecks.has(key)){
         const pixels=ink.getContext('2d').getImageData((bx-left)*2,(by-top)*2,bw*2,bh*2).data
         inkChecks.set(key,!pixels.some((v,i)=>i%4===3&&v))
        }
        const clear=enlargement||inkChecks.get(key)
        if(clear&&inside&&points.every(q=>q.x>=0&&q.y>=0&&q.x<=w&&q.y<=h)){
         const scale=Math.hypot(t.a,t.b)
         lines.push({points:points.map(q=>[q.x,q.y+64]),width:c.lineWidth*scale,
          color:c.strokeStyle,alpha:c.globalAlpha,cap:c.lineCap,
          dash:c.getLineDash().map(x=>x*scale),offset:c.lineDashOffset*scale})
         c.restore();return
        }
       }
      }
     }
    }
    c.stroke(path)
   }}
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
   for(const [l,t,a,b,f,sx,sy,opt,offset=0] of panels)if(!opt||include)c.rect(l,t,a,b)
   c.clip('evenodd');c.drawImage(img,x,y,w,h);c.restore()
   for(const [l,t,a,b,f,sx,sy,opt,offset=0] of panels){
    if(opt&&!include)continue
    c.save();c.translate(l+offset,t);c.scale(f,f);c.translate(sx-l,sy-t)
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
 // Marked pages retain their exact ink transform. When a tall solution
 // leaves a blank column beside it, replay the source SVG there at print size.
 const drawing=ops.filter(([,name,args])=>name==='svg'&&args[11]?.diagram)
 const panel=frame.panels?.[0]
 if(drawing.length&&panel&&panel[4]<.62&&panel[0]<left+W*.1){
  const [x,y,sw,sh]=drawing[0][2][0], [l,t,pw,ph,k]=panel
  const room=pw*(1-k)-24,z=min(1,room/sw,(ph-62)/sh)
  if(z>=.7&&z>k*1.35){
   const dx=l+pw-12-(room+sw*z)/2,dy=t+48
   c.save()
   c.fillStyle=zxTheme.p.text||'#f1f6ff';c.font='bold 14px sans-serif';c.textAlign='center'
   c.fillText('题图放大',dx+sw*z/2,dy-14)
   c.translate(dx,dy);c.scale(z,z);c.translate(-x,-y)
   enlargement=true
   for(const [,,args] of drawing)actions.svg(...args)
   c.restore()
  }
 }
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,lossless?'image/png':'image/jpeg',.96))
 if(!blob)throw Error('画布空间不足')
 return {w,h,blob,lines,printImage}
 }finally{canvas.width=canvas.height=0}
}
// Keep the same paths in browser print. The PNG underlay holds the page
// and all handwriting, including any diagrams touched by the pen.
async function printImage(canvas,lines){
 if(!lines.length)return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
 const {width:w,height:h}=canvas
 const content=lines.map(l=>{
  const [[x,y],[u,v]]=l.points
  // Browser printing rasterizes SVG before fitting to A4. Account for
  // both round caps, keeping the period and a nonzero pulse.
  const [on,off]=l.dash,unit=w/1024
  const trim=l.cap==='round'&&l.dash.length===2?Math.min(on*.95,Math.max(0,2.48*unit+l.width-off)):0
  const dash=trim?[on-trim,off+trim]:l.dash
  // Keep the trailing cap of translucent strokes fixed on light paper.
  const offset=zxTheme.light&&l.alpha<1?l.offset-trim:l.offset
  const color=zxTheme.light?'#010810':l.alpha<1?'#b8fff5':l.color
  return '<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+l.width+'" stroke-linecap="'+l.cap+'" stroke-opacity="'+l.alpha+'" stroke-dasharray="'+dash.join(' ')+'" stroke-dashoffset="'+offset+'"/>'
 }).join('')
 return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><image width="'+w+'" height="'+h+'" href="'+canvas.toDataURL()+'"/>',content,'</svg>'],{type:'image/svg+xml'})
}
// A vector layer for diagram dashes over the single page image.
function diagramPDF(lines,w,h,W,H){
 if(!lines?.length)return ''
 const num=x=>String(+x.toFixed(5))
 let s='q\n'+[W/w,0,0,-H/h,0,H].map(num).join(' ')+' cm\n'
 for(const l of lines){
  const [a,b]=l.points,period=l.dash.reduce((sum,v)=>sum+v,0)
  const rgb=l.color.slice(1).match(/../g).map(hex=>num(parseInt(hex,16)/255))
  s+='/A'+num(l.alpha)+' gs '+rgb.join(' ')+' RG '+num(l.width)+' w '+({butt:0,round:1,square:2})[l.cap]+' J '
  s+='['+l.dash.map(num).join(' ')+'] '+num((l.offset%period+period)%period)+' d '
  s+=a.map(num).join(' ')+' m '+b.map(num).join(' ')+' l S\n'
 }
 return s+'Q\n'
}
async function makePDF(images){if(images.some(v=>v.geo))return zxGeoOutput.pdf(images,typeof diagramPDF==="function"?diagramPDF:null);await Promise.all(images.map(zxGeoOutput.checkJPEG))

 const parts=[],offsets=[0],enc=new TextEncoder()
 let size=0
 const push=v=>{const b=typeof v==='string'?enc.encode(v):v;size+=b.size??b.length;parts.push(b)}
 const obj=(i,s)=>{offsets[i]=size;push(i+' 0 obj\n'+s)}
 push('%PDF-1.4\n%âãÏÓ\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
 obj(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>\nendobj\n')
 images.forEach(({w,h,blob,a4},i)=>{
  const lines=images[i].lines||[],states=[...new Set(lines.map(l=>+l.alpha.toFixed(5)))].map(a=>'/A'+a+' << /Type /ExtGState /CA '+a+' >>').join(' ')
  const id=3+i*3,W=a4?595.276:1000,H=a4?841.89:Math.round(1000*h/w),cmd='q\n'+W+' 0 0 '+H+' 0 0 cm\n/P Do\nQ\n'+diagramPDF(lines,w,h,images[i].a4?595.276:1000,H)
  obj(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /ExtGState << '+states+' >> /XObject << /P '+(id+2)+' 0 R >> >> /Contents '+(id+1)+' 0 R >>\nendobj\n')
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
function clearPrint(){
 for(const img of prints.children)URL.revokeObjectURL(img.src)
 prints.replaceChildren()
}
window.addEventListener('afterprint',clearPrint)

const current=()=>window.__course.state.frame.lesson.id
const all=pdfBox.querySelector('[value=used]'),one=pdfBox.querySelector('[value=single]')
function used(){
 return LESSONS.map(l=>l.id).filter(key=>{
  const v=frames.get(key)
  return history.has(key)||v&&(v.error||v.ink||history.has(key)||v.note||withSteps.checked&&v.steps)
 })
}
function update(){
 const n=used().length
 scopeInfo.textContent='已记录 '+n+' 页 · '+id('ltitle').textContent
 all.disabled=!n
 if(!n)one.checked=true
}
withSteps.onchange=update
id('exportBtn').onclick=()=>{
 finishInk();pdfBox.showModal();pdfStatus.textContent='';pdfLink.hidden=true
 record(current(),true);update();if(!all.disabled)all.checked=true
}

pdfBox.querySelector('nav button').onclick=()=>pdfBox.close()
printAction.onclick=()=>download(false)
fallback.onclick=()=>download(true)
async function download(backup){
 if(printAction.disabled)return
 printAction.disabled=fallback.disabled=true
 pdfLink.hidden=true
 try{
  await document.fonts.ready
  await Promise.all([...content.querySelectorAll('img')].map(img=>img.decode()))
  record(current(),true)
  const images=[],include=withSteps.checked,ids=one.checked?[current()]:used()
  if(!ids.length)throw Error('请先选择仅当前页')
  for(const key of ids){
   const latest=frames.get(key),frame=!one.checked&&!latest?.ink&&history.has(key)?history.get(key):latest
   if(!frame||frame.error)throw Error('请重新打开 '+key+' 后再试')
   pdfStatus.textContent='合成中 '+(images.length+1)+' / '+ids.length
   await new Promise(r=>setTimeout(r,15))
   images.push(await composite(frame,include))
  }
  if(backup){
   clearPrint()
   for(const {blob} of images){const img=new Image();img.src=URL.createObjectURL(blob);prints.append(img);await img.decode()}
   pdfBox.close();window.print()
  }else{
   if(pdfLink.href)URL.revokeObjectURL(pdfLink.href)
   const link=document.createElement('a')
   link.href=pdfLink.href=URL.createObjectURL(await makePDF(images))
   link.download='空间几何体中的多面体-课堂板书.pdf';link.target='_blank';document.body.append(link);link.click();link.remove()
   pdfStatus.textContent='已生成 '+images.length+' 页。未自动下载时请点下方链接。';pdfLink.hidden=false
  }
 }catch(e){console.error(e);pdfStatus.textContent='导出未完成，'+(e.message||'请检查图片加载后重试')}
 finally{printAction.disabled=fallback.disabled=false}
}
window.atlas.pdf({capture(){capture(current());return frames.get(current())},composite,makePDF})
return {record}
}