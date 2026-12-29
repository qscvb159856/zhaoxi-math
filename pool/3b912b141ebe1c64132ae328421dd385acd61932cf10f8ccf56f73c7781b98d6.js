// Record layout in CSS pixels, including actual glyph positions from the live KaTeX DOM.
// Keep compressed raster layers only. No large offscreen buffers survive a page change.
const frames=new Map()
function storeFrame(){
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
  for(const el of root.querySelectorAll('.frac-line,.overline-line,.underline-line')){
   const r=rect(el)
   if(r.width)op('box',r.x,r.y,r.width,max(1,r.height),getComputedStyle(el).color,0)
  }
  for(const el of root.querySelectorAll('svg path,svg circle,svg line,svg text')){
   const s=getComputedStyle(el),m=el.getScreenCTM()
   if(!m||s.display==='none'||!el.getClientRects().length)continue
   if(el.closest('#lens'))continue
   const a=el.closest('.hide-tail')||el.closest('svg'),r=rect(a)
   const val=k=>+el.getAttribute(k)
   let path
   if(el.localName==='path')path=new window.zxPath(el.getAttribute('d'))
   if(el.localName==='circle'){path=new window.zxPath();path.arc(val('cx'),val('cy'),val('r'),0,T)}
   if(el.localName==='line'){path=new window.zxPath();path.moveTo(val('x1'),val('y1'));path.lineTo(val('x2'),val('y2'))}
   op('svg',[r.x,r.y,r.width,r.height],[m.a,m.b,m.c,m.d,m.e,m.f],path,el.closest('.katex')?s.color:s.fill,s.stroke,parseFloat(s.strokeWidth),el.textContent,val('x'),val('y'),s.fontSize+' '+s.fontFamily,el.closest('.katex')?'math':null)
  }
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
 for(const card of main.querySelectorAll('section'))box(card,'#101b29',16,'#293d52')
 glyphs(tag);glyphs(ref);panel(sheet)
 for(const el of [ink,slate,stage]){
  const r=rect(el)
  if(r.width&&r.height)op('grid',r.x,r.y,r.width,r.height,el===slate)
 }
 if(hasLab&&!freeMode&&plot.clientWidth&&!([30,41].includes(page)&&window.zxExperiment?.image())){
  const r=rect(plot)
  op('save');op('clipBox',r.x,r.y,r.width,r.height)
  op('image',zxMedia.image(plot),r.x,r.y,r.width,r.height)
  glyphs(stage);op('restore')
  for(const el of [cue,read]){box(el,'#101d2c');glyphs(el)}
 }
 optional=true
 if(k&&!freeMode&&!annotating)panel(board)
 if(hasLab&&!freeMode){for(const b of rulers.children)box(b,'#132736',8);glyphs(rulers)}
 optional=false
 if(zxMedia.recording||hasMarks(inkKey()))op('handwriting',zxMedia.recording?null:overlay.toDataURL(),base.x,base.y,W,H,false,panels)
 frames.set(inkKey(),{details:window.zxDetails(ops,glyphs,main),ops,W,H,left:base.x,top:base.y,key:inkKey(),id:page})
}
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
   if(path){path=window.zxPath.build(path);if(fill!=='none')c.fill(path);if(stroke!=='none')c.stroke(path)}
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
function clearPrint(){
 for(const img of prints.children)URL.revokeObjectURL(img.src)
 prints.replaceChildren()
}
window.addEventListener('afterprint',clearPrint)
async function exportLesson(backup=false){
 if(printAction.disabled)return
 const include=withSteps.checked,single=pdfBox.querySelector('[value=single]').checked
 const ids=single?[page]:usedPages()
 if(!ids.length)return
 printAction.disabled=fallback.disabled=true
 pdfLink.hidden=true
 try{
 await document.fonts.ready
 await Promise.all([...sheet.querySelectorAll('img')].map(img=>img.decode()))
 storeFrame()
 const images=[]
 for(const id of ids){
  const keys=[id,'note'+id,'black'+id]
  const candidates=keys.filter(hasMarks)
  const active=freePages.has(id)?keys[2]:markedPages.has(id)?keys[1]:id
  const key=single?inkKey():candidates.includes(active)||!candidates.length?active:candidates.at(-1)
  const frame=frames.get(key)
  if(!frame)throw Error('请返回第 '+(order.indexOf(id)+1)+' 页后重试')
  pdfStatus.textContent='正在合成 '+(images.length+1)+' / '+ids.length
  await new Promise(r=>setTimeout(r,12))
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
  link.download='正弦定理-课堂板书.pdf';link.target='_blank';document.body.append(link);link.click();link.remove()
  pdfStatus.textContent='已生成 '+images.length+' 页。若未自动下载，请点下方链接。';pdfLink.hidden=false
 }
 }catch(err){console.error(err);pdfStatus.textContent='导出未完成，'+(err.message||'请尝试仅导出当前页')}
 finally{printAction.disabled=fallback.disabled=false}
}
window.atlas.pdf({capture(){storeFrame();return frames.get(inkKey())},composite,makePDF})
