// Path2D cannot be stored directly by IndexedDB.
window.zxPath=class{
 constructor(d){this.d=d;this.ops=[]}
 moveTo(...args){this.ops.push(['moveTo',args])}
 lineTo(...args){this.ops.push(['lineTo',args])}
 rect(...args){this.ops.push(['rect',args])}
 arc(...args){this.ops.push(['arc',args])}
 static build({d,ops}){const p=d?new Path2D(d):new Path2D();for(const [fn,args] of ops)p[fn](...args);return p}
}
// One history per question and mode. Each stroke owns clipped regions.
// Preserve the overview and add readable detail pages from the same capture.
// Break only between complete rows of glyphs, math boxes and figures.
window.zxDetails=function(ops,glyphs,main){
 if(!zxMedia.recording)return []
 const pages=[]
 for(const el of main.querySelectorAll('#content:not(:has(>.q-card)),#sheet,#board,.sollist,#triQuestion,#content>.q-card')){
  if(!el.clientHeight)continue
  const outer=el.closest('#content')
  if(el.scrollHeight<=el.clientHeight+2&&(!outer||outer.scrollHeight<=outer.clientHeight+2))continue
  const r=el.getBoundingClientRect(),ranges=[],start=ops.length
  const add=b=>{if(b.width&&b.height)ranges.push([b.top,b.bottom])}
  const range=document.createRange(),walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
  for(let n; n=walker.nextNode();){
   if(!n.data.trim()||n.parentElement.closest('.katex,.solstep:not(.revealed),svg,button:not(.opt-btn):not(.opts button)'))continue
   range.selectNodeContents(n)
   for(const b of range.getClientRects())add(b)
  }
  for(const atom of el.querySelectorAll('.katex,m,f,svg:not(.katex svg),img'))add(atom.getBoundingClientRect())
  glyphs(el)
  for(const img of el.querySelectorAll('img')){
   const b=img.getBoundingClientRect()
   if(b.width&&b.height)ops.push([false,'image',[img.src,b.x,b.y,b.width,b.height]])
  }
  const commands=ops.splice(start)
  if(!commands.length)continue
  const lines=[]
  for(const [a,b] of ranges.sort((a,b)=>a[0]-b[0])){
   const last=lines.at(-1)
   if(last&&a<last[1])last[1]=Math.max(last[1],b)
   else lines.push([a,b])
  }
  const W=Math.max(r.width,el.scrollWidth)+32,limit=Math.max(390,W*.86)
  for(let i=0;i<lines.length;){
   const top=lines[i][0]
   let bottom=lines[i++][1]
   while(i<lines.length&&lines[i][1]-top<=limit)bottom=lines[i++][1]
   const H=bottom-top+32
   if(!commands.some(([,type,v])=>type==='text'&&v[4]>=top&&v[4]<=bottom||type==='image'&&v[2]>=top&&v[2]<=bottom))continue
   pages.push({W,H,left:0,top:0,optional:el.matches('#board,.sollist'),
    ops:[[false,'save',[]],[false,'clipBox',[0,15,W,H-30]],[false,'translate',[16-r.left+el.scrollLeft,16-top]],...commands,[false,'restore',[]]]})
  }
 }
 return pages
}
window.zxAtlas=function({main,overlay,finishInk,repaint,describe,readView,applyView,paint}){
 const data=window.zxInk,$=s=>document.querySelector(s),prefix='atlas2/',views='views2/'
 let active,busy=false,seq=Date.now(),undoClear,live,timer,exporting=false
 const key=()=>active?active.base+'|'+active.branch:''
 const list=(id=active?.base)=>data.get(id)||[]
 const visible=(v,a=active)=>v.part==='left'||v.branch===a.branch
 const has=a=>list(a.base).some(v=>visible(v,a)&&!v.erase)
 // Layout copies use separate history, view and frame keys. Never migrate a legacy key.
 const rootOf=a=>prefix+a.page+'/'+a.mode
 const versions=root=>data.get('copies/'+root)||[root]
 const pinned=new Set([...data.keys()].filter(k=>String(k).startsWith(prefix)&&data.get(k)?.length))
 function legacyInk(a,excluded){
  if([a.legacy,'highlight:'+a.legacy].some(k=>!excluded?.has(k)&&data.get(k)?.length))return true
  if(a.tri)for(const [k,v] of data){
   if(v?.length&&!excluded?.has(k)&&String(k).replace(/^highlight:/,'').startsWith(a.page+'-'))return true
  }
  return false
 }
 function layout(){
  if(!active)return {versions:[]}
  const root=rootOf(active),{base,branch}=active,saved=data.get('layout/'+base)
  const protectedInk=!!(list().length||base===root&&legacyInk(active))
  return {root,base,branch,saved,versions:versions(root),protected:protectedInk}
 }
 function frozen(){
  if(!active)return false
  const l=layout(),v=l.saved
  if(!l.protected)return false
  return pinned.has(l.base)||!v||v.w!==main.clientWidth||v.h!==main.clientHeight||v.vw!==innerWidth||v.vh!==innerHeight
 }
 function remember(){
  if(!active||frozen())return
  if(!list().length){
   const info=window.zxProjection?.record()
   if(info)data.set('layout/'+active.base,{...info,...bounds(),view:readView(),branch:active.branch})
  }
  window.zxProjection?.queue()
 }
 function select(id){
  finishInk()
  const l=layout()
  if(!l.versions.includes(id))return
  data.set('selected/'+l.root,id)
  sync();window.zxSave();window.zxFlush()
 }
 function fork(){
  if(!frozen())snapshot()
  const l=layout(),id=l.root+'~'+Date.now().toString(36)
  pinned.add(l.base)
  data.set('copies/'+l.root,[...l.versions,id])
  select(id)
 }
 async function original(){
  const a={...active}
  if(await get(key()))return sheet(a)
  const old=data.get(a.legacy)||[],sample=old.find(s=>s.p&&s.w&&s.h)
  if(a.base!==rootOf(a)||!sample)throw Error('无底图')
  const c=document.createElement('canvas');c.width=sample.w;c.height=sample.h
  const g=c.getContext('2d')
  for(const s of old.slice(old.findLastIndex(v=>v.clear)+1))if(s.p?.length)paint(s,g)
  g.fillStyle=zxTheme.p.gold;g.font='16px sans-serif';g.fillText('旧墨缺少底图，无法精确定位',16,28)
  return {blob:await new Promise(r=>c.toBlob(r))}
 }
 function bounds(){
  const r=overlay.getBoundingClientRect(),b=$('#stagewrap,#lab:not([hidden]),#stage')||main.querySelectorAll('section')[1]
  const x=(b?.getBoundingClientRect().left-r.left)/r.width
  const block=$('.steps-card,#board')
  const notes=block?.getBoundingClientRect()
  const split=x>.08&&x<.99?x:.5
  const cut=notes?.height&&notes.left<r.left+r.width*split?Math.max(0,Math.min(1,(notes.top-r.top)/r.height)):1
  return {split,cut}
 }
 function regions(a){
  if(a.mode==='black')return [['board',0,0,1,1]]
  return [['left',0,0,a.split,a.cut],['notes',0,a.cut,a.split,1],['right',a.split,0,1,1]]
 }
 function commit(s){
  if(!active||!s?.p.length||frozen())return
  remember()
  const {el,...body}=s,id=++seq,items=list()
  // A diagonal may cross two regions without ever touching the third one.
  const points=s.p.map(([x,y])=>[x/s.w,y/s.h])
  const crosses=(x,y,X,Y)=>points.some(([a,b],i)=>{
   const [c,d]=points[i-1]||[a,b]
   let lo=0,hi=1
   for(const [start,delta,min,max] of [[a,c-a,x,X],[b,d-b,y,Y]]){
    if(!delta){if(start<min||start>max)return false;continue}
    const t=(min-start)/delta,u=(max-start)/delta
    lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u))
   }
   return lo<=hi
  })
  for(const [part,x,y,X,Y] of regions({...active,...bounds()})){
   if(!crosses(x,y,X,Y))continue
   items.push({...body,id,part,clip:[x,y,X-x,Y-y],branch:active.branch})
  }
  data.set(active.base,items);undoClear=null;save()
  if(!cache.get(key())?.layout)snapshot()
 }
 function render(){
  if(!active)return
  for(const s of list())if(visible(s)&&s.p)paint(s)
 }
 function persist(){
  if(!active||busy||frozen())return
  data.set(views+key(),{...active,...bounds(),view:readView()})
  window.zxSave()
 }
 function save(){if(!list().length)data.delete('layout/'+active.base);window.zxProjection?.queue();persist();repaint();schedule()}
 function schedule(){clearTimeout(timer);timer=setTimeout(()=>{persist();snapshot()},300)}
 function sync(restore=true){
  if(busy)return
  const a=describe()
  if(!a)return
  const root=rootOf(a)
  a.base=data.get('selected/'+root)||root
  if(a.mode==='black')a.branch='黑板'
  if(active?.base===a.base&&active.branch===a.branch){Object.assign(active,a);return}
  busy=true
  try{
   finishInk();active={...a,...bounds()}
   window.zxProjection?.queue()
   const old=data.get(views+key())
   if(restore&&old&&a.mode!=='black')applyView(old.view)
   window.zxExperiment?.mount(active,old?.view?.lab)
   window.zxRestore?.();repaint()
  }finally{busy=false}
 }
 function marks(){return list().filter(v=>visible(v)&&v.text!==undefined)}
 function setMarks(items){
  if(frozen())return
  remember()
  const kept=list().filter(v=>!visible(v)||v.text===undefined)
  for(const item of items)if(!item.part)Object.assign(item,{id:++seq,part:item.fixed?'left':'notes',branch:active.branch})
  data.set(active.base,kept.concat(items));undoClear=null;save()
  queueMicrotask(()=>snapshot())
 }
 function undo(){
  if(frozen())return
  finishInk()
  if(undoClear?.key===key()){
   for(const [k,v] of undoClear.entries)data.set(k,v)
   undoClear=null
  }else{
   const last=list().filter(visibleItem=>visible(visibleItem)).sort((a,b)=>b.id-a.id)[0]
   if(!last)return
   data.set(active.base,list().filter(v=>!visible(v)||(last.group?v.group!==last.group:v.id!==last.id)))
  }
  window.zxRestore();save()
 }
 function clear(all){
  if(frozen())return alert('原版只读，请新建无墨副本。')
  finishInk()
  if(!confirm(all?'清除本题所有模式和选项的批注？':'清除当前图批注？其他选项及共享题干保留。'))return
  if(all&&!confirm('再次确认清除整题？可立即撤销。'))return
  const entries=all?[...data].filter(([k])=>String(k).startsWith(prefix+active.page+'/')&&k===(data.get('selected/'+k.split('~')[0])||k.split('~')[0])):[[active.base,list()]]
  undoClear={key:key(),entries}
  for(const [k,v] of entries)data.set(k,all?[]:v.filter(i=>!visible(i)||i.part==='left'))
  window.zxRestore();save()
 }
 function legacy(){
  if(frozen())return alert('原版只读，可在无墨副本找回。')
  const old=data.get(active.legacy)
  if(!old&&!data.has('highlight:'+active.legacy))return alert('本页当前模式没有旧批注')
  if(!confirm('将旧版整屏批注复制到当前图？原件保留。'))return
  remember();const v=list(),id=++seq
  for(const s of (old||[]).slice((old||[]).findLastIndex(s=>s.clear)+1))v.push({...s,id,part:'legacy',branch:active.branch})
  for(const s of data.get('highlight:'+active.legacy)||[])v.push({...s,id,part:'notes',branch:active.branch})
  data.set(active.base,v);window.zxRestore();save()
 }
 function manageLegacy(){
  finishInk();sync()
  if(!active||busy||exporting)return
  const old=window.zxOldInk,dlg=document.createElement('dialog')
  const identity=()=>{
   const a=describe()
   return JSON.stringify([key(),a?.page,a?.legacy,a?.mode,a?.branch])
  }
  const origin=identity(),page=active.page
  dlg.id='zxOldInk';dlg.setAttribute('aria-labelledby','zxOldTitle')
  dlg.innerHTML='<strong id="zxOldTitle">清除旧墨</strong><label>范围 <select><option>本题 · 全部模式</option><option>本课 · 全部题目和模式</option></select></label><p></p><ol></ol><small></small><div><button autofocus>取消</button><button>撤销上次清除</button><button>继续</button></div>'
  const [cancel,undo,ok]=dlg.querySelectorAll('button'),scope=dlg.querySelector('select')
  const message=dlg.querySelector('p'),tips=dlg.querySelector('small'),details=dlg.querySelector('ol')
  const valid=()=>dlg.open&&!busy&&!exporting&&origin===identity()
  let plan,confirming=false
  function closeOnly(text){
   message.textContent=text;details.replaceChildren();tips.textContent=''
   scope.disabled=true;undo.hidden=ok.hidden=true;cancel.textContent='关闭';cancel.focus()
  }
  function draw(){
   if(!valid())return closeOnly('页面已变化，请重新打开。')
   if(!window.zxFlush())return closeOnly('批注尚未保存，请检查空间、权限和其他窗口，未执行清除。')
   try{plan=old.preview(page,scope.selectedIndex===1,(page,excluded)=>legacyInk({tri:true,page,legacy:page+'-0'},excluded))}
   catch{return closeOnly('无法核验课程目录，未执行清除。')}
   details.replaceChildren()
   for(const text of [...plan.lines,...plan.skipped.map(s=>'已跳过空值或未知结构 · '+s)]){
    const line=document.createElement('li');line.textContent=text;details.append(line)
   }
   message.textContent='旧笔 '+plan.pens+' 条（含擦除） · 旧高亮 '+plan.marks+' 处 · '+plan.targets.length+' 组'
   tips.textContent='仅清除当前出口的旧墨原件，相关旧墨预览将消失。只剩旧墨的原版会解除保护（预计 '+plan.unlock+' 个模式）。已找回批注、分图、底图、笔记和副本保留。仅本次会话可撤销最近一次清除。'
   const warning=old.unavailable()
   if(warning)tips.textContent=warning
   ok.disabled=!!warning||!plan.targets.length;undo.hidden=!!warning||!old.canUndo()
  }
  async function run(restore){
   scope.disabled=ok.disabled=undo.disabled=true
   try{
    await old.edit(restore?null:plan,valid)
   }catch(e){return closeOnly(e.message||'操作失败，请重新检查存储状态。')}
   closeOnly(restore?'已撤销，原件已恢复。':'已清除所选旧墨。')
   undo.hidden=restore;undo.disabled=false
   window.zxProjection?.refresh();window.zxRestore?.();repaint()
  }
  cancel.onclick=()=>dlg.close()
  undo.onclick=()=>run(true)
  ok.onclick=()=>{
   if(confirming)return run(false)
   confirming=true;scope.disabled=true;undo.hidden=true
   message.textContent='再次确认清除'+(plan.all?'全课':'本题')+'？ '+message.textContent
   ok.textContent='确认清除';cancel.focus()
  }
  scope.onchange=draw
  dlg.onclose=()=>dlg.remove()
  document.body.append(dlg);dlg.showModal();draw();cancel.focus()
 }

 function bind(){
  if(!$('#prints')){
   const target=document.createElement('div')
   target.id='prints';document.body.append(target)
  }
  $('#wipe').textContent='清当前图';$('#wipe').onclick=()=>clear(false)
  for(const [title,fn] of [['清整题',()=>clear(true)],['找回旧墨',legacy],['清除旧墨',manageLegacy]]){
   const b=document.createElement('button');b.textContent=title;if(fn===manageLegacy)b.id='zxClearOld';b.onclick=fn;$('#zxTray').append(b)
  }
  $('#undoInk').onclick=undo
  $('#exportBtn').onclick=openPDF
  sync()
 }
 if(document.readyState==='complete')setTimeout(bind,0)
 else addEventListener('load',()=>setTimeout(bind,0))
 for(const ev of ['click','keydown','input'])document.addEventListener(ev,e=>{
  if(e.target.closest?.('#zxOldInk,#zxClearOld,#moreInk,#zxDisplay,#zxWake,#zxOriginal,#splitter,#btn-projector,#zoom,#zxNotes,#zxNotebook,.atlasPDF,#exportBtn,.zxTheme'))return
  persist()
  if(ev!=='input'&&hasVisible()&&!e.target.closest?.('#pens,#overlay,#paper,#slate,#gl,#plot,.zxDemo canvas'))snapshot()
  setTimeout(()=>{sync();schedule()},0)
 },true)
 function hasVisible(){return !!active&&has(active)}
 document.addEventListener('pointerup',e=>{if(!e.target.closest?.('#zxOldInk,#zxClearOld,#moreInk,#zxNotebook,.atlasPDF,#pens,#exportBtn'))schedule()},true)
 addEventListener('pagehide',()=>{finishInk();persist();window.zxFlush()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){finishInk();persist();window.zxFlush()}})
 zxTheme.listen(()=>{repaint()})
 const cache=new Map()
 const db=new Promise(resolve=>{
  let req
  try{req=indexedDB.open(window.zxPrefix+'frames',1)}catch{return resolve(null)}
  req.onupgradeneeded=()=>req.result.createObjectStore('shots')
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null)
 })
 async function snapshot(force=false){
  if(exporting&&!force)return
  if(frozen())return get(key())
  if(!live||!active||!force&&!has(active))return
  const id=key()
  let frame
  zxMedia.recording=true
  try{frame=live.capture()}finally{zxMedia.recording=false}
  if(!frame?.ops)return
  const canvas=window.zxExperiment?.image()
  if(canvas){
   const r=canvas.getBoundingClientRect(),s=Math.min(r.width/640,r.height/460)
   const panel=canvas.parentElement.getBoundingClientRect()
   frame.ops.push([false,'box',[panel.x,panel.y,panel.width,panel.height,'#0c1928',0]])
   frame.ops.push([false,'image',[canvas.zxImages(),r.x+(r.width-640*s)/2,r.y+(r.height-460*s)/2,640*s,460*s]])
  }
  const title=active.tri?'第 '+active.number+' 题':($('#ltitle,#sheet h2')?.innerText||'').trim().slice(0,25)
  frame.panels=frame.ops.find(o=>o[1]==='handwriting')?.[2][6]||[]
  frame.ops=frame.ops.filter(o=>o[1]!=="handwriting")
  const item={layout:data.get('layout/'+active.base),theme:zxTheme.id,...active,...bounds(),frame,title}
  cache.set(id,item)
  data.set('latest/'+active.base,active.branch);window.zxSave()
  if(has(active)){
   const store=await db
   if(store){
    const tx=store.transaction('shots','readwrite')
    const shots=tx.objectStore('shots')
    const prior=shots.get(id)
    prior.onsuccess=()=>{
     if(prior.result&&!prior.result.theme)shots.put(prior.result,'legacy-original/'+id)
     shots.put(item,id)
    }
    tx.onabort=()=>parent.postMessage({type:'storage',id:location.pathname.split('/lesson/')[1].split('/')[0]},location.origin)
    tx.oncomplete=()=>{if(cache.size>12&&cache.get(id)===item)cache.delete(id)}
   }
  }
  return item
 }
 async function get(id){
  if(cache.has(id))return cache.get(id)
  const store=await db
  if(store)return new Promise(resolve=>{
   const r=store.transaction('shots').objectStore('shots').get(id)
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve()
  })
 }
 function pages(scope){
  if(scope==='one')return [active]
  const result=[]
  for(const [k,items] of data){
   if(!String(k).startsWith(prefix)||scope==='question'&&!k.startsWith(prefix+active.page+'/'))continue
   const branches=new Set(items.filter(i=>!i.erase&&i.part!=='left').map(i=>i.branch))
   if(!branches.size&&items.some(i=>!i.erase))branches.add(k===active.base?active.branch:data.get('latest/'+k)||items.find(i=>!i.erase).branch)
   for(const branch of branches){
    const v=data.get(views+k+'|'+branch)
    result.push(v||{base:k,branch,number:k.split("/")[1]})
   }
  }
  return result.sort((a,b)=>a.number-b.number)
 }
 async function sheet(a,include=true,vector=false){
  const shot=await get(a.base+'|'+a.branch)
  if(shot&&(shot.base!==a.base||shot.branch!==a.branch))throw Error('版式与分图不匹配')
  if(!shot)throw Error('请重新打开第'+a.number+'页 '+a.branch)
  async function compose(item){
   const frame=zxMedia.frame(item.frame,item.theme||'dark')
   // A restored branch can reference fonts absent from the currently mounted page.
   const fonts=new Map()
   for(const [,op,args] of frame.ops){
    if(op!=='text')continue
    const [text,font]=args
    if(/KaTeX_/i.test(font))fonts.set(font,(fonts.get(font)||'')+text)
   }
   await Promise.all([...fonts].map(([font,text])=>document.fonts.load(font,text)))
   const ink=document.createElement('canvas')
   ink.width=Math.round(frame.W*2);ink.height=Math.round(frame.H*2)
   for(const v of list(a.base))if(v.p&&visible(v,a))paint(v,ink.getContext('2d'))
   const panels=frame.panels||item.frame.ops.find(o=>o[1]==='handwriting')?.[2][6]||[]
   frame.ops.push([false,'handwriting',[ink.toDataURL(),frame.left,frame.top,frame.W,frame.H,false,panels]])
   return live.composite(frame,include,true,ink)
  }
  const base=await compose(shot)
  const c=document.createElement('canvas'),g=c.getContext('2d'),w=c.width=base.w,h=base.h
  c.height=h+64;g.fillStyle=zxTheme.p.page;g.fillRect(0,0,w,h+64)
  const image=async b=>{const img=new Image();img.src=URL.createObjectURL(b);await img.decode();URL.revokeObjectURL(img.src);return img}
  g.drawImage(await image(base.blob),0,64)
  // Each frame receives the shared strokes directly, never a crop from a different branch.
  g.fillStyle=zxTheme.p.gold;g.font='bold 32px sans-serif'
  g.fillText('第 '+a.number+' 页   ·   '+a.branch+'   '+({guide:'讲解',note:'批注',black:'自由黑板'}[a.mode]||'')+'   '+(shot.title||''),28,44,w-56)
  if(!vector)return {w,h:c.height,blob:await base.printImage(c,base.lines)}
  return {w,h:c.height,lines:base.lines,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.97))}
 }
 async function details(a,include=true){
  const shot=await get(a.base+'|'+a.branch),result=[]
  for(const f of shot?.frame.details||[]){
   if(!include&&f.optional)continue
   const frame=zxMedia.frame(f,shot.theme)
   const out=await live.composite(frame,include)
   // These pages are rasterized. Diagram strokes are already in the bitmap.
   result.push({w:out.w,h:out.h,blob:out.blob})
  }
  return result
 }
 async function openPDF(){
  if(exporting)return
  finishInk();sync();persist();clearTimeout(timer);exporting=true
  try{
   main.getBoundingClientRect()
   await document.fonts.ready
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   await Promise.all([...main.querySelectorAll('img')].filter(img=>img.clientWidth).map(img=>img.decode()))
   if(!await snapshot(true))throw Error('本分图缺少原版快照，未使用当前页替代')
  }catch(e){exporting=false;console.error(e);alert(e.message||'图片未就绪，请重试');return}
  const dlg=document.createElement('dialog');dlg.className='atlasPDF'
  dlg.innerHTML='<h3>导出'+zxTheme.p.name+' PDF</h3><select>'+['当前图','本题全部已批注图','本课全部标注页'].map((s,i)=>{
   const v=['one','question','course'][i],n=pages(v).length
   return '<option value="'+v+'" '+(!n?'disabled':'')+'>'+s+' · '+n+' 页</option>'
  }).join('')+'</select><p></p><button>取消</button> <button>生成 PDF</button> <a hidden>下载</a>'
  window.zxBook?.exports(dlg)
  document.body.append(dlg);dlg.showModal()
  dlg.onclose=()=>{exporting=false;if(link.href)URL.revokeObjectURL(link.href);dlg.remove()}
  const [cancel,ok]=dlg.querySelectorAll('button'),link=dlg.querySelector('a'),status=dlg.querySelector('p')
  cancel.onclick=()=>dlg.close()
  const theme=zxTheme.id,scope=dlg.querySelector('select')
  function checkTheme(){
   if(theme!==zxTheme.id)throw Error('主题已更改，请重新打开导出窗口')
  }
  async function validate(){
   checkTheme()
   const all=pages(scope.value)
   for(const a of all){
    const branch=a.branch
    const shot=await get(a.base+'|'+branch)
    if(!shot)throw Error('缺少快照，请重开第'+a.number+'页 '+branch)
    if(!shot.theme&&zxTheme.light&&shot.frame.ops.some(([,k,v])=>k==='image'&&typeof v[0]==='string'&&v[0].startsWith('data:image/png')&&!v[5]))
      throw Error('第'+a.number+'页 '+branch+' 有旧版位图，原件保留。请用深海夜蓝导出或重新打开该图后再导出。')
   }
   return all
  }
  scope.onchange=()=>{status.textContent='';validate().catch(e=>status.textContent=e.message)}
  scope.onchange()
  const steps=document.createElement('input');steps.type='checkbox';steps.checked=true
  if(!active.tri){
   const label=document.createElement('label');label.style.display='block';label.style.marginTop='12px'
   label.append(steps,' 包含已展开的讲解');status.before(label)
  }
  if($('#prints')){
   const print=document.createElement('button');print.textContent='备用打印'
   dlg.append(print)
   print.onclick=async()=>{
    print.disabled=true
    try{
     const target=$('#prints')
     for(const img of target.querySelectorAll('img'))URL.revokeObjectURL(img.src)
     target.replaceChildren()
     for(const a of await validate()){
      for(const page of [await sheet(a,steps.checked),...await details(a,steps.checked)]){
       const pic=new Image();pic.src=URL.createObjectURL(page.blob);target.append(pic);await pic.decode()
      }
     }
     checkTheme();dlg.close();window.print()
    }catch(e){status.textContent=e.message}finally{print.disabled=false}
   }
  }
  ok.onclick=async()=>{
   ok.disabled=true
   try{
    const imgs=[],all=await validate()
    for(const a of all){status.textContent='合成 '+(imgs.length+1)+' / '+all.length;imgs.push(await sheet(a,steps.checked,true));imgs.push(...await details(a,steps.checked))}
    checkTheme();link.href=URL.createObjectURL(live.makePDF(imgs));link.download=document.title+'-课堂板书.pdf';link.hidden=false;link.click()
    status.textContent='已生成 '+imgs.length+' 页'
   }catch(e){status.textContent=e.message;console.error(e)}finally{ok.disabled=false}
  }
 }
 return {layout,frozen,select,fork,original,finish:finishInk,freeze(){pinned.add(active.base)},describe,readView,applyView,pages,sheet,details,makeBookPDF:images=>live.makePDF(images),
  pause(){finishInk();sync();persist();return snapshot(true)},sync,commit,render,marks,setMarks,persist,save,undo,has:()=>active&&has(active),canUndo:()=>!!active&&(undoClear?.key===key()||list().some(v=>visible(v))),pdf:v=>live=v,snapshot}
}

;(function projection(course){
 const solid=['poly','rev'].includes(course),tri=course==='tri',root=document.documentElement
 const $=s=>document.querySelector(s),names=['标准','大','特大'],sizes='zx:lesson-size:1'
 const read=k=>{try{return localStorage.getItem(k)}catch{}}
 const write=(k,v)=>{try{localStorage.setItem(k,v)}catch{alert('浏览器未保存偏好，本次仍可用。')}}
 let level=Number(read(sizes))||0
 if(!names[level])level=0
 function font(n){
  root.dataset.zxSize=n
  for(const [role,min] of Object.entries({body:[18,22,26],option:[17,20,24],label:[16,19,22],small:[14,16,18]})){
   const r=min[n]/18
   root.style.setProperty('--zx-'+role,'clamp('+min[n]+'px,min('+1.52*r+'vw,'+2.75*r+'vh),'+[34,40,46][n]+'px)')
  }
 }
 font(level)
 addEventListener('load',()=>setTimeout(init,0))
 function init(){
  if(!window.atlas?.describe()){setTimeout(init,80);return}
  const main=$('#main'),left=main.querySelector('section'),right=main.querySelectorAll(':scope>section')[1]
  const btn=$('#btn-projector,#zoom'),bar=$('#splitter')||document.createElement('div')
  const dialog=document.createElement('dialog'),wake=document.createElement('button'),cover=document.createElement('div')
  const session=new Map(),atlas=window.atlas
  bar.id='splitter';bar.tabIndex=0;bar.setAttribute('role','separator');bar.setAttribute('aria-orientation','vertical')
  bar.title='拖动调宽 · 双击或 Home 复位';bar.setAttribute('aria-label',bar.title)
  if(!bar.isConnected)main.append(bar)
  cover.id='zxOriginal';cover.hidden=true;main.append(cover)
  dialog.id='zxDisplay';wake.id='zxWake';wake.textContent='退出纯净';wake.hidden=true
  document.body.append(dialog,wake)
  // Keep the original controls and listeners, including the notebook and fullscreen handlers.
  const header=$('body>header'),more=document.createElement('button'),fold=document.createElement('div')
  const caption=document.createElement('span'),slots=new Map()
  caption.id='zxCaption';caption.textContent=$('.brand h1,header strong')?.textContent.trim()||document.title
  more.id='zxMoreTools';more.setAttribute('aria-controls','zxFold')
  fold.id='zxFold'
  function expand(open){
   fold.hidden=!open
   more.textContent=open?'收起 ▴':'工具 ▾'
   more.setAttribute('aria-expanded',String(open))
  }
  more.onclick=()=>expand(fold.hidden)
  document.addEventListener('pointerdown',e=>{
   if(!fold.hidden&&!fold.contains(e.target)&&!more.contains(e.target))expand(false)
  },true)
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!fold.hidden){expand(false);more.focus()}},true)
  fold.addEventListener('click',e=>{
   if(e.target.closest('button')&&!e.target.closest('#pens'))expand(false)
  })
  function move(el,host){
   if(!el)return
   if(!slots.has(el)){
    const slot=document.createComment('toolbar')
    el.before(slot);slots.set(el,slot)
   }
   host.append(el)
  }
  let layoutMode
  function toolbar(){
   const mode=innerWidth<560?'small':innerWidth<=980||!wake.hidden?'compact':'normal'
   if(layoutMode===mode)return
   layoutMode=mode;expand(false)
   for(const [el,slot] of slots)slot.replaceWith(el)
   slots.clear();fold.remove();more.remove();caption.remove()
   header.classList.toggle('zxCompact',mode!=='normal')
   if(mode==='normal')return
   const full=header.querySelector('#btn-full,#screen,button[onclick*="full("]')
   const nav=header.querySelector('#btn-dir,button[onclick*="menu.showModal"]')
   const notes=$('#zxNotes')
   for(const node of [...header.children])move(node,fold)
   header.append(caption)
   if(mode==='compact'){move(nav,header);move(notes,header);move(full,header)}
   move(btn,header);header.append(more);move(wake,header);header.append(fold)
  }
  toolbar()
  addEventListener('resize',toolbar)
  document.addEventListener('fullscreenchange',toolbar)
  btn.title='字号与分栏';btn.setAttribute('aria-haspopup','dialog')
  btn.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();menu()},true)
  let lastStep,drag,raf,cols,kind,page,ratio,W,shown,token,lastTap=0
  const minRight=solid?340:tri?382:342
  const pref=()=>window.zxPrefix+'columns/'+kind
  const clamp=v=>Math.max(322,Math.min(W-minRight,v))
  function arrangement(){
   return solid?(main.classList.contains('solution')?'solution':'model'):tri?'triangle':right.contains($('#board'))&&!$('#board').hidden?'board':'plot'
  }
  function dimensions(){
   const css=getComputedStyle(main),pad=parseFloat(css.paddingLeft),gap=solid?6:parseFloat(css.columnGap)||6
   if(!solid){
    main.style.setProperty('--zx-top',css.paddingTop)
    main.style.setProperty('--zx-bottom',css.paddingBottom)
   }
   W=main.clientWidth-pad-parseFloat(css.paddingRight)-gap
   kind=arrangement()
   page=atlas.layout().base+'/'+kind
   cols=getComputedStyle(right).display!=='none'&&getComputedStyle(left).display!=='none'
   const stack=cols&&(W<322+minRight||solid&&innerWidth<=900)
   main.toggleAttribute('data-stack',stack)
   cols=cols&&!stack
   main.toggleAttribute('data-columns',cols)
   return {gap,pad}
  }
  function update(){
   raf=0
   const {gap,pad}=dimensions(),l=atlas.layout(),saved=l.saved
   if(drag&&interrupted())cancel()
   shown=saved?.level??level;font(shown)
   btn.textContent='字号 · '+names[shown]
   const natural=solid?(kind==='solution'?Math.min(.52,780/W):Math.min(innerWidth<=1180 ? .42 : .44,680/W)):tri ? .44 : .43
   ratio=saved?.ratio??session.get(page)??(Number(read(pref()))||natural)
   if(cols){
    const x=clamp(W*ratio)
    main.style.setProperty('--zx-left',x+'px')
    main.style.setProperty('--zx-line',pad+x+gap/2-3+'px')
    bar.setAttribute('aria-valuenow',Math.round(x/W*100))
    bar.setAttribute('aria-valuetext','左栏 '+Math.round(x/W*100)+'%')
   }
   original(l)
   requestAnimationFrame(fit)
  }
  function fit(){
   if(!cover.hidden)return
   const step=main.querySelector('.solstep.open.on')
   if(step&&step!==lastStep&&!atlas.layout().protected){
    const list=step.closest('.sollist'),content=$('#content')
    list.scrollTop+=step.getBoundingClientRect().top-list.getBoundingClientRect().top
    const b=step.getBoundingClientRect(),r=content.getBoundingClientRect()
    content.scrollTop+=Math.max(0,Math.min(b.bottom,b.top+list.clientHeight)-r.bottom+8)
   }
   lastStep=step
   for(const el of main.querySelectorAll(':is(#sheet,#content,#board,#stem,#opts) :is(.katex,m,f)')){
    if(el.matches('f')&&el.closest('m')||!el.offsetWidth)continue
    const line=el.closest('.opt-text,.opts button,.line>div,.sstext,.q-stem,#stem,#opts>div,#board>div,.prop>span,.lead,.defbox,#sheet,#content,#board')
    if(!line?.clientWidth)continue
    const css=getComputedStyle(line),w=line.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)-10
    el.style.removeProperty('font-size')
    const size=parseFloat(getComputedStyle(el).fontSize)
    let width=el.offsetWidth
    if(el.matches('.katex'))width=Math.max(...Array.from(el.querySelectorAll('.base'),b=>b.offsetWidth),width)
    if(w>0&&width>w)el.style.setProperty('font-size',size*w/width+'px','important')
   }
   const fig=$('#fig')
   if(fig?.clientHeight){
    const s=fig.getScreenCTM()?.a
    if(s>0)fig.style.setProperty('--zx-svg',parseFloat(getComputedStyle($('#mode')||btn).fontSize)/s+'px')
   }
  }
  function queue(){if(!raf)raf=requestAnimationFrame(update)}
  function original(l){
   const frozen=atlas.frozen()
   main.toggleAttribute('data-frozen',l.protected)
   if(!frozen){token=null;cover.hidden=true;cover.replaceChildren();return}
   const key=l.base+'|'+l.branch+'|'+zxTheme.id+'|'+$('#overlay').style.opacity
   if(token===key)return
   token=key;cover.hidden=false
   const action=document.createElement('button');action.textContent='原版等比查看 · 调整布局';action.onclick=menu
   cover.replaceChildren('正在读取原版…',action)
   atlas.original().then(pic=>{
    if(token!==key)return
    const img=new Image();img.alt='原版快照';img.src=URL.createObjectURL(pic.blob)
    img.onload=img.onerror=()=>URL.revokeObjectURL(img.src)
    cover.replaceChildren(img,action)
   }).catch(()=>{if(token===key)cover.replaceChildren('缺少本分图快照，无法精确定位。原件已保留。',action)})
  }
  function close(){if(dialog.open)dialog.close()}
  function change(fn){
   atlas.finish()
   if(!atlas.layout().protected){close();fn();update();return}
   dialog.innerHTML='<b>此题已有笔迹</b><p>保留所有分图和共享笔迹的原版布局。重排会新建无墨副本，可从字号菜单找回原版。</p><div><button autofocus>保留原版</button><button>新建无墨副本</button></div>'
   const [stay,copy]=dialog.querySelectorAll('button')
   stay.onclick=()=>{close();atlas.freeze();update()}
   copy.onclick=()=>{close();atlas.fork();update();fn();update()}
   if(!dialog.open)dialog.showModal()
   stay.focus()
  }
  function setRatio(v){change(()=>session.set(page,v))}
  function reset(){change(()=>{session.delete(page);try{localStorage.removeItem(pref())}catch{}})}
  function clean(on){
   close();wake.hidden=!on;toolbar();document.body.classList.toggle('zxClean',on)
   window.zxClean?.(on)
   queue()
  }
  wake.onclick=()=>clean(false)
  function menu(){
   cancel()
   update()
   dialog.innerHTML='<b>字号　'+names[shown]+'</b><div>'+names.map((n,i)=>'<button aria-pressed="'+(i===shown)+'">'+n+'</button>').join('')+'<button>恢复默认</button></div><b>分栏　'+(cols?bar.getAttribute('aria-valuetext'):'当前单栏')+'</b><div><button>恢复比例</button><button>设为本课默认</button></div><small>图形缩放请用图区的缩放控件，字号只调整文字。</small><div><button class="primary">'+(wake.hidden?'纯净投影':'退出纯净')+'</button><button>完成</button></div><details><summary>扩展显示指引</summary><small>连接外屏后在系统显示设置选择扩展，将课程窗口移到外屏，再开启全屏和纯净投影。镜像模式保持原屏比例，屏幕比例不同时系统可能留黑边，网页无法消除。</small></details>'
   const buttons=dialog.querySelectorAll('button')
   buttons.forEach((b,i)=>{if(i<4)b.onclick=()=>change(()=>{level=i%3;write(sizes,level)})})
   buttons[4].disabled=buttons[5].disabled=!cols
   buttons[4].onclick=reset;buttons[5].onclick=()=>{write(pref(),left.getBoundingClientRect().width/W);close()}
   buttons[6].onclick=()=>clean(wake.hidden);buttons[7].onclick=close
   const l=atlas.layout(),lens=$('#lens'),locked=$('#viewLock')?.getAttribute('aria-pressed')==='true'
   const message=dialog.querySelector('small')
   if((tri||lens?.offsetWidth)&&atlas.describe().mode!=='black'){
    const zoom=document.createElement('div')
    const factor=()=>tri?atlas.readView().zoom:atlas.readView().zoomLab
    const render=()=>message.textContent='图形缩放　'+Math.round(factor()*100)+'%'+(locked?' · 视角已锁定':l.protected?' · 原版已保护':'')
    for(const [label,by] of [['缩小',-1],['放大',1],['缩放复位',0]]){
     const b=document.createElement('button');b.textContent=label
     b.disabled=locked||l.protected
     b.onclick=()=>{
      if(tri)window.zxZoom(by?factor()+by*.1:1)
      else lens.querySelector('[aria-label="'+label+'"]').click()
      render()
     }
     zoom.append(b)
    }
    render();message.after(zoom)
   }else message.textContent='本页没有可缩放的图形。'
   if(l.protected){
    const copy=document.createElement('button')
    copy.textContent='另建无墨副本'
    copy.onclick=()=>change(()=>{})
    dialog.append(copy)
   }
   for(const id of l.versions){
    if(id===l.base)continue
    const b=document.createElement('button');b.textContent=id===l.root?'找回原版':'副本 '+id.split('~').pop()
    b.onclick=()=>{close();atlas.select(id);update()};dialog.append(b)
   }
   if(!dialog.open)dialog.showModal()
  }
  function cancel(){
   if(!drag)return
   const {id}=drag;drag=null;bar.style.translate='';bar.removeAttribute('data-zx-dragging')
   if(bar.hasPointerCapture(id))bar.releasePointerCapture(id)
  }
  function identity(){
   const a=atlas.describe()
   return JSON.stringify([atlas.layout().base,a?.branch,a?.legacy,arrangement(),main.clientWidth,main.clientHeight])
  }
  function interrupted(){
   return !cols||main.hasAttribute('data-writing')||drag.origin!==identity()||!!$('dialog[open]')
  }
  for(const event of ['blur','pagehide','orientationchange'])addEventListener(event,cancel)
  for(const event of ['resize','scroll'])window.visualViewport?.addEventListener(event,cancel)
  document.addEventListener('visibilitychange',cancel)
  document.addEventListener('fullscreenchange',cancel)
  new MutationObserver(()=>{if(drag&&interrupted())cancel()}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','data-writing','data-mode','data-page','data-columns']})
  function pointer(e){
   if(e.type==='pointerdown'&&drag&&e.pointerId!==drag.id){cancel();return}
   if(drag&&e.pointerId===drag.id&&e.target!==bar&&e.type!=='pointermove'){cancel();return}
   if(e.target!==bar)return
   e.stopImmediatePropagation();e.preventDefault()
   if(e.type==='pointerdown'){
    if(!cols||!e.isPrimary||e.button!==0||main.hasAttribute('data-writing'))return
    bar.focus({preventScroll:true});bar.setPointerCapture(e.pointerId);bar.setAttribute('data-zx-dragging','')
    drag={id:e.pointerId,start:e.clientX,w:left.getBoundingClientRect().width,page,origin:identity()}
   }else if(drag&&drag.id===e.pointerId){
    if(e.type!=='pointermove'&&e.type!=='pointerup'||interrupted()){cancel();return}
    const {start,w,page:old}=drag,x=clamp(w+e.clientX-start)
    if(e.type==='pointermove'){bar.style.translate=(x-w)+'px';return}
    cancel()
    if(e.type!=='pointerup'||old!==page)return
    if(Math.abs(x-w)>1){lastTap=0;setRatio(x/W)}
    else if(Date.now()-lastTap<350){lastTap=0;reset()}else lastTap=Date.now()
   }
  }
  for(const ev of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])window.addEventListener(ev,pointer,true)
  bar.ondblclick=e=>{e.preventDefault();if(lastTap)reset()}
  bar.onkeydown=e=>{
   if(!['Home','ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   cancel();if(main.hasAttribute('data-writing')||!cols)return
   if(e.key==='Home')reset();else setRatio(clamp(left.getBoundingClientRect().width+(e.key==='ArrowLeft'?-12:12))/W)
  }
  function tools(){main.toggleAttribute('data-writing',$('#overlay').style.pointerEvents==='auto'||main.classList.contains('zxTap'))}
  new MutationObserver(()=>{tools();queue()}).observe($('#overlay'),{attributes:true,attributeFilter:['style']});tools()
  new MutationObserver(()=>{tools();queue()}).observe(main,{attributes:true,attributeFilter:['class','data-mode']})
  new MutationObserver(queue).observe(left,{childList:true,subtree:true})
  new ResizeObserver(queue).observe(main)
  addEventListener('resize',()=>{cancel();queue()})
  addEventListener('keydown',e=>{if(drag&&e.key==='Escape')cancel();else if(e.key==='Escape'&&!wake.hidden&&!dialog.open)clean(false)})
  document.fonts.ready.then(queue)
  zxTheme.listen(queue)
  window.zxProjection={queue,refresh(){token=null;update()},record:()=>({level:shown,ratio,w:main.clientWidth,h:main.clientHeight,vw:innerWidth,vh:innerHeight,kind,scroll:['#content','#sheet','#board','#triQuestion','.q-card','.sollist'].map(s=>$(s)?.scrollTop||0)})}
  update()
 }
})("poly")
;(function installBook(course){
const $=s=>document.querySelector(s),W=1024,block=512,uid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random()
const session=uid(),solid=course==='poly'||course==='rev',tri=course==='tri'
let db,broken=false,loaded=false,queue=Promise.resolve(),rev=0,book={links:[],x:0,y:0,z:1,only:false,grid:true},strokes=[],index=new Map()
let panel,root,board,button,ctx,tool='pen',slot=0,source,active,scale,redraw,space=false,palm=0,saveTimer
const get=s=>root.querySelector(s),clamp=(a,b,c)=>Math.max(b,Math.min(a,c))
const open=()=>!!panel?.open
const status=s=>{get('output').textContent=broken?'仅暂存 · 请下载备份':s}
function fail(e){
 broken=true;console.warn('笔记未保存',e)
 status('仅暂存 · 请下载备份');get('output').style.color='var(--zx-red,#ff8296)'
}
function addIndex(s,map=index){
 for(let i=Math.floor(s.lo/block);i<=Math.floor(s.hi/block);i++){
  if(!map.has(i))map.set(i,[])
  map.get(i).push(s)
 }
}
function rebuild(){index.clear();for(const s of strokes)addIndex(s)}
function range(map,a,b){
 const seen=new Set()
 for(let i=Math.floor(a/block);i<=Math.floor(b/block);i++)
  for(const s of map.get(i)||[])if(s.lo<=b&&s.hi>=a)seen.add(s)
 return [...seen].sort((a,b)=>a.seq-b.seq)
}
const complete=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('版本冲突'))})
async function load(){
 if(loaded)return
 status('正在读取')
 try{
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open(window.zxPrefix+'notebooks',1)
   req.onupgradeneeded=()=>{for(const k of ['meta','strokes','journal','checkpoints'])req.result.createObjectStore(k)}
   req.onsuccess=()=>resolve(req.result);req.onerror=req.onblocked=()=>reject(Error('无法打开笔记库'))
  })
  db.onversionchange=()=>{db.close();fail(Error('版本已更改'))}
  const tx=db.transaction(['meta','strokes','journal','checkpoints']),meta=tx.objectStore('meta').get(course),all=tx.objectStore('strokes').getAll(),logs=tx.objectStore('journal').getAll()
  const checkpoints=tx.objectStore('checkpoints').getAll()
  await complete(tx)
  if(meta.result){
   if(meta.result.version!==1)throw Error('笔记格式需要升级')
   book=meta.result;rev=book.rev
  }
  strokes=all.result.sort((a,b)=>a.seq-b.seq);rebuild()
  loaded=true;status('已保存')
  for(const checkpoint of checkpoints.result){
   if(!checkpoint.conflict||!confirm('发现其他窗口的冲突副本，下载备份另存？'))continue
   await backup(checkpoint.book,checkpoint.strokes)
  }
  for(const s of logs.result)if(Date.now()-s.time>60000&&!strokes.some(t=>t.id===s.id)&&confirm('检测到中断的书写，恢复这一笔？'))append(s)
 }catch(e){fail(e)}
 loaded=true
}
function save(add,remove,replace=false){
 if(!loaded||broken)return queue
 clearTimeout(saveTimer)
 status('保存中…')
 const next=structuredClone({...book,writer:session,rev:++rev,version:1}),list=replace?strokes.slice():null
 queue=queue.then(async()=>{
  if(broken)return
  let conflict=false
  const tx=db.transaction(['meta','strokes','journal','checkpoints'],'readwrite'),meta=tx.objectStore('meta'),store=tx.objectStore('strokes'),check=meta.get(course)
  check.onsuccess=()=>{
   if((check.result?.rev||0)!==next.rev-1){
    conflict=true
    tx.objectStore('checkpoints').put({conflict:true,book,strokes},'conflict:'+session)
    return
   }
   if(list){store.clear();for(const s of list)store.put(s,s.id)}
   if(remove)store.delete(remove.id)
   if(add){store.put(add,add.id);tx.objectStore('journal').delete(add.id)}
   meta.put(next,course)
   if(next.rev%32===0)tx.objectStore('checkpoints').put(next,course)
  }
  await complete(tx)
  if(conflict)throw Error('其他窗口已写入，已保留冲突副本')
  if(rev===next.rev)status('已保存')
 }).catch(fail)
 return queue
}
// Each operation owns its original path. Erasing is an ordered alpha mask.
function append(s){
 s.seq=(strokes.at(-1)?.seq||0)+1
 strokes.push(s);addIndex(s);save(s)
}
function scrollSave(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>save(),300)}
function ink(g,s,p){
 const a=s.points
 if(!a.length)return
 g.globalCompositeOperation=s.tool==='erase'?'destination-out':'source-over'
 g.globalAlpha=s.tool==='marker'&&p===zxPalette.themes.dark ? .39:1
 g.strokeStyle=g.fillStyle=s.tool==='marker'?p.marker:p.pen[s.slot]
 g.lineWidth=s.width;g.lineCap=g.lineJoin='round'
 g.beginPath()
 if(a.length===1){g.arc(a[0][0],a[0][1],s.width/2,0,Math.PI*2);g.fill()}
 else{g.moveTo(...a[0].slice(0,2));for(let j=1;j<a.length;j++)g.lineTo(a[j][0],a[j][1]);g.stroke()}
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
}
function paper(g,p,x,y,w,h,grid){
 g.save();g.globalCompositeOperation='destination-over'
 if(grid){
  g.strokeStyle=p.grid||'#203447';g.lineWidth=.8;g.beginPath()
  for(let i=Math.ceil(x/32)*32;i<=x+w;i+=32){g.moveTo(i,y);g.lineTo(i,y+h)}
  for(let i=Math.ceil(y/32)*32;i<=y+h;i+=32){g.moveTo(x,i);g.lineTo(x+w,i)}
  g.stroke()
 }
 g.fillStyle=p.page;g.fillRect(x,y,w,h);g.restore()
}
function paint(){
 redraw=0;if(!open())return
 const w=board.clientWidth,h=board.clientHeight,d=Math.min(3,devicePixelRatio),{x,y,z}=book
 scale=w/W*z
 if(!scale)return
 if(board.width!==Math.round(w*d)||board.height!==Math.round(h*d)){board.width=Math.round(w*d);board.height=Math.round(h*d)}
 ctx.resetTransform();ctx.clearRect(0,0,board.width,board.height)
 ctx.scale(d*scale,d*scale);ctx.translate(-x,-y)
 for(const s of range(index,y,y+h/scale))ink(ctx,s,zxTheme.p)
 if(active)ink(ctx,active,zxTheme.p)
 paper(ctx,zxTheme.p,x,y,w/scale,h/scale,book.grid)
 get('#pos').textContent=Math.round(z*100)+'% · '+Math.round(y)
 get('#undo').disabled=!strokes.length
}
function refresh(){if(!redraw)redraw=requestAnimationFrame(paint)}
function move(x,y,z=book.z){
 book.z=z;book.x=clamp(x,0,W-W/z);book.y=Math.max(0,y)
 scale=board.clientWidth/W*z
 refresh();scrollSave()
}
const fingers=new Map()
function finish(discard=false){
 if(active){
  if(!discard)append(active)
  else if(db&&!broken)db.transaction('journal','readwrite').objectStore('journal').delete(active.id)
  if(active.kind==='pen')palm=performance.now()+320
  active=null;refresh()
 }
}
function release(){
 for(const id of fingers.keys())if(board.hasPointerCapture(id))board.releasePointerCapture(id)
 fingers.clear()
}
function reset(){finish();release();space=false}
function point(e){
 const r=board.getBoundingClientRect()
 return [e.clientX-r.x,e.clientY-r.y]
}
function sample(e){
 const [x,y]=point(e),v=[x/scale+book.x,y/scale+book.y,e.pressure,e.timeStamp],s=active,last=s.points.at(-1)
 if(last&&Math.hypot(last[0]-v[0],last[1]-v[1])<.15)return
 s.points.push(v);s.lo=Math.min(s.lo,v[1]-s.width/2-2);s.hi=Math.max(s.hi,v[1]+s.width/2+2)
 if(s.points.length%128===0&&db&&!broken){
  try{const tx=db.transaction('journal','readwrite');tx.objectStore('journal').put(s,s.id);complete(tx).catch(fail)}catch(e){fail(e)}
 }
}
function gesture(){
 const [a,b=a]=fingers.values()
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]
}
function input(){
 board.onpointerdown=e=>{
  board.focus({preventScroll:true})
  if(!loaded||e.button>1||!scale)return
  const kind=e.pointerType,id=e.pointerId
  if(kind==='touch'&&(performance.now()<palm||active?.kind==='pen')){e.preventDefault();return}
  if(kind==='pen'){finish(active?.kind==='touch'&&performance.now()-active.start<180);release()}
  board.setPointerCapture(id);fingers.set(id,point(e))
  if(fingers.size>1){finish(active?.kind==='touch'&&performance.now()-active.start<180);return}
  if(space||e.button===1||tool==='hand'||book.only&&kind!=='pen')return
  active={id:uid(),pointer:id,kind,tool,slot,width:tool==='pen'?3:tool==='marker'?24:32,lo:Infinity,hi:-Infinity,start:performance.now(),time:Date.now(),points:[]}
  sample(e);refresh()
 }
 board.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  const [x,y,d]=gesture();fingers.set(e.pointerId,point(e))
  if(active){
   if(active.pointer!==e.pointerId)return
   const samples=e.getCoalescedEvents?.()
   for(const t of samples?.length?samples:[e])sample(t)
   refresh()
  }else{
   const [a,b,r]=gesture(),z=clamp(book.z*r/d,1,4),next=scale*z/book.z
   move(book.x+x/scale-a/next,book.y+y/scale-b/next,z)
  }
 }
 board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
  if(!fingers.delete(e.pointerId))return
  if(active?.pointer===e.pointerId){if(e.type==='pointerup')sample(e);finish(e.type==='pointercancel'&&active.kind==='touch'&&active.points.length===1)}
 }
 board.onwheel=e=>{
  e.preventDefault();if(active)return
  const [x,y]=point(e),z=clamp(book.z*Math.exp(-e.deltaY*.002),1,4),f=(1-book.z/z)/scale
  if(e.ctrlKey)move(book.x+x*f,book.y+y*f,z)
  else move(book.x+e.deltaX/scale,book.y+e.deltaY*(e.deltaMode?20:1)/scale)
 }
}


const px=8,margin=12*px,factor=186*px/W,H=253*px
// All cuts are integer device rows in a single document raster.
function paginate(map,p){
 const bands=[]
 for(const i of [...map.keys()].sort((a,b)=>a-b)){
  const a=i*block,b=a+block,items=map.get(i)
  if(b<=0)continue
  if(items.some(s=>s.tool==='erase')){
   const c=document.createElement('canvas');c.width=W;c.height=block
   const g=c.getContext('2d',{willReadFrequently:true});g.translate(0,-a)
   for(const s of items)ink(g,s,p)
   const data=new Uint32Array(g.getImageData(0,0,W,block).data.buffer)
   let start=-1
   for(let y=0;y<=block;y++){
    const on=y<block&&data.subarray(y*W,(y+1)*W).some(v=>v)
    if(on&&start<0)start=y
    if(!on&&start>=0){bands.push([a+start-2,a+y+2]);start=-1}
   }
   c.width=0
  }else for(const s of items)bands.push([Math.max(a,s.lo),Math.min(b,s.hi)])
 }
 const merged=[]
 for(const [l,r] of bands.sort((a,b)=>a[0]-b[0])){
  const prev=merged.at(-1),lo=Math.floor(l*factor),hi=Math.ceil(r*factor)
  if(prev&&prev[1]>=lo)prev[1]=Math.max(hi,prev[1])
  else merged.push([lo,hi])
 }
 const end=merged.at(-1)?.[1]||0,pages=[]
 let j=0
 for(let y=0;y<end;){
  let cut=Math.min(y+H,end)
  if(cut<end){
   let left=y+Math.ceil(.85*H),best=0
   while(j<merged.length&&merged[j][1]<left)j++
   for(let i=j;i<merged.length&&merged[i][0]<cut;i++){
    const [a,b]=merged[i]
    if(a-left>=8)best=Math.floor((left+a)/2)
    left=Math.max(left,b)
   }
   if(left>cut&&best)cut=best
  }
  pages.push([y,cut]);y=cut
 }
 return pages
}
async function pageImage(snapshot,i,number,total){
 const {map,p,links,grid,pages}=snapshot,[a,b]=pages[i]
 const c=document.createElement('canvas'),g=c.getContext('2d'),w=c.width=210*px,h=c.height=297*px
 g.save();g.translate(margin,margin+10*px);g.beginPath();g.rect(0,0,W*factor,b-a);g.clip()
 g.translate(0,-a);g.scale(factor,factor)
 for(const s of range(map,a/factor,b/factor))ink(g,s,p)
 paper(g,p,0,a/factor,W,(b-a)/factor,grid);g.restore()
 paper(g,p,0,0,w,h,false)
 g.fillStyle=p.text||p.pen[3];g.font='bold 32px sans-serif'
 const refs=links.filter(l=>l.y*factor>=a&&l.y*factor<b)
 if(!refs.length){const prior=links.filter(l=>l.y*factor<a).sort((a,b)=>b.y-a.y)[0];if(prior)refs.push(prior)}
 g.fillText(document.title+' · 课堂笔记',margin,margin+34,w-2*margin)
 g.font='26px sans-serif'
 g.fillText(refs.map(l=>'第 '+l.number+' 页 '+l.branch).join(' / '),margin,h-margin-4,w-2*margin-230)
 g.textAlign='right';g.fillText(number+' / '+total,w-margin,h-margin-4)
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.94));c.width=0
 if(!blob)throw Error('内存不足，请重试')
 return {w,h,blob,a4:true}
}
const urls=[]
function clearLinks(){get('#results').replaceChildren();while(urls.length)URL.revokeObjectURL(urls.pop())}
function download(blob,name,host){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);urls.push(a.href)
 a.textContent=name;a.download=name;host.append(a);a.click()
}
async function output(mixed,print=false){
 reset()
 await queue
 const map=new Map();for(const s of strokes)addIndex(s,map)
 const p=zxTheme.p,snapshot={map,p,links:book.links.slice(),grid:book.grid,pages:paginate(map,p)}
 const sheets=mixed?atlas.pages('course'):[],total=sheets.length+snapshot.pages.length
 if(!total){status('没有可导出的笔迹');return}
 const box=get('#results');clearLinks()
 const cancel=get('#cancel');cancel.hidden=false;cancel.onclick=()=>cancel.hidden=true
 get('#actions').disabled=true;get('nav').querySelectorAll('button:not(#cancel),select,input').forEach(el=>el.disabled=true);board.style.pointerEvents='none'
 try{
  for(let start=0;start<total;start+=32){
   const imgs=[]
   for(let j=start;j<Math.min(total,start+32);j++){
    if(cancel.hidden||!open())return
    if(p!==zxTheme.p)throw Error('主题已变化，请重试')
    status('合成 '+(j+1)+' / '+total)
    imgs.push(j<sheets.length?await atlas.sheet(sheets[j],true,!print):await pageImage(snapshot,j-sheets.length,j+1,total))
    if(j<sheets.length)imgs.push(...await atlas.details(sheets[j]))
   }
   if(print){
    const f=document.createElement('iframe');f.style.cssText='position:fixed;left:-200vw;width:210mm;height:297mm';root.append(f)
    const doc=f.contentDocument
    doc.head.innerHTML='<style>@page{size:A4;margin:0}body{margin:0}img{display:block;width:210mm;height:296.9mm;object-fit:contain;break-after:page}img:last-child{break-after:auto}@page slide{size:A4 landscape;margin:0}img.slide{page:slide;width:297mm;height:209.9mm}</style>'
    for(const img of imgs){
     const el=doc.createElement('img');if(!img.a4)el.className='slide';el.src=URL.createObjectURL(img.blob);urls.push(el.src);doc.body.append(el);await el.decode()
    }
    f.contentWindow.onafterprint=()=>setTimeout(()=>f.remove(),100)
    f.contentWindow.print()
   }else download(atlas.makeBookPDF(imgs),(mixed?'有迹讲义及笔记':'课堂笔记')+'-'+(start+1)+'至'+(start+imgs.length)+'.pdf',box)
  }
  status('共 '+total+' 页 · '+Math.ceil(total/32)+' 卷')
 }catch(e){status(e.message);console.error(e)}
 finally{cancel.hidden=true;get('nav').querySelectorAll('button,select,input').forEach(el=>el.disabled=false);links();get('#actions').disabled=false;board.style.pointerEvents=''}
}
function here(){
 const a=atlas.describe(),v=atlas.readView(),i=a.number-1
 const title=solid?window.__course.state.frame.lesson.title:tri?['唯一解','逐项判断','两解条件'][i]:rows[a.page-1][0]
 return {course,lessonId:solid?a.page:tri?['unique','judge','double'][i]:rows[a.page-1].lessonId,title,number:a.number,branch:a.branch,step:v.k??a.stage,view:v,version:1,route:course==='cosine'?mode:tri?useB:null}
}
function locate(l){
 if(!l||l.course!==course||l.version!==1)return -1
 if(solid)return window.__course.LESSONS.findIndex(t=>t.id===l.lessonId)
 if(tri)return ['unique','judge','double'].indexOf(l.lessonId)
 const id=rows.findIndex(row=>row.lessonId===l.lessonId)+1
 return course==='sine'?order.indexOf(id):id>=1&&id<=rows.length?id-1:-1
}
function links(){
 const list=get('select');list.replaceChildren();list.title='选择已关联的位置，或点定位跳转'
 for(const [i,l] of book.links.entries()){
  const o=new Option((l.lessonId===source.lessonId?'本页 · ':'')+l.number+' '+(l.title||l.branch)+' · '+Math.round(l.y)+(locate(l)<0?' 来源失效':''),i)
  list.append(o)
 }
 list.selectedIndex=book.links.findIndex(l=>l.lessonId===source.lessonId)
 if(list.selectedIndex<0&&book.links.length)list.selectedIndex=book.links.length-1
 if(!book.links.length)list.append(new Option('尚未关联',''))
 list.disabled=get('#jump').disabled=get('#return').disabled=!book.links.length
}
function goSource(){
 const l=book.links[get('select').selectedIndex],i=locate(l)
 if(i<0){status('来源已失效');return}
 close()
 if(solid){
  window.__course.go(i)
  window.__course.restoreParams(l.view.params)
  atlas.applyView(l.view)
 }
 else if(tri){go(i,l.step);if(i===1&&l.step===6)selectTrack(l.route,true);atlas.applyView(l.view)}
 else{
  go(i)
  if(course==='cosine'&&l.route!==mode)switchFigure(l.route)
  k=Math.min(l.step,steps.length);if(hasLab)atlas.applyView(l.view);render();if(hasLab)draw()
 }
}
function sync(){
 for(const el of root.querySelectorAll('[data-tool]'))el.setAttribute('aria-pressed',el.dataset.tool===tool&&(tool!=='pen'||+el.dataset.slot===slot))
 get('#only').setAttribute('aria-pressed',book.only)
 get('#grid').setAttribute('aria-pressed',book.grid)
 for(const el of root.querySelectorAll('[data-slot]'))el.style.color=zxTheme.p.pen[el.dataset.slot]
 refresh()
}
async function leave(){
 if(!loaded)return true
 if(open()){reset();clearTimeout(saveTimer);save()}
 const done=await Promise.race([queue.then(()=>!broken),new Promise(r=>setTimeout(()=>r(false),2500))])
 return done||confirm('笔记尚未保存，离开可能丢失。仍要离开吗？')
}
function close(){
 reset();clearTimeout(saveTimer);save()
 clearLinks();panel.close();button.setAttribute('aria-pressed','false');button.focus()
}
async function enter(action){
 if(!window.atlas?.describe())return
 source=here()
 panel.showModal();button.setAttribute('aria-pressed','true')
 get('#actions').disabled=true
 try{
  await document.fonts.ready
  await atlas.pause()
 }catch(e){console.warn(e);status('课堂快照未就绪')}
 await load()
 if(!open())return
 get('#actions').disabled=false
 links();sync();paint()
 if(action)output(action==='mixed')
}


const checksum=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))).join('-')
async function backup(book,strokes){
 const data=JSON.stringify({course,version:1,book,strokes})
 download(new Blob([JSON.stringify({data,checksum:await checksum(data)})],{type:'application/json'}),'笔记-'+course+'-'+Date.now()+'.json',get('#results'))
}
function setup(){
 if(window.zxBook)return
 const header=$('header'),before=solid?$('.topactions')?.firstElementChild:tri?$('#triModes'):$('#pens')
 if(!before||!window.atlas){setTimeout(setup,100);return}
 button=document.createElement('button');button.id='zxNotes';button.textContent='笔记页';button.setAttribute('aria-label','笔记页');button.setAttribute('aria-pressed','false')
 before.before(button)
 const css=document.createElement('style')
 css.textContent=`
 body header #zxNotes{width:72px!important;min-width:72px!important;height:44px!important;flex:0 0 72px!important;padding:0!important;font-size:15px!important;white-space:nowrap;outline-offset:2px;color:var(--zx-main,#75f4c8);border:1px solid currentColor;background:var(--zx-card,#101e2e)!important;border-radius:10px}
 header.zxTight :is(.brand,strong,#part){display:none!important}
 header.zxTiny #chaptertabs{display:none!important}
 body header.zxTiny #zxNotes{width:44px!important;min-width:44px!important;flex-basis:44px!important;font-size:0!important}
 header.zxTiny #zxNotes:before{content:"✎";font-size:22px}
 header.zxTiny,header.zxTiny>nav,header.zxTiny .topactions{flex-wrap:nowrap!important;overflow-x:auto;min-width:0}
 body dialog#zxNotebook[open]{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:var(--zx-page,#08101a);color:var(--zx-text,#edf7ff);display:block!important}
 #zxNotebook:not([open]){display:none!important}`
 document.head.append(css)
 const resize=()=>{
  header.classList.remove('zxTight','zxTiny')
  const overflow=()=>header.scrollWidth>header.clientWidth+1||header.offsetHeight>79||[...header.querySelectorAll('nav,.topactions,.brand')].some(n=>n.scrollWidth>n.clientWidth+2)
  if(overflow())header.classList.add('zxTight')
  if(overflow())header.classList.add('zxTiny')
 }
 const observer=new ResizeObserver(resize)
 observer.observe(header);observer.observe(before);document.fonts.ready.then(resize)
 document.addEventListener('fullscreenchange',resize)
 panel=document.createElement('dialog');panel.id='zxNotebook';panel.setAttribute('aria-label','课堂笔记');document.body.append(panel)

 const host=document.createElement('div');host.style.height='100%';panel.append(host);root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>
 *{box-sizing:border-box}
 section{height:100%;display:flex;flex-direction:column;font:15px/1.35 "Microsoft YaHei",sans-serif}
 :host,nav,fieldset,canvas,button{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-user-drag:none}
 input,select,label,output,a,#results{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
 nav,fieldset{touch-action:pan-x;display:flex;align-items:center;gap:6px;margin:0;padding:6px 9px;border:none;min-width:0;overflow:auto;background:var(--zx-card,#101e2e)}
 fieldset{gap:3px;border-bottom:1px solid var(--zx-edge,#2d4152)}
 button,select,label{background:transparent;border:1px solid var(--zx-edge,#405568);color:inherit;min-height:40px;padding:0 11px;border-radius:9px;white-space:nowrap;font:inherit;cursor:pointer;flex:none;display:inline-flex;align-items:center}
 select{background:var(--zx-card,#101e2e);max-width:155px;flex:1;min-width:80px}
 button:hover,button[aria-pressed=true],#back{border-color:var(--zx-main,#75f4c8);background:var(--zx-grid,#183c41)}
 button:disabled{opacity:.42}
 #back{width:72px;height:44px;justify-content:center;padding:0;font-weight:bold;color:var(--zx-main,#75f4c8)}
 [data-slot]{font-size:22px;justify-content:center;padding:0;width:44px;height:44px;touch-action:manipulation}
 button:focus-visible,label:focus-within{outline:2px solid var(--zx-main,#75f4c8);outline-offset:1px}
 #printOptions{justify-content:flex-end}
 @media(max-width:1060px){button,select,label{padding-inline:8px}#actions{padding-inline:6px}}
 @media(max-width:880px){
  nav,fieldset{gap:3px;padding-inline:5px;font-size:14px}
  button,select,label{padding-inline:6px}
  output{overflow:hidden;text-overflow:ellipsis;min-width:52px}
  #pos{font-size:12px}
 }
 output{margin-left:auto;color:var(--zx-main,#75f4c8);white-space:nowrap}
 canvas{width:100%;height:0;min-height:0;flex:1;touch-action:none;cursor:crosshair}
 #pos{font-size:13px;white-space:nowrap}
 a{color:var(--zx-main,#75f4c8);padding:5px 12px;display:inline-block}
 [hidden]{display:none!important}
 #results{max-height:12vh;overflow:auto}
 </style>
 <section><nav><button id="back">回课堂</button><button id="link">关联本页</button><select aria-label="笔记关联位置"></select><button id="jump">定位</button><button id="return">返回来源</button><button id="continue">继续书写</button><button id="backup">下载备份</button><label>导入<input type="file" accept=".json" hidden></label><output role="status"></output><button hidden id="cancel">取消</button></nav>
 <fieldset id="actions">${['橙','绿','红','墨','蓝'].map((n,i)=>'<button data-tool="pen" aria-label="'+n+'笔" data-slot="'+i+'">●</button>').join('')}
 <button data-tool="marker">荧光</button><button data-tool="erase">橡皮</button><button data-tool="hand">拖动</button><button id="only">仅笔</button><button id="undo">撤销</button><button id="grid">网格</button><button id="pdf">整本 PDF</button><button id="mixed">有迹讲义＋笔记</button><button id="morePrint" aria-expanded="false" aria-controls="printOptions" hidden>更多</button><button id="print">打印</button><button id="printAll">混合打印</button><button id="pos" title="恢复原比例"></button></fieldset>
 <fieldset id="printOptions" hidden></fieldset>
 <div id="results"></div><canvas tabindex="0" aria-label="纵向笔记书写区"></canvas></section>`
 window.zxGuardInput(root)
 const options=get('#printOptions'),more=get('#morePrint'),media=matchMedia('(max-width:980px)')
 function togglePrint(show){
  options.hidden=!show;more.setAttribute('aria-expanded',String(show))
 }
 function arrangePrint(){
  togglePrint(false);more.hidden=!media.matches
  const actions=[get('#mixed'),get('#print'),get('#printAll')]
  if(media.matches)options.append(...actions)
  else more.after(...actions)
 }
 arrangePrint();media.addEventListener('change',arrangePrint)
 more.onclick=()=>togglePrint(options.hidden)
 options.addEventListener('click',()=>{togglePrint(false);more.focus()},true)
 panel.addEventListener('close',()=>togglePrint(false))
 board=get('canvas');ctx=board.getContext('2d')
 new ResizeObserver(()=>{reset();refresh()}).observe(board)
 button.onclick=()=>enter()
 get('#back').onclick=close;panel.oncancel=e=>{e.preventDefault();if(!options.hidden){togglePrint(false);more.focus()}else if(get('#cancel').hidden) close();else get('#cancel').click()}
 get('#link').onclick=()=>{if(!loaded)return;book.links.push({...source,y:book.y});links();get('select').selectedIndex=book.links.length-1;save()}
 get('select').onchange=e=>{if(book.links.length)move(0,book.links[e.target.selectedIndex].y)}
 get('#jump').onclick=()=>move(0,book.links[get('select').selectedIndex].y)
 get('#return').onclick=goSource
 get('#continue').onclick=()=>move(0,Math.max(0,strokes.reduce((y,s)=>s.tool==='erase'?y:Math.max(y,s.hi),0)-90),1)
 get('#pos').onclick=()=>move(0,book.y,1)
 get('#undo').onclick=()=>{if(strokes.length){const s=strokes.pop();rebuild();save(null,s);refresh()}}
 for(const el of root.querySelectorAll('[data-tool]'))el.onclick=()=>{tool=el.dataset.tool;slot=+(el.dataset.slot||0);sync()}
 for(const id of ['only','grid'])get('#'+id).onclick=()=>{book[id]=!book[id];sync();save()}
 get('#pdf').onclick=()=>output(false);get('#mixed').onclick=()=>output(true);get('#print').onclick=()=>output(false,true);get('#printAll').onclick=()=>output(true,true)
 get('#backup').onclick=()=>backup(book,strokes)
 get('input').onchange=async e=>{
  try{
   const file=JSON.parse(await e.target.files[0].text())
   if(await checksum(file.data)!==file.checksum)throw Error()
   const v=JSON.parse(file.data)
   const validStroke=s=>['pen','marker','erase'].includes(s.tool)&&Number.isInteger(s.slot)&&s.slot>=0&&s.slot<zxPalette.themes.dark.pen.length&&
    Number.isFinite(s.width)&&s.width>0&&s.width<=64&&Number.isFinite(s.lo)&&Number.isFinite(s.hi)&&s.lo>=-1e7&&s.hi>=s.lo&&s.hi<1e7&&
    Array.isArray(s.points)&&s.points.length&&s.points.every(a=>Array.isArray(a)&&a.length>=2&&a.length<=4&&Number.isFinite(a[0])&&Number.isFinite(a[1]))
   if(v.course!==course||v.version!==1||!Array.isArray(v.strokes)||!v.strokes.every(validStroke)||
      !Array.isArray(v.book?.links)||v.book.links.some(l=>typeof l.lessonId!=='string'||!Number.isFinite(l.y)||!l.view))throw Error()
   if(!confirm('将备份追加至本课笔记末尾，保留原有内容？'))return
   const offset=strokes.length?Math.ceil(strokes.reduce((y,s)=>Math.max(y,s.hi),0))+64:0
   for(const s of v.strokes)strokes.push({...s,id:uid(),seq:(strokes.at(-1)?.seq||0)+1,lo:s.lo+offset,hi:s.hi+offset,points:s.points.map(([x,y,...rest])=>[x,y+offset,...rest])})
   for(const l of v.book.links)book.links.push({...l,y:l.y+offset})
   rebuild();links();move(0,offset);save(null,null,true)
  }catch{status('备份校验失败或课程不符')}finally{get('input').value=''}
 }
 input();zxTheme.listen(sync)
 window.zxBook={get open(){return open()},leave,exports(dlg){
  for(const [key,title] of [['book','整本笔记'],['mixed','有迹讲义＋笔记']]){
   const b=document.createElement('button');b.textContent=title;b.onclick=()=>{dlg.close();enter(key)};dlg.append(b)
  }
 }}
}
for(const ev of ['keydown','keyup'])addEventListener(ev,e=>{
 if(!open())return
 if(e.code==='Space'&&e.composedPath()[0]===board){space=ev==='keydown';e.preventDefault()}
 if(ev==='keydown'&&e.ctrlKey&&e.key==='z')get('#undo').click()
 e.stopImmediatePropagation()
},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&open()){reset();save()}})
for(const ev of ['blur','pagehide'])addEventListener(ev,()=>{if(open()){reset();save()}})
addEventListener('load',setup)
}
)("poly")