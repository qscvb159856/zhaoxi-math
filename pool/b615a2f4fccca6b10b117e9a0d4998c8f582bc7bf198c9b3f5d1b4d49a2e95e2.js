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
 const pages=[],regions=pages.regions=[]
 for(const el of main.querySelectorAll('#content:not(:has(>.q-card)),#sheet,#board,.sollist,#triQuestion,#content>.q-card')){
  if(!el.clientHeight)continue
  const outer=el.closest('#content')
  if(el.scrollHeight<=el.clientHeight&&(!outer||outer.scrollHeight<=outer.clientHeight))continue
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
  if(!lines.length)lines.push([r.top-el.scrollTop,r.top-el.scrollTop+el.scrollHeight])
  const outerBox=outer?.getBoundingClientRect()||r
  const slot=['#content','#sheet','#board','#triQuestion','.q-card','.sollist'].findIndex(s=>el.matches(s))
  regions.push({slot,x:r.left,visibleWidth:r.width,width:Math.max(r.width,el.scrollWidth),sx:el.scrollLeft,sy:el.scrollTop,
   lo:Math.max(r.top,outerBox.top),hi:Math.min(r.bottom,outerBox.bottom),lines,commands})
  const W=Math.max(r.width,el.scrollWidth)+32,limit=Math.max(390,W*.86)
  for(let i=0;i<lines.length;){
   const top=lines[i][0]
   let bottom=lines[i++][1]
   while(i<lines.length&&lines[i][1]-top<=limit)bottom=lines[i++][1]
   const H=bottom-top+32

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
 const histories=new Map(),S=window.zxSplit
 const splitAt=k=>window.zxDraft.splits.get(k)?.layer
 const splitMode=()=>active?.mode==='guide'||active?.mode==='note'
 const hasSplit=(k,b)=>splitAt(k)?.rows.some(r=>b===undefined||r.part==='left'||r.branch===b)
 function splitState(){
  const old=splitAt(active.base)
  if(old&&(old.rows.length||S.same(old.layout,zxProjection.record())))return old
  const saved=data.get('layout/'+active.base)
  if(content(active.base)&&saved?.signature&&saved.geometry){
   try{return S.create(active.base,active.mode,saved)}catch{ /* legacy layout stays read-only */ }
  }
  return S.create(active.base,active.mode,zxProjection.record())
 }
 function geometryReason(){
  if(!active)return '页面未就绪'
  if(!draft.ready)return draft.problem?'草稿未保存，请保留窗口备份':'草稿未就绪'
  if(draft.incompatible)return '草稿版本不兼容'
  if(exporting)return '正在导出'
  if(window.zxBook?.open)return '正在使用笔记本'
  if(document.documentElement.hasAttribute('data-zx-live-resize'))return '分栏调整中'
  if(!currentLesson(active))return '历史堂次'
  if(!window.zxProjection)return splitMode()||layout().protected?'版式初始化中':''
  if((splitMode()||layout().protected)&&!zxProjection.surface())return '书写层与页面尺寸不同'
  if(frozen()){
   const l=layout(),v=l.saved
   if(missing(active))return '场景不完整，请新建隔离临时页'
   if(wrongSurface(l.base,v))return '原笔书写层尺寸与页面不符'
   if(pinned.has(l.base))return '已保留的原版'
   if(draft.legacy.has(l.base))return '旧版笔迹'
   if(!v?.geometry)return '缺少原版布局'
   const now=zxProjection.record()
   const keys=['w','h','vw','vh','geometry'].filter(k=>v[k]!==now[k])
   return keys.length?'原版尺寸或布局不同 '+keys.join(','):'分栏图层与原版不同'
  }
  if(!splitMode())return ''
  const current=zxProjection.record()
  return S.editable(splitState(),{...active,layout:current,readonly:false})?'':'分栏几何与页面不一致'
 }
 const firstByMode=new Map()
 function measure(){
  const r=zxProjection.record(),o=overlay.getBoundingClientRect()
  return [r.vw,r.vh,r.w,r.h,o.width,o.height,devicePixelRatio,r.geometry]
 }
 function audit(){
  const l=layout(),v=l.saved
  return {模式:active?.mode,归属:l.history?'历史只读':l.resume?'本堂保留版':'本堂',几何:geometryReason()||'可用',当前:measure(),原版:v&&[v.vw,v.vh,v.w,v.h,v.geometry],
   首笔:firstByMode.get(active?.mode)?.base===l.base?firstByMode.get(active.mode).info:undefined,重绘:renderError||undefined}
 }
 function writable(){
  return !geometryReason()
 }
 let startGeo
 function start(){
  if(writable())startGeo={key:key(),state:splitAt(active.base),pose:pose(),ink:list().at(-1),layout:zxProjection.record()}
 }
 const hasBoard=k=>!!draft.boards.get(k)?.layer.fig.length
 const inkChecks=new WeakMap()
 function blackInk(k){
  const items=list(k),last=items.at(-1)
  if(!last)return false
  if(!last.erase||renderOnly||!last.p||!(last.w>0&&last.h>0))return true
  if(inkChecks.has(last))return inkChecks.get(last)
  const c=document.createElement('canvas')
  c.width=Math.max(1,last.w);c.height=Math.max(1,last.h)
  const g=c.getContext('2d',{willReadFrequently:true})
  for(const s of items)if(s.p)paint(s,g)
  const on=zxGeometry.effective({strokes:items,inkVisible:new Uint32Array(g.getImageData(0,0,c.width,c.height).data.buffer).some(v=>v!==0)})
  c.width=0;inkChecks.set(last,on);return on
 }
 const content=k=>k.split('~')[0].endsWith('/black')?hasBoard(k)||blackInk(k):!!list(k).length||!!hasSplit(k)
 const has=a=>a.mode==='black'?content(a.base):!!hasSplit(a.base,a.branch)||list(a.base).some(v=>visible(v,a)&&!v.erase)
 let boardUI,geoTool=false
 function geoState(mode,palette){
  geoTool=mode==='geo'
  main.toggleAttribute('data-geo',geoTool)
  document.documentElement.toggleAttribute('data-geo-edit',geoTool)
  const b=document.getElementById('zxDGeometry')
  if(b){b.setAttribute('aria-pressed',geoTool);b.setAttribute('aria-expanded',!!palette)}
 }
 function detachUI(){
  startGeo=null;boardUI?.destroy();boardUI=null;geoState("pen",false)
 }
 function refreshUI(tool){
  if(renderOnly||!active||!draft.ready)return
  if(!window.zxProjection||!overlay.clientWidth||!overlay.clientHeight)return detachUI()
  if(boardUI){if(tool)geoTool=false;boardUI.refresh(tool);return}

  boardUI=zxGeometryHost(overlay,'black',{
   split:splitMode(),mode:active.mode,start,tool:tool||({rub:'erase',marker:'marker'})[main.dataset.zxTool]||'pen',
   getLayer:geometry,getTransform:()=>splitMode()?S.transform(splitState(),overlay.getBoundingClientRect()):zxGeometry.black(geometry().frame,overlay.getBoundingClientRect()),
   canEdit:writable,
   state:geoState,setTool(t){if(t==='geo')zxProjection.cancel();geoState(t);window.zxPickTool?.(t)},
   commit:(b,a)=>{const origin=startGeo;startGeo=null;return commitGeometry(b,a,origin)},undo,redo:()=>stepBoard(true),
   palmBlocked:()=>window.zxPalmBlocked?.()
  })
 }
 function restoreLast(points){
  const k=key(),id=list().at(-1)?.id,head=list(),split=splitAt(active.base),layer=draft.boards.get(active.base)
  return ()=>{
   if(k!==key()||!id||list().at(-1)?.id!==id||frozen()||list()!==head||split!==splitAt(active.base)||draft.boards.get(active.base)!==layer)return
   data.set(active.base,list().map(v=>v.id===id?{...v,p:points}:v))
   save()
  }
 }
 zxTheme.listen(()=>refreshUI())

 function history(){
  if(!histories.has(active.base))histories.set(active.base,{past:[],future:[]})
  return histories.get(active.base)
 }
 function geometry(){
  if(splitMode())return S.layer(splitState(),active.branch)
  if(active?.mode!=='black')return null
  const r=overlay.getBoundingClientRect()
  if(hasBoard(active.base))return structuredClone(draft.boards.get(active.base).layer)
  return zxGeometry.layer('black',[r.width||main.clientWidth||1,r.height||main.clientHeight||1])
 }
 function snapshotBoard(keys=[active.base]){
  const rows=keys.filter(k=>currentLesson({base:k})).map(k=>[k,list(k).slice(),draft.boards.get(k)?.layer,data.get('layout/'+k),splitAt(k)])
  rows.branch=active.branch
  return rows
 }
 function restoreBoard(state){
  for(const [k,items,layer,layout,split] of state){
   if(split!==splitAt(k)&&(split||hasSplit(k)))draft.putSplit(k,split||{...splitAt(k),rows:[]})
   data.set(k,items.slice())
   if(layout)data.set('layout/'+k,layout)
   else data.delete('layout/'+k)
   const prior=draft.boards.get(k)?.layer
   if(layer?.fig.length)draft.putBoard(k,layer)
   else if(prior?.fig.length)draft.putBoard(k,{...prior,fig:[]})
  }
 }
 function recordBoard(before){
  const h=history();h.past.push(before);h.future.length=0
  if(h.past.length>80)h.past.shift()
 }
 function stepBoard(redo){
  if(!active||frozen()||exporting)return
  boardUI?.cancel();startGeo=null
  finishInk()
  const {past,future}=history(),stack=redo?future:past
  if(stack.at(-1)?.branch!==active.branch)return
  const target=stack.pop()
  if(!target)return
  if(target.some(([k,items,layer,layout,split])=>pinned.has(k)||draft.legacy.has(k)||(
   k===active.base&&split?.rows.length&&!S.same(split.layout,zxProjection.record())))){
   stack.push(target);return
  }
  ;(redo?past:future).push(snapshotBoard(target.map(([k])=>k)))
  restoreBoard(target);window.zxRestore();save()
 }
 function commitGeometry(before,after,origin){
  if(!writable())return false
  if(splitMode()){
   if(origin&&(origin.key!==key()||origin.state!==splitAt(active.base)||origin.ink!==list().at(-1)||!S.same(origin.layout,zxProjection.record())))return false
   const c={...active,layout:zxProjection.record(),readonly:false,seq:++seq,pose:origin?.pose||pose()}
   const tx=S.commit(splitState(),c,before,after)
   if(!tx)return false
   const old=snapshotBoard()
   remember()
   if(tx.after.base!==active.base){old[0][0]=active.base;old[0][4]=undefined;tx.after.base=active.base}
   draft.putSplit(active.base,tx.after)
   recordBoard(old);undoClear=null;save();return true
  }
  const encode=zxGeometry.encode
  if(encode(before)!==encode(geometry())||encode(before)===encode(after))return false
  const old=snapshotBoard();remember()
  draft.putBoard(active.base,after);recordBoard(old);undoClear=null;save()
  return true
 }
 // Layout copies use separate history, view and frame keys. Never migrate a legacy key.
 const rootOf=a=>prefix+a.page+'/'+a.mode
 const versions=root=>data.get('copies/'+root)||[root]
 const pinned=new Set(),preview=new Map(),initializedRoots=new Set()
 function fresh(root){
  let stamp=Date.now(),id
  do{id=root+'~'+draft.lesson+'-'+(stamp++).toString(36)}
  while(versions(root).includes(id)||data.has(id)||draft.splits.has(id)||draft.boards.has(id))
  return id
 }
 // Resolve only after the draft head and events have loaded. A history
 // preview must never displace the last editable selection in the journal.
 function resumeRoot(root){
  if(initializedRoots.has(root))return
  initializedRoots.add(root)
  const previous=data.get('selected/'+root)
  const all=[...new Set([root,...versions(root),previous,...data.keys(),...draft.splits.keys(),...draft.boards.keys()]
   .filter(k=>typeof k==='string'&&(k===root||k.startsWith(root+'~'))))]
  let id=all.includes(previous)&&draft.owns(previous)?previous:all.findLast(draft.owns)
  if(!id){
   id=root+'~'+draft.lesson
   if(!draft.owns(id))id=fresh(root)
   all.push(id)
  }
  for(const k of all)if(k!==id&&content(k))pinned.add(k)
  Map.prototype.set.call(data,'copies/'+root,all)
  Map.prototype.set.call(data,'selected/'+root,id)
 }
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
  const protectedInk=!!(content(base)||base===root&&legacyInk(active))
  return {root,base,branch,saved,versions:versions(root),protected:protectedInk,
   history:!currentLesson(active),resume:preview.has(root)?data.get('selected/'+root):null}
 }
 // Early builds could save a short canvas against a full-size layout.
 // Never rebase such a stroke to a newly aligned surface.
 function wrongSurface(base,v){
  if(!v?.geometry)return false
  const ink=list(base).find(s=>s.p&&s.w&&s.h&&s.pose?.viewport)
  return !!ink&&(ink.w!==ink.pose.viewport.w||Math.abs(ink.h-ink.pose.viewport.h)>1)
 }
 function missing(a){
  if(!currentLesson(a)||!has(a))return false
  const v=sceneFor(a)
  return !v?.token||!v.layout?.signature||!v.anchor?.view||v.lesson!==draft.lesson||v.course!==course||v.base!==a.base||v.branch!==a.branch
 }
 function frozen(){
  if(renderOnly||!active)return false
  if(!draft.ready||draft.incompatible||!currentLesson(active))return true
  const l=layout(),v=l.saved
  if(!l.protected)return pinned.has(l.base)
  if(missing(active)&&!drawing)return true
  const now=window.zxProjection?.record()
  return !now||wrongSurface(l.base,v)||!zxProjection.surface()||!!(hasSplit(l.base)&&(!v?.signature||!S.same(splitAt(l.base).layout,v)))||draft.legacy.has(l.base)||pinned.has(l.base)||!v||!v.geometry||v.geometry!==now.geometry||v.w!==now.w||v.h!==now.h||v.vw!==now.vw||v.vh!==now.vh
 }
 function remember(){
  if(!active||frozen())return
  const prior=splitAt(active.base)
  if(prior&&!prior.rows.length&&!S.same(prior.layout,zxProjection.record())&&!content(active.base)){
   // A journal's frame is immutable. An emptied layout can start a fresh chain.
   const root=rootOf(active),base=fresh(root)
   data.set('copies/'+root,[...versions(root),base]);data.set('selected/'+root,base)
   active.base=base
  }
  if(!content(active.base)){
   const info=window.zxProjection?.record()
   if(info)data.set('layout/'+active.base,{...info,view:readView(),branch:active.branch})
   window.zxProjection?.queue()
  }
 }
 function select(id){
  finishInk()
  const l=layout()
  if(!l.versions.includes(id)||draft.incompatible||!draft.ready)return
  if(draft.owns(id)&&!pinned.has(id)){
   preview.delete(l.root)
   data.set('copies/'+l.root,l.versions)
   data.set('selected/'+l.root,id)
  }else preview.set(l.root,id)
  sync();window.zxSave();window.zxFlush()
 }
 function fork(){
  if(!draft.ready||draft.incompatible)return
  finishInk()
  if(missing(active)&&!draft.isolated)draft.isolate(draft.issue('MissingScene'),'scene')
  const l=layout(),id=fresh(l.root)
  pinned.add(l.base)
  data.set('copies/'+l.root,[...l.versions,id])
  select(id)
 }
 async function original(){
  const a={...active}
  if(currentLesson(a)||await get(key()))return sheet(a)
  const old=data.get(a.legacy)||[],sample=old.find(s=>s.p&&s.w&&s.h)
  if(a.base!==rootOf(a)||!sample)throw Error('无底图')
  const c=document.createElement('canvas');c.width=sample.w;c.height=sample.h
  const g=c.getContext('2d')
  for(const s of old.slice(old.findLastIndex(v=>v.clear)+1))if(s.p?.length)paint(s,g)
  g.fillStyle=zxTheme.p.gold;g.font='16px sans-serif';g.fillText('旧墨缺少底图，无法精确定位',16,28)
  return {blob:await new Promise(r=>c.toBlob(r))}
 }
 function bounds(){
  return window.zxProjection?.bounds()||{split:.5,cut:1}
 }
 function regions(a){
  if(a.mode==='black')return [['board',0,0,1,1]]
  return [['left',0,0,a.split,a.cut],['notes',0,a.cut,a.split,1],['right',a.split,0,1,1]]
 }
 function commit(s){
  drawing=false
  if(geoTool||!active||!s?.p.length||frozen()){down=null;return}
  remember()
  const before=snapshotBoard()
  const {el,...body}=s,id=++seq,items=list()
  // Test a swept round brush in the original CSS coordinates. A rounded
  // rectangle is two strips and four corner discs, even for a single dab.
  const radius=s.erase?s.diameter/2:s.marker?12:1.5
  function crosses(x,y,X,Y){
   x*=s.w;X*=s.w;y*=s.h;Y*=s.h
   return s.p.some(([a,b],i)=>{
    const [c,d]=s.p[i-1]||[a,b],dx=c-a,dy=d-b
    if(Math.max(a,c)<x-radius||Math.min(a,c)>X+radius||Math.max(b,d)<y-radius||Math.min(b,d)>Y+radius)return false
    function strip(l,t,r,u){
     let lo=0,hi=1
     for(const [v,delta,min,max] of [[a,dx,l,r],[b,dy,t,u]]){
      if(!delta){if(v<min||v>max)return false;continue}
      const p=(min-v)/delta,q=(max-v)/delta
      lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
     }
     return lo<=hi
    }
    if(strip(x-radius,y,X+radius,Y)||strip(x,y-radius,X,Y+radius))return true
    for(const h of [x,X])for(const k of [y,Y]){
     const t=Math.min(1,Math.max(0,((h-a)*dx+(k-b)*dy)/(dx*dx+dy*dy||1)))
     if(Math.hypot(a+t*dx-h,b+t*dy-k)<=radius)return true
    }
    return false
   })
  }
  for(const [part,x,y,X,Y] of regions({...active,...bounds()})){
   if(!crosses(x,y,X,Y))continue
   items.push({...body,pose:down,id,part,round:true,clip:[x,y,X-x,Y-y],branch:active.branch})
  }
  data.set(active.base,items);if(before)recordBoard(before);undoClear=null;save(true);down=null
  const first=firstByMode.get(active.mode)?.info
  if(first&&!first.提交){first.提交=measure();first.原因=geometryReason()||'可用'}
 }
 function renderInk(){
  if(!drawing)refreshUI()
  if(!active)return
  for(const s of list())if(visible(s)&&s.p)paint(s)
 }
 function persist(){
  if(renderOnly||!draft.ready||!active||busy||frozen()||document.documentElement.hasAttribute('data-zx-live-resize'))return
  if(!has(active))return
  data.set(views+key(),{...active,...bounds(),view:readView()})
  window.zxSave()
 }
 let generation=0,drawing=false
 function begin(){
  if(active&&splitMode()&&(!window.zxProjection||!zxProjection.surface())){
   window.zxProjection?.queue()
   main.dispatchEvent(new Event('zxtool'))
   return false
  }
  if(geoTool||frozen()||exporting||document.documentElement.hasAttribute('data-zx-live-resize'))return false
  clearTimeout(timer);generation++;drawing=true;down=pose();if(window.zxProjection&&!content(active.base))firstByMode.set(active.mode,{base:active.base,info:{按下:measure()}});if(writingPause)draft.held=true
  return true
 }
 function save(incremental=false){
  if(!active||renderOnly||!draft.ready||draft.incompatible||!currentLesson(active)||pinned.has(active.base))return
  if(!content(active.base))data.delete('layout/'+active.base)
  if(!incremental)window.zxProjection?.queue()
  if(!incremental||!sceneFor(active))data.set('copies/'+rootOf(active),versions(rootOf(active)))
  data.set('selected/'+rootOf(active),active.base)
  recordScene()
  if(!incremental)refreshSharedMarks()
  persist();window.zxFlush(incremental)
  if(!incremental)repaint()
  main.dispatchEvent(new Event('zxtool'))
  schedule()
 }
 // Scene contract. The pose belongs to a stroke. The first right-hand pose
// survives subsequent movement, independently in each layout copy and branch.
const draft=window.zxDraft,{course,engine,renderOnly}=draft
const solid=course==='rev'||course==='poly',sleep=ms=>new Promise(r=>setTimeout(r,ms))
// Rows follow display order. Check the original ID as well, especially in sine.
const verified=[["rev1","guide/主图","note/主图","black/黑板"],["rev2","guide/圆柱","note/圆柱","black/黑板"],["rev3","guide/主图","note/主图","black/黑板"],["rev4","guide/主图","note/主图","black/黑板"],["rev5","guide/主图","note/主图","black/黑板"],["rev6","guide/主图","note/主图","black/黑板"],["rev7","guide/主图","note/主图","black/黑板"],["rev8","guide/主图","note/主图","black/黑板"],["rev9","guide/横截面","guide/轴截面","note/横截面","note/轴截面","black/黑板"],["rev10","guide/上下对应","guide/错位反例","guide/绕直角边","guide/绕斜边","note/上下对应","note/错位反例","note/绕直角边","note/绕斜边","black/黑板"],["rev11","guide/主图","guide/A","guide/B","guide/C","guide/D","note/主图","note/A","note/B","note/C","note/D","black/黑板"],["rev12","guide/主图","note/主图","black/黑板"],["rev13","guide/主图","note/主图","black/黑板"],["rev14","guide/主图","note/主图","black/黑板"],["rev15","guide/主图","note/主图","black/黑板"],["rev16","guide/主图","note/主图","black/黑板"],["rev17","guide/原图","guide/展开","note/原图","note/展开","black/黑板"],["rev18","guide/主图","note/主图","black/黑板"],["rev19","guide/原图","guide/展开","note/原图","note/展开","black/黑板"],["rev20","guide/主图","note/主图","black/黑板"],["rev21","guide/主图","note/主图","black/黑板"],["rev22","guide/主图","note/主图","black/黑板"],["rev23","guide/主图","note/主图","black/黑板"],["rev24","guide/横截面","guide/轴截面","note/横截面","note/轴截面","black/黑板"],["rev25","guide/绕直角边","guide/绕斜边","guide/平行截","guide/斜截反例","note/绕直角边","note/绕斜边","note/平行截","note/斜截反例","black/黑板"],["rev26","guide/主图","note/主图","black/黑板"],["rev27","guide/主图","note/主图","black/黑板"],["rev28","guide/主图","note/主图","black/黑板"],["rev29","guide/主图","note/主图","black/黑板"],["rev30","guide/原图","guide/展开","note/原图","note/展开","black/黑板"],["rev31","guide/主图","note/主图","black/黑板"],["rev32","guide/主图","note/主图","black/黑板"],["rev33","guide/空间截线","guide/正视抛物线","note/空间截线","note/正视抛物线","black/黑板"],["rev34","guide/主图","note/主图","black/黑板"],["rev35","guide/平行截","guide/斜截反例","guide/合拢观察","note/平行截","note/斜截反例","note/合拢观察","black/黑板"],["rev36","guide/主图","note/主图","black/黑板"],["rev37","guide/补全圆锥","guide/对应母线","guide/错位反例","guide/斜截对照","note/补全圆锥","note/对应母线","note/错位反例","note/斜截对照","black/黑板"],["rev38","guide/主图","note/主图","black/黑板"],["rev39","guide/绕垂直腰","guide/绕斜腰","guide/母线错位","guide/轴截面","guide/斜截对照","note/绕垂直腰","note/绕斜腰","note/母线错位","note/轴截面","note/斜截对照","black/黑板"],["rev40","guide/主图","note/主图","black/黑板"],["rev41","guide/主图","note/主图","black/黑板"],["rev42","guide/主图","note/主图","black/黑板"],["rev43","guide/主图","guide/A","guide/B","guide/C","guide/D","note/主图","note/A","note/B","note/C","note/D","black/黑板"],["rev44","guide/主图","note/主图","black/黑板"],["rev45","guide/主图","note/主图","black/黑板"],["rev46","guide/主图","note/主图","black/黑板"],["rev47","guide/圆锥","guide/圆台","guide/圆柱","note/圆锥","note/圆台","note/圆柱","black/黑板"],["rev48","guide/主图","note/主图","black/黑板"],["rev49","guide/半圆弧","guide/半圆面","note/半圆弧","note/半圆面","black/黑板"],["rev50","guide/半圆弧","guide/半圆面","note/半圆弧","note/半圆面","black/黑板"],["rev51","guide/主图","note/主图","black/黑板"],["rev52","guide/主图","note/主图","black/黑板"],["rev53","guide/主图","note/主图","black/黑板"],["rev54","guide/小圆","guide/大圆","guide/相切","guide/内切球","guide/半圆弧","guide/半圆面","note/小圆","note/大圆","note/相切","note/内切球","note/半圆弧","note/半圆面","black/黑板"],["rev55","guide/主图","note/主图","black/黑板"],["rev56","guide/主图","note/主图","black/黑板"],["rev57","guide/截面圆","guide/过球心","guide/相切","note/截面圆","note/过球心","note/相切","black/黑板"],["rev58","guide/主图","note/主图","black/黑板"],["rev59","guide/拼接","guide/挖孔","note/拼接","note/挖孔","black/黑板"]]
function allowed(a){
 const row=verified?.[a.number-1]
 return !!row&&row[0]===a.page&&row.includes(a.mode+'/'+a.branch)
}
const route=a=>a.base+'|'+a.branch
const sceneFor=a=>(a.source?.data||data).get('scene/'+route(a))
let initialized=false
function initSequence(){
 if(initialized||!draft.ready)return
 initialized=true
 for(const [k,v] of data)if(String(k).startsWith('atlas2/')&&Array.isArray(v))for(const s of v)if(Number.isSafeInteger(s.id))seq=Math.max(seq,s.id)
 for(const {layer} of draft.splits.values()){
  for(const row of layer.rows)seq=Math.max(seq,row.seq||0)
 }
}
const currentLesson=a=>draft.owns(a.base)&&(!a.page||rootOf(a)===a.base.split('~')[0])
const built=new Set()
let down,writingPause=false,worker,serial=Promise.resolve(),lastFrame,renderError
const enqueue=fn=>{const result=serial.then(fn);serial=result.catch(()=>{});return result}
function controlsSnapshot(){
 if(solid)return {
  options:[...main.querySelectorAll('.opt-btn')].map(b=>b.matches('.selected,.correct,.wrong')),
  submitted:window.__course.ui.isSubmitted(),evaluation:main.querySelector('.eval-btn.on')?.dataset.eval,
  filters:[...main.querySelectorAll('#exfilters button')].map(b=>b.classList.contains('on'))
 }
 const sheet=main.querySelector('#sheet')
 if(!sheet)return
 const opts=[...sheet.querySelectorAll('.opts button')]
 return {picked:opts.map(el=>el.classList.contains('on')),graded:!!opts[0]?.disabled,
  open:[...sheet.querySelectorAll('details')].map(el=>el.open),
  checks:[...sheet.querySelectorAll('input[type=checkbox]')].map(el=>el.checked),
  answers:[...sheet.querySelectorAll('.answerBox')].map(el=>[el.querySelector('input').value,!!el.querySelector('output').textContent])}
}
function restoreControls(state){
 if(!state)return
 if(solid){
  main.querySelectorAll('.opt-btn').forEach((el,i)=>{if(state.options[i])el.click()})
  if(state.submitted)main.querySelector('#btn-q-submit,#btn-written-reveal')?.click()
  if(state.evaluation)for(const el of main.querySelectorAll('.eval-btn'))if(el.dataset.eval===state.evaluation)el.click()
  main.querySelectorAll('#exfilters button').forEach((el,i)=>{if(state.filters[i])el.click()})
  return
 }
 const sheet=main.querySelector('#sheet')
 sheet.querySelectorAll('.opts button').forEach((el,i)=>{if(state.picked[i])el.click()})
 if(state.graded)document.getElementById('check')?.click()
 sheet.querySelectorAll('details').forEach((el,i)=>el.open=!!state.open[i])
 sheet.querySelectorAll('input[type=checkbox]').forEach((el,i)=>{if(state.checks[i])el.click()})
 sheet.querySelectorAll('.answerBox').forEach((el,i)=>{
  const a=state.answers[i]
  if(a){el.querySelector('input').value=a[0];if(a[1])el.requestSubmit()}
 })
}
function pose(){
 const view=structuredClone(readView()),c=window.__course
 if(course==='rev'&&c?.stage3d.visible)Object.assign(view,c.stage3d.visible)
 const ctrl=c?.stage3d.controls.state
 return {view,controls:controlsSnapshot(),selection:c?.stage3d.getSelection?.(),
 playback:c?.getPlaybackState?.(),target:ctrl&&[ctrl.tTheta,ctrl.tPhi,ctrl.tRadius,ctrl.tTarget?.toArray()],
 viewport:window.zxProjection?.record(),angles:c?.quiz?.getAngles(),answers:c?.quiz&&{...c.state.answers},openStep:main.querySelector('.solstep.open')?.dataset.k,step:c?.ui.getActiveStepIdx?.(),shown:[...main.querySelectorAll('.solstep.revealed')].map(el=>+el.dataset.k),
 all:!!main.querySelector('.sollist.all'),labels:$('#labels')?.hidden,phase:window.zxFilter?.phase,
 matrix:c?.stage3d.camera?.matrixWorld?.toArray(),rotation:c?.rotationControl?.getState(),route:course==='cosine'?mode:course==='tri'?useB:null}
}
function recordScene(){
 if(!active||renderOnly||!currentLesson(active))return
 if(!has(active)){
  if(splitAt(active.base)&&sceneFor(active))data.delete('scene/'+key())
  return
 }
 const old=sceneFor(active),items=list().filter(s=>visible(s)),first=splitAt(active.base)?S.first(splitAt(active.base),active.branch,items):items.find(s=>s.part==='right'&&!s.erase&&s.pose)||items.find(s=>s.part==='board'&&!s.erase&&s.pose)
 const anchor=first?.pose||(!old?.first&&old?.anchor)||down||pose(),layout=data.get('layout/'+active.base)
 if(!layout)return
 const marks=items.filter(s=>s.text!==undefined).map(({el,...s})=>s)
 const policy=allowed(active)&&draft.option!=='A'?(draft.option==='shadow'?'shadow':'B'):'A'
 const scene={...active,layout,lesson:draft.lesson,engine,schema:1,course,anchor,marks,policy,dpr:devicePixelRatio,first:first?.id}
 if(old&&JSON.stringify({...old,token:undefined})===JSON.stringify(scene))return
 scene.token=route(active)+'/'+Date.now()+'-'+Math.random()
 data.set('scene/'+key(),scene)
 data.set('latest/'+active.base,active.branch)
}
function refreshSharedMarks(){
 for(const [k,s] of data){
  if(typeof k!=='string'||!k.startsWith('scene/'+active.base+'|')||k==='scene/'+key())continue
  const marks=list().filter(v=>visible(v,s)&&v.text!==undefined).map(({el,...v})=>v)
  if(JSON.stringify(s.marks)!==JSON.stringify(marks))data.set(k,{...s,marks,token:k+'/'+Date.now()+'-'+Math.random()})
 }
}
function poseKey(p){return JSON.stringify([p?.view,p?.angles,p?.step,p?.shown,p?.openStep,p?.all,p?.labels,p?.route,p?.phase,p?.selection,p?.controls,p?.answers,p?.viewport?.scroll])}
function variants(a){
 const seen=new Map()
 for(const s of [...list(a.base),...(splitAt(a.base)?.rows||[])])if(s.branch===a.branch&&s.part==='right'&&!s.erase&&s.pose){
  const sig=poseKey(s.pose)
  if(!seen.has(sig))seen.set(sig,{...a,variant:s.pose,match:sig})
 }
 return seen.size>1?[...seen.values()]:[a]
}
async function obtain(a,force=false,valid=()=>true){
 const scene=sceneFor(a)
 if(!scene){
  if(currentLesson(a))throw Error('本分图没有可验证的场景，无法重建底图。')
  return legacyGet(route(a))
 }
 if(scene.base!==a.base||scene.branch!==a.branch||scene.course!==course||scene.lesson!==draft.lesson||!scene.layout?.signature||!scene.anchor?.view||!scene.token)throw Error('分图资料不完整，原墨已保留')
 const tag=scene.token+JSON.stringify(a.variant||null)
 if(lastFrame?.tag===tag&&draft.compatible(scene.engine)&&scene.schema===1&&scene.dpr===devicePixelRatio)return lastFrame.item
 const cacheFrame=!allowed(scene)||scene.policy!=='B'||draft.option==='A'
 if(!draft.problem&&!a.variant&&(cacheFrame||draft.incompatible)){
  const stored=await draft.read('frames',[draft.lesson,scene.token]).catch(e=>{draft.fail(e)})
  if(stored&&stored.token===scene.token){built.add(scene.token);lastFrame={tag,item:stored};return stored}
 }
 if(!draft.compatible(scene.engine)||scene.schema!==1||scene.lesson!==draft.lesson||scene.course!==course)
  throw Error('课包版本或堂次不匹配，请用原课包重试。')
 if(scene.dpr!==devicePixelRatio)throw Error('像素比不同，请回原显示环境重试。')
 if(!valid())return
 let item
 try{item=await isolated(scene,a.variant||scene.anchor,valid)}
 catch(e){worker?.remove();worker=null;throw e}
 if(!item||!valid())return
 if(!window.zxBook?.open&&!draft.problem&&!exporting&&!a.variant&&cacheFrame){
  await draft.write([],{item,token:scene.token})
  await draft.settled();built.add(scene.token)
 }
 lastFrame={tag,item}
 return item
}
const catalog=[["rev1",[["主图",{},0,0,0,0]]],["rev2",[["圆柱",{},0,0,0,0]]],["rev3",[["主图",{},0,0,0,0]]],["rev4",[["主图",{},0,0,0,0]]],["rev5",[["主图",{},0,0,0,0]]],["rev6",[["主图",{},1,1,1,1]]],["rev7",[["主图",{},0,0,0,0]]],["rev8",[["主图",{},0,0,0,0]]],["rev9",[["横截面",{},0,0,0,0],["轴截面",{"tab":1},0,0,0,0]]],["rev10",[["上下对应",{},0,0,0,0],["错位反例",{"tab":1},0,0,0,0],["绕直角边",{"tab":2},0,0,0,0],["绕斜边",{"tab":3},0,0,0,0]]],["rev11",[["主图",{},0,0,0,0],["A",{"stage":1,"j":0,"p":0.55},0,0,0,0],["B",{"stage":2,"j":1,"p":0},0,0,0,0],["C",{"stage":3,"j":2,"p":0},0,0,0,0],["主图 · 分步实验",{"lab":true,"check":"主图"},0,0,0,0]]],["rev12",[["主图",{},0,0,0,0]]],["rev13",[["主图",{},0,0,0,0]]],["rev14",[["主图",{},0,0,0,0]]],["rev15",[["主图",{},0,0,0,0]]],["rev16",[["主图",{},0,1,0,1]]],["rev17",[["原图",{},0,1,0,1],["展开",{"tab":1},0,1,0,1]]],["rev18",[["主图",{},0,0,0,0]]],["rev19",[["原图",{},0,0,0,0],["展开",{"tab":1},0,0,0,0]]],["rev20",[["主图",{},0,0,0,0]]],["rev21",[["主图",{},0,1,0,1]]],["rev22",[["主图",{},0,0,0,0]]],["rev23",[["主图",{},0,0,0,0]]],["rev24",[["横截面",{},0,0,0,0],["轴截面",{"tab":1},0,0,0,0]]],["rev25",[["绕直角边",{},0,0,0,0],["绕斜边",{"tab":1},0,0,0,0],["平行截",{"tab":2},0,0,0,0],["斜截反例",{"tab":3},0,0,0,0]]],["rev26",[["主图",{},0,0,0,0]]],["rev27",[["主图",{},0,0,0,0]]],["rev28",[["主图",{},0,0,0,0]]],["rev29",[["主图",{},0,0,0,0]]],["rev30",[["原图",{},0,1,0,1],["展开",{"tab":1},0,1,0,1]]],["rev31",[["主图",{},0,1,0,1]]],["rev32",[["主图",{},0,0,0,0]]],["rev33",[["空间截线",{},0,0,0,0],["正视抛物线",{"tab":1},0,0,0,0]]],["rev34",[["主图",{},0,0,0,0]]],["rev35",[["平行截",{},0,0,0,0],["斜截反例",{"tab":1},0,0,0,0],["合拢观察",{"tab":2},0,0,0,0]]],["rev36",[["主图",{},1,1,1,1]]],["rev37",[["补全圆锥",{},0,0,0,0],["对应母线",{"tab":1},0,0,0,0],["错位反例",{"tab":2},0,0,0,0],["斜截对照",{"tab":3},0,1,0,1],["补全圆锥 · 分步实验",{"lab":true,"check":"补全圆锥"},0,0,0,0]]],["rev38",[["主图",{},0,0,0,0]]],["rev39",[["绕垂直腰",{},0,0,0,0],["绕斜腰",{"tab":1},0,0,0,0],["母线错位",{"tab":2},0,0,0,0],["轴截面",{"tab":3},0,0,0,0],["斜截对照",{"tab":4},0,1,0,1]]],["rev40",[["主图",{},0,0,0,0]]],["rev41",[["主图",{},0,0,0,0]]],["rev42",[["主图",{},0,0,0,0]]],["rev43",[["主图",{},1,1,0,1],["A",{"stage":1,"j":0},1,1,0,1],["B",{"stage":2,"j":1},1,1,0,1],["C",{"stage":3,"j":2},1,1,0,1],["A · 分步实验",{"stage":1,"j":0,"lab":true,"check":"A"},1,1,0,1],["C · 分步实验",{"stage":3,"j":2,"lab":true,"check":"C"},1,1,0,1]]],["rev44",[["主图",{},0,0,0,0]]],["rev45",[["主图",{},0,0,0,0]]],["rev46",[["主图",{},0,0,0,0]]],["rev47",[["圆锥",{"tab":0},0,0,0,0],["圆台",{"tab":1},0,0,0,0],["圆柱",{"tab":2},0,0,0,0]]],["rev48",[["主图",{},0,0,0,0]]],["rev49",[["半圆弧",{},0,0,0,0],["半圆面",{"tab":1},0,0,0,0]]],["rev50",[["半圆弧",{},0,0,0,0],["半圆面",{"tab":1},0,0,0,0]]],["rev51",[["主图",{},0,0,0,0]]],["rev52",[["主图",{},0,0,0,0]]],["rev53",[["主图",{},0,0,0,0]]],["rev54",[["小圆",{},0,0,0,0],["大圆",{"tab":0},0,0,0,0],["相切",{"tab":2},0,0,0,0],["内切球",{"tab":3},0,0,0,0],["半圆弧",{"tab":4},0,0,0,0],["半圆面",{"tab":5},0,0,0,0]]],["rev55",[["主图",{},0,0,0,0]]],["rev56",[["主图",{},0,1,0,1]]],["rev57",[["截面圆",{},0,0,0,0],["过球心",{"tab":1},0,0,0,0],["相切",{"tab":2},0,0,0,0]]],["rev58",[["主图",{},0,0,0,0]]],["rev59",[["拼接",{},0,0,0,0],["挖孔",{"tab":1},0,0,0,0]]]]
function presets(){
 const safari=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium/.test(navigator.userAgent)
 if(!catalog.length)throw Error('本课缺少分图清单，请先校对课表')
 return catalog.flatMap(([page,found],i)=>found.map(([branch,state,...sizes],j)=>{
  const [short,long]=sizes.slice(safari?2:0)
  const counts=[Array(short).fill('续文'),Array(long).fill('完整详页')]
  return {number:i+1,page,branch,state,mode:'guide',preset:true,counts,base:'preset/'+page,ordinal:(j+1)+'/'+found.length}
 }))
}
let defaultWorker,lastPreset
async function fresh(a,measure=false){
 if(!measure&&lastPreset?.tag===a)return lastPreset.value
 const value=await enqueue(async()=>{
  const saved=worker;worker=defaultWorker
  try{return await isolated({layout:{vw:1440,vh:950},preset:a},measure,()=>true)}
  catch(e){worker?.remove();worker=null;throw e}
  finally{defaultWorker=worker;worker=saved}
 })
 if(!measure)lastPreset={tag:a,value}
 return value
}
function visiblePage(a){
 if(hasBoard(a.base)||hasSplit(a.base,a.branch))return true
 const items=list(a.base).filter(v=>visible(v,a))
 if(items.some(v=>v.text!==undefined))return true
 if(!items.some(v=>v.erase))return items.some(v=>v.p?.length)
 const layout=data.get('layout/'+a.base)
 if(!layout)return true
 const el=document.createElement('canvas');el.width=layout.w*2;el.height=layout.h*2
 const g=el.getContext('2d',{willReadFrequently:true})
 try{
  for(const v of items)if(v.p)paint(v,g)
  for(let y=0;y<el.height;y+=128)if(new Uint32Array(g.getImageData(0,y,el.width,Math.min(128,el.height-y)).data.buffer).some(x=>x))return true
  return false
 }finally{el.width=0}
}
async function preset(a,measure){
 if(!renderOnly)throw Error('需要离线绘制窗口')
 if(!$('#zxRenderStatic')){
  const css=document.createElement('style');css.id='zxRenderStatic'
  css.textContent='*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}'
  document.head.append(css)
 }
 data.clear()
 const i=a.number-1,c=window.__course,s=a.state
 if(solid){
  c.go(i)
  if(describe().mode!=='guide')$('#modes [data-mode="guide"]').click()
  if(s.demo)$('#oppose').click()
  else if(course==='rev'&&s.tab!=null)document.querySelectorAll('.switches button')[s.tab].click()
  else if(s.tab!=null||s.stage!=null){
   const {j,origin,check,face,lab,...args}=s
   c.restoreParams({...readView().params,...args})
   if(j!=null)c.ui.syncSteps(j,j)
  }
 }else if(course==='tri'){
  go(i,s.k||0)
  const selector=$('#triModes');selector.value='guide';selector.dispatchEvent(new Event('change'))
 }else{
  go(i)
  modeBoard(false)
  if(course==='cosine')switchFigure(s.mode||0)
  else{mode=s.mode??mode;ang=s.ang??ang}
  k=s.k||0;render()
  if(course==='sine'){
   if(page===6)choose(s.mode||0)
   else if([12,29,38,39].includes(page))chooseBranch(s.mode||0)
   else if(s.ang){
    ang=page===21&&s.ang===120?180-examples[page][0]:s.ang
    sync(false)
    setU(page===24&&ang===120?1.8:u)
   }
   if(s.tool!=null)document.querySelectorAll('#tools button')[s.tool].click()
   if(s.phase!=null){touched=true;draw()}
  }
  if(hasLab)draw()
 }
 if(course==='tri'&&s.index!=null)document.querySelectorAll('#presets [data-x]')[s.index].click()
 if(s.phase!=null)document.querySelectorAll('.zxFilter button')[s.phase].click()
 if(a.linkView){
  const l=a.linkView,v=l.view
  if(solid){c.restoreParams(v.params);if($('#example55'))$('#example55').dataset.branch=a.branch}
  else if(course==='tri'){go(i,l.step);if(i===1&&l.step===6)selectTrack(l.route,true)}
  else{if(course==='cosine'&&l.route!==mode)switchFigure(l.route);k=l.step;render()}
  applyView(v);sync(false)
  if(v.lab)window.zxExperiment.mount(active,structuredClone(v.lab))
 }
 sync(false);zxProjection.refresh()
 if(s.lab){
  const root=$('.zxDemo')
  if(!root)throw Error('实验面板缺失')
  if(!root.classList.contains('open'))root.querySelector('button').click()
  if(s.face!=null)for(let j=0;j<s.face;j++)Array.from(root.querySelectorAll('button')).find(x=>x.textContent==='换底').click()
  const input=root.querySelector('input')
  input.value=input.max;input.dispatchEvent(new Event('input'))
  if(!window.zxExperiment.image())throw Error('实验图缺失')
 }
 for(const el of main.querySelectorAll('#content,#sheet,#board,.sollist,#triQuestion,.q-card'))el.scrollTop=0
 await Promise.all([...main.querySelectorAll('img')].filter(img=>img.clientWidth).map(img=>img.decode()))
 main.getBoundingClientRect()
 await document.fonts.ready
 if(!measure)await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 for(const anim of main.getAnimations({subtree:true}))if(anim.effect?.getTiming().iterations===1)anim.finish()
 sync(false)
 const actual=describe()
 if(actual.number!==a.number||actual.page!==a.page||actual.branch!==(s.check||a.branch)||actual.mode!=='guide')throw Error('预设不匹配，实际为 '+actual.number+' '+actual.branch+' '+actual.mode)
 if(measure&&![...main.querySelectorAll('#content,#sheet,#board,.sollist,#triQuestion,.q-card')].some(el=>el.clientHeight&&el.scrollHeight>el.clientHeight))
  return {...a,frame:{regions:[],W:main.clientWidth,H:main.clientHeight}}
 if(solid){c.stage3d.resize();c.stage3d.capture()}
 const item=captureNow()
 if(!item?.frame?.ops?.length||item.frame.ops.some(([,op,args])=>op==='image'&&typeof args[0]==='object'&&Object.values(args[0]).some(s=>!s||s==='data:')))throw Error('缺图，请重试')
 return {...item,base:a.base,branch:a.branch}
}
async function isolated(scene,p,valid){
 if(!worker){
  const node=worker=document.createElement('iframe')
  node.name='zx-local-render';node.inert=true
  node.style.cssText='position:fixed;top:0;left:0;z-index:-1;border:0;pointer-events:none;opacity:0'
  node.width=scene.layout.vw;node.height=scene.layout.vh
  const payload=$('#zxOfflineSource')
  if(payload){
   const bytes=Uint8Array.from(atob(payload.textContent),c=>c.charCodeAt(0))
   node.srcdoc=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
  }else node.src=location.href.split('#')[0]
  document.body.append(node)
 }
 worker.width=scene.layout.vw;worker.height=scene.layout.vh
 for(let i=0;i<200&&!worker.contentWindow?.zxProjection;i++)await sleep(40)
 const w=worker.contentWindow
 if(!w?.zxProjection||!w.zxDraft.renderOnly||w.zxDraft.engine!==engine){worker.remove();worker=null;throw Error('离线重绘未就绪')}
 if(!valid())return
 // WebKit may suspend rAF outside the viewport. Never strand the serial queue.
 let timer,expired=false
 try{
  const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('重绘等待超时，请重试或新建无墨副本'))},10000)})
  return await Promise.race([scene.preset?w.atlas.preset(scene.preset,p):w.atlas.replay(structuredClone(scene),structuredClone(p),()=>!expired&&valid()),deadline])
 }finally{clearTimeout(timer)}
}
async function replay(scene,p,valid){
 if(!renderOnly)throw Error('需要独立绘制窗口')
 if(!document.getElementById('zxRenderStatic')){
  const css=document.createElement('style');css.id='zxRenderStatic'
  css.textContent='*,*::before,*::after{animation:none!important;transition:none!important}'
  document.head.append(css)
 }
 const wait=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 const savedLayout=scene.layout
 if(p.viewport)scene={...scene,layout:p.viewport}
 const i=scene.number-1,v=p.view,c=window.__course
 data.clear()
 zxProjection.restore(scene.layout.signature)
 // The saved frame includes the dock. Reconstruct its outer edges once,
 // independently of the current device's safe-area env() values.
 const root=document.documentElement,css=getComputedStyle(root)
 const a=parseFloat(css.getPropertyValue('--a')),b=parseFloat(css.getPropertyValue('--b'))
 const {signature,w,h,vw,vh,insets}=scene.layout
 const x=Number(signature.split('/')[3]),y=Number(signature.split('/')[4])
 const [left,top,right,bottom]=insets||[x,y,vw-x-w,vh-y-h]
 for(const [k,n] of Object.entries({dl:left-a,dt:top,dr:right-b,db:bottom})){
  if(!Number.isFinite(n)||n<-.5)throw Error('原版边距不匹配')
  root.style.setProperty('--'+k,n+'px','important')
 }
 // innerWidth/Height round the viewport, while fixed edges retain subpixels.
 // Measure the replay viewport once without trailing safe-area offsets.
 // Use the same outer border box as projection.record() for both flat and solid lessons.
 if(insets){
  root.style.setProperty('--dr','0px','important')
  root.style.setProperty('--db','0px','important')
  const box=(main.closest('.shell')||main).getBoundingClientRect()
  root.style.setProperty('--dr',(box.right-(vw-right))+'px','important')
  root.style.setProperty('--db',(box.bottom-(vh-bottom))+'px','important')
 }
 data.set('selected/'+rootOf(scene),scene.base)
 data.set('layout/'+scene.base,scene.layout)
 if(solid){
  c.go(i)
  $('#modes [data-mode="'+scene.mode+'"]').click()
  restoreControls(p.controls)
  if(p.answers&&p.angles?.length)for(const cell of main.querySelectorAll('.qcell')){const value=p.answers[cell.dataset.id];if(value)cell.querySelector('[data-a="'+value+'"]')?.click()}
  if($('#example55')&&scene.mode!=='black')$('#example55').dataset.branch=scene.branch
  if(c.restoreParams&&!p.angles?.length)c.restoreParams(v.params)

  for(const k of p.shown)c.ui.syncSteps(p.step,k)
  if(p.step!=null)c.ui.syncSteps(p.step,p.all?'all':p.openStep!=null?+p.openStep:null)
  main.querySelector('.sollist')?.classList.toggle('all',p.all)
  if($('#labels'))$('#labels').hidden=p.labels
 }else if(course==='tri'){
  go(i,v.k)
  if(i===1&&v.k===6)selectTrack(p.route,true)
  const selector=$('#triModes');selector.value=scene.mode;selector.dispatchEvent(new Event('change'))
 }else{
  go(i)
  if(course==='cosine'&&p.route!==mode)switchFigure(p.route)
  modeBoard(scene.mode==='black'?true:scene.mode==='note'?'note':false)
  k=v.k;render()
  if(course==='cosine'){
   methodSteps.splice(0,methodSteps.length,...(v.methodSteps||[]))
   touched=v.touched??false
  }
  applyView(v)
  restoreControls(p.controls)
 }
 sync(false)
 // Keep the same marked-page CSS and clipping as the source. Ink is painted only during composition.
 data.set(scene.base,[...scene.marks,{branch:scene.branch,part:'right',erase:true}])
 window.zxRestore?.()
 zxProjection.refresh()
 await document.fonts.ready;await wait()
 if(solid)c.stage3d.resize()
 applyView(v)
 if(!solid&&p.phase!=null)document.querySelectorAll('.zxFilter button')[p.phase]?.click()
 if(p.angles?.length)c.quiz.setAngles(p.angles)
 if(solid)c.stage3d.restoreSelection?.(p.selection)
 window.zxExperiment?.mount(active,v.lab)
 await document.fonts.ready
 await Promise.all([...main.querySelectorAll('img')].filter(img=>img.clientWidth).map(img=>img.decode()))
 await wait()
 ;['#content','#sheet','#board','#triQuestion','.q-card','.sollist'].forEach((s,j)=>{if($(s))$(s).scrollTo({top:scene.layout.scroll[j],behavior:'instant'})})
 await wait()
 if(!valid())return
 if(scene.marks.length&&new Set([...main.querySelectorAll('.zxGold')].map(el=>el.dataset.zx)).size!==new Set(scene.marks.map(s=>s.group)).size)throw Error('高亮位置不匹配，请用原版布局重试')
 if(key()!==route(scene)||describe().page!==scene.page||describe().branch!==scene.branch&&scene.mode!=='black'||zxProjection.signature()!==scene.layout.signature||main.clientWidth!==scene.layout.w||main.clientHeight!==scene.layout.h)
  throw Error('分图或版式不一致，保留原墨。请用原布局重试')
 if(course==='tri')for(const anim of main.getAnimations({subtree:true}))if(anim.effect.getTiming().iterations===1)anim.finish()
 if(solid)c.stage3d.capture()
 if(!p.angles?.length&&p.matrix&&scene.mode!=='black'&&c.stage3d.camera.matrixWorld.toArray().some((x,j)=>Math.abs(x-p.matrix[j])>1e-5))throw Error('相机姿态不匹配')
 const item=captureNow()
 if(!item||item.frame.ops.some(([,op,args])=>op==='image'&&typeof args[0]==='object'&&Object.values(args[0]).some(s=>!s||s==='data:')))throw Error('重绘失败')
 return {...item,token:scene.token,view:v,layout:savedLayout,base:scene.base,branch:scene.branch}
}
function captureNow(){
 const id=key(),view=structuredClone(readView()),layout=data.get('layout/'+active.base)
 const signature=zxProjection.signature(),stamp=generation
   let frame
  zxMedia.recording=true
  try{frame=live.capture()}finally{zxMedia.recording=false}
  if(!frame?.ops)return
  frame.regions=frame.details?.regions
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
  if(id!==key()||stamp!==generation||signature!==window.zxProjection?.signature())return
  const item={view,generation:stamp,signature,layout,theme:zxTheme.id,...active,...bounds(),frame,title}

 return item
}
async function snapshot(force=false){
 if(renderOnly||!active||drawing)return
 if(!force){schedule();return}
 if(!has(active)&&!frozen()){const item=captureNow();cache.clear();cache.set(key(),item);return item}
 return get(key())
}
function get(id){
 const a={base:id.slice(0,id.lastIndexOf('|')),branch:id.slice(id.lastIndexOf('|')+1)}
 if(!sceneFor(a)&&cache.has(id)&&(!currentLesson(a)||key()===id&&!has(active)&&!frozen()))return cache.get(id)
 return enqueue(()=>obtain(a,true))
}
function schedule(){
 clearTimeout(timer)
 if(draft.problem||renderOnly||!active||drawing||busy||exporting||draft.incompatible||!draft.ready)return
 const ticket=++generation
 timer=setTimeout(async()=>{
  const valid=()=>!draft.problem&&ticket===generation&&!drawing&&!exporting&&!document.hidden
  for(const a of pages('course')){
   if(!valid())return
   const scene=sceneFor(a)
   if(!scene||allowed(scene)&&scene.policy==='B'&&draft.option!=='A'||built.has(scene.token))continue
   try{await enqueue(()=>obtain(a,false,valid))}
   catch(e){renderError='第 '+a.number+' 页 '+e.message;console.warn(renderError);$('#zxLesson')?.setAttribute('title',renderError)}
  }
 },1800)
}
 draft.emergency=async pdf=>{
 if(exporting||renderOnly)return
 finishInk();boardUI?.exit();window.zxFlush()
 exporting=true;clearTimeout(timer);generation++
 const dlg=document.createElement('dialog'),urls=[]
 dlg.className='atlasPDF';dlg.id='zxEmergency'
 dlg.innerHTML='<h3>当堂应急副本</h3><p role="status">正在冻结本堂…</p><div></div><button>返回</button>'
 const status=dlg.querySelector('p'),box=dlg.querySelector('div')
 dlg.querySelector('button').onclick=()=>dlg.close()
 dlg.onclose=()=>{dlg.remove();setTimeout(()=>urls.forEach(u=>URL.revokeObjectURL(u)),60000)}
 document.body.append(dlg);dlg.showModal()
 function link(blob,name,auto){
  const a=document.createElement('a');a.style.overflowWrap='anywhere';a.download=name;a.textContent=name;a.href=URL.createObjectURL(blob);urls.push(a.href);box.append(a,document.createElement('br'));if(auto)a.click()
 }
 const missing=[],missingScene=a=>!sceneFor(a)?.token||!sceneFor(a)?.anchor?.view||!sceneFor(a)?.layout?.signature
 try{
  const notes=await zxBook.freeze()
  let sheets=[]
  try{sheets=pages('course').filter(currentLesson)}catch{missing.push('缺页清单无法完整读取')}
  if(draft.isolated)missing.push('原库未完整读取，仅含已载入内容和临时页')
  for(const a of sheets)if(missingScene(a))missing.push('缺图 '+a.number+' '+a.branch)
  let raw=JSON.stringify({...draft.snapshot(),theme:zxTheme.id,dpr:devicePixelRatio,notes,sheets,missing},(k,v)=>v instanceof Element?undefined:v)
  try{raw=raw.slice(0,-1)+',"integrity":"'+await backupDigest(raw)+'"}'}catch{missing.push('校验和不可用，保留原始数据')}
  const name=course+'-'+draft.lesson+'-'+Date.now()
  link(new Blob([raw],{type:'application/json'}),name+'.json',!pdf)
  if(!pdf){status.textContent='已生成原始数据，请核对下载。'+missing.join('；');return}
  const snap=JSON.parse(raw)
  const source={data:new Map(snap.entries),boards:new Map(snap.boards),splits:new Map(snap.splits)}
  let batch=[],count=0
  const publish=async()=>{
   if(!batch.length)return
   const file=await live.makePDF(batch)
   if(!dlg.open)throw Error("已停止合成")
   link(file,name+'-'+(count+1)+'至'+(count+batch.length)+'.pdf',true)
   count+=batch.length;batch=[]
  }
  const add=async img=>{
   if(!dlg.open||zxTheme.id!==snap.theme)throw Error('已停止合成')
   if(!img?.blob?.size)throw Error('图像为空')
   batch.push(img);if(batch.length===32)await publish()
  }
  for(const a of snap.sheets){
   if(!dlg.open)return
   a.source=source
   status.textContent='合成第 '+a.number+' 页 '+a.branch
   try{await add(await sheet(a,true,true));await details(a,true,add)}
   catch(e){if(batch.length>=32)throw e;missing.push('缺页或详图 '+a.number+' '+a.branch+' '+e.message)}
  }
  const jobs=zxBook.fromSnapshot(snap.notes)
  for(const [i,draw] of jobs.entries()){
   if(!dlg.open)return
   try{await add(await draw())}catch(e){if(batch.length>=32)throw e;missing.push('缺笔记页 '+(i+1))}
  }
  await publish()
  status.textContent=!count?'未生成 PDF，请下载原始数据。'+missing.join('；'):'生成 '+count+' 页，共 '+Math.ceil(count/32)+' 卷，请逐卷核对。'+missing.join('；')
 }catch(e){status.textContent='合成中止，请下载原始数据。'+e.message+' '+missing.join('；')}
 finally{exporting=false}
}

function resumeHint(){
 const bar=document.createElement('aside')
 bar.id='zxResume';bar.setAttribute('aria-label','上堂草稿')
 bar.textContent=draft.pending?'有已确认的清理尚未完成':draft.incompatible?'上堂课需原版本查看':'已继续上堂课'
 function action(text,fn){
  const b=document.createElement('button');b.textContent=text;b.onclick=()=>{bar.remove();fn()};bar.append(b)
 }
 action('继续',()=>{});action('一键导出当堂',()=>lessonMenu(true));action('管理',()=>lessonMenu())
 document.body.append(bar)
 if(!draft.pending&&!draft.incompatible)setTimeout(()=>bar.remove(),12000)
}
function lessonMenu(quick=false){
 if(quick===true&&draft.problem)return draft.emergency(true)
 if(renderOnly||exporting||!draft.ready||$('#zxSession')||window.zxBook?.open)return
 boardUI?.exit();boardUI?.cancel()
 $('#zxResume')?.remove()
 finishInk();sync()
 const dlg=document.createElement('dialog');dlg.className='atlasPDF';dlg.id='zxSession'
 const all=pages('course').filter(currentLesson).map(a=>({...a}))
 const multiple=all.some(a=>variants(a).length>1)
 dlg.innerHTML='<h3>当堂讲义</h3><p>批注与高亮 · '+all.length+' 图，含长笔记。每卷最多 32 页。</p><select aria-label="导出主题"></select> <select aria-label="视角"><option>首笔视角</option><option>按每笔姿态分图</option></select><p role="status"></p><div></div><section></section><a hidden>保存 PDF</a>'
 const [theme,poses]=dlg.querySelectorAll('select'),status=dlg.querySelector('[role=status]'),host=dlg.querySelector('div'),link=dlg.querySelector('a'),volumes=dlg.querySelector('section')
 if(multiple)status.textContent='检测到多个姿态。首笔视角合并屏幕笔迹，分图可分别对齐。'
 if(renderError)status.textContent=renderError
 if(draft.incompatible)status.textContent='引擎版本不同，草稿只读。请用原离线包重开。'
 const pref='zx:pdf-theme'
 for(const [id,p] of Object.entries(zxPalette.themes))theme.add(new Option(p.name,id))
 theme.value=zxTheme.id
 try{const last=localStorage.getItem(pref);if(Object.hasOwn(zxPalette.themes,last))theme.value=last}catch{}
 function button(text,fn,parent=host){
  const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b
 }
 let cancel=false,preview,accept,plan,operations=0
 const abort=new Error('cancel')
 const back=button('返回',()=>{if(exporting){cancel=true;status.textContent='正在取消…'}else dlg.close()})
 function unified(){
  if(draft.problem){dlg.close();return draft.emergency(false)}
  const sheets=poses.selectedIndex?all.flatMap(variants):all
  zxTheme.set(theme.value,false)
  try{localStorage.setItem(pref,theme.value)}catch{}
  dlg.close();zxBook.preview(sheets)
 }
 const run=button('讲义＋笔记 · 导出预览',unified);run.className='zxPrimary'
 button('自定义范围',()=>{dlg.close();openPDF()})
 button('备份批注',draft.backup)
 button('应急 JSON',draft.backup)
 button(draft.copy?'恢复副本 · 管理':'恢复备份 / 副本',()=>{dlg.close();recoveryMenu()})
 button('旧笔记只读导出',()=>{resetJobs();generate(true)})
 if(solid||course==='sine'){
  button(writingPause?'写时停转 · 开':'写时停转 · 关',e=>{writingPause=!writingPause;e.target.textContent='写时停转 · '+(writingPause?'开':'关')})
  button(draft.held?'恢复播放':'暂停当前姿态',()=>{draft.held=!draft.held;dlg.close()})
  if(sceneFor(active)&&allowed(active)&&(draft.held||solid&&!window.__course.rotationControl.getState().enabled)){
   button('预览当前姿态',()=>exclusive(async()=>{
    const a={...active,variant:pose()},target=all.find(v=>route(v)===key())
    if(!target)throw Error('当前页没有批注')
    status.textContent='准备预览…';clearPreview()
    const pic=await sheet(a);check()
    preview=document.createElement('img')
    preview.style.cssText='display:block;max-width:100%;max-height:40vh'
    preview.src=URL.createObjectURL(pic.blob);dlg.append(preview)
    status.textContent='仅本次导出可使用此姿态'
    accept=button('本次使用此姿态',()=>{
     Object.assign(target,a);poses.selectedIndex=0;resetJobs();status.textContent='当前分图使用预览姿态'
    })
   }))
  }
 }
 if(draft.pending)button('重试清理',()=>exclusive(async()=>{
  status.textContent=await draft.retryCleanup()?'仍被占用，请关闭其他窗口后重试':'清理完成'
 }))
 const clear=button('清空本堂，开始新课',()=>exclusive(async()=>{
  back.disabled=true;await draft.reset()
 }))
 clear.hidden=draft.risk||!draft.resume||draft.incompatible
 function clearPreview(){
  if(preview){URL.revokeObjectURL(preview.src);preview.remove();preview=null}
  accept?.remove();accept=null
 }
 function releaseLink(){
  if(link.href)URL.revokeObjectURL(link.href)
  link.removeAttribute('href');link.hidden=true
 }
 function resetJobs(){
  plan=null;volumes.replaceChildren();run.textContent='讲义＋笔记 · 导出预览'
  clearPreview();releaseLink()
 }
 function check(){if(cancel||!dlg.open)throw abort}
 function save(blob,label){
  if(!blob?.size)throw Error('PDF 为空，请重试')
  releaseLink()
  link.href=URL.createObjectURL(blob);link.download=document.title+'-'+label+'.pdf'
  link.textContent='保存 '+label;link.hidden=false;link.click()
 }
 function lock(on){
  main.dispatchEvent(new Event('zxtool'))
  for(const n of dlg.querySelectorAll('select,button'))n.disabled=on&&n!==back
  back.textContent=on?'取消':'返回'
 }
 async function exclusive(action,output=false){
  if(exporting||!dlg.open)return
  exporting=true;cancel=false;clearTimeout(timer);generation++;lock(true)
  const before=zxTheme.id,token=++operations
  try{await action()}
  catch(e){
   if(e!==abort){
    status.textContent=(output?plan?.jobs[plan.cursor]?.name||'':'')+' '+e.message
    if(output)run.textContent='重试失败页'
   }
  }finally{
   if(token===operations){
    zxTheme.set(before,false)
    if(cancel){if(output)resetJobs();status.textContent='已取消，批注保留'}
    exporting=false;lock(false)
   }
  }
 }
 // Retain only draw descriptors for previous volumes. Re-saving recomposes
 // that volume, including detail pages. No growing array of image/PDF blobs.
 async function publish(images,recipes,start,remember,history){
  const end=start+images.length-1,label=(history?'旧笔记-':'当堂讲义-')+start+'至'+end+'页'
  check();const file=await live.makePDF(images);check();save(file,label)
  if(remember){
   const tasks=recipes.slice()
   button('重新保存 '+start+'–'+end+' 页',()=>exclusive(async()=>{
    zxTheme.set(theme.value,false)
    const batch=[]
    for(const draw of tasks){
     check();status.textContent='重新合成 '+(start+batch.length)+' / '+end;await sleep(8)
     batch.push(await draw())
    }
    await publish(batch,tasks,start,false,history);status.textContent='已生成 '+label
   }),volumes)
  }
 }
 function generate(history=false){return exclusive(async()=>{
  status.textContent='正在准备 '+all.length+' 图及长笔记…'
  clearPreview()
  if(!history){
   if(draft.incompatible)throw Error('引擎版本不同，请用原离线包重开当堂草稿')
   if(draft.problem)throw Error('仅本窗口暂存，请从顶栏导出应急副本')
   await draft.assertHead()
  }
  check()
  zxTheme.set(theme.value,false)
  if(!plan){
   resetJobs()
   const notes=await (history?zxBook.previous():zxBook.prepare());check()
   const sheets=history?[]:poses.selectedIndex?all.flatMap(variants):all
   const jobs=sheets.map(a=>({a,name:'第 '+a.number+' 页 '+a.branch,draw:()=>sheet(a,true,true)}))
   jobs.push(...notes.map((draw,i)=>({name:'笔记 '+(i+1),draw})))
   if(!jobs.length)throw Error('本堂还没有批注或笔记')
   plan={jobs,history,cursor:0,offset:0,images:[],recipes:[],printed:0}
  }
  const p=plan
  async function flushVolume(){
   if(!p.images.length)return
   await publish(p.images,p.recipes,p.printed+1,true,history)
   p.printed+=p.images.length;p.images=[];p.recipes=[]
  }
  async function add(image,draw){
   await zxGeoOutput.checkJPEG(image)
   check()
   if(zxTheme.id!==theme.value)throw Error('主题已更改，请重试')
   if(!image?.blob?.size)throw Error('页面未生成，请重试')
   p.images.push(image);p.recipes.push(draw);p.offset++
   if(p.images.length===32)await flushVolume()
  }
  if(p.images.length===32)await flushVolume()
  for(;p.cursor<p.jobs.length;p.cursor++,p.offset=0){
   const job=p.jobs[p.cursor]
   status.textContent='合成 '+(p.cursor+1)+' / '+p.jobs.length+' · '+job.name+' · 已分卷 '+p.printed+' 页'
   await sleep(10);check()
   if(!p.offset)await add(await job.draw(),job.draw)
   if(job.a)await details(job.a,true,async image=>{
    const index=p.offset-1
    await add(image,async()=> (await details(job.a,true,null,index,1))[0])
    await sleep(0);check()
   },p.offset-1)
  }
  check();await flushVolume()
  status.textContent='已生成 '+p.printed+' 页，共 '+Math.ceil(p.printed/32)+' 卷。请核对每卷下载，批注仍保留。'
  plan=null;run.textContent='讲义＋笔记 · 导出预览'
  try{localStorage.setItem(pref,theme.value)}catch{}
  clear.hidden=draft.risk||!draft.resume||draft.incompatible
 },true)}
 poses.onchange=theme.onchange=resetJobs
 dlg.oncancel=e=>{if(exporting){e.preventDefault();if(!back.disabled)cancel=true}}
 dlg.onclose=()=>{cancel=true;resetJobs();dlg.remove();schedule()}
 document.body.append(dlg);dlg.showModal()
 // Keep recovery and scope controls accessible for quick exports.
}

async function inspectBackup(file){
 const check=(ok,msg='数据损坏或超出安全范围')=>{if(!ok)throw Error(msg)}
 check(file.size>0&&file.size<=16*1024*1024,'只支持 16 MiB 以内的本堂应急 JSON')
 const raw=new TextDecoder('utf8',{fatal:true}).decode(await file.arrayBuffer())
 const v=JSON.parse(raw)
 let budget=900000,points=0,pens=0,figures=0,blocks=0
 const num=(x,min=0,max=1e6)=>Number.isFinite(x)&&x>=min&&x<=max
 const int=x=>Number.isSafeInteger(x)&&x>=0
 const arr=(a,n=20000)=>Array.isArray(a)&&a.length<=n
 const plain=a=>a&&typeof a==='object'&&!Array.isArray(a)
 function walk(x,d){
  check(--budget>0&&d<26)
  if(typeof x==='number')check(Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER)
  if(typeof x==='string')check(x.length<4096&&!/[<>\u0000-\u0008]/.test(x))
  if(x&&typeof x==='object'){
   if(Array.isArray(x)){check(x.length<=100000);for(const y of x)walk(y,d+1)}
   else for(const k of Object.keys(x)){
    check(k.length<=256&&!['constructor','prototype','__proto__','innerHTML','outerHTML','srcdoc','__defineGetter__','__defineSetter__'].includes(k));walk(x[k],d+1)
   }
  }
 }
 walk(v,0)
 const allowedFields='format version created course lesson engine schema documentId head revision isolated queue entries boards splits confirmed confirmedSplits theme dpr notes sheets missing integrity'.split(' ')
 check(Object.keys(v).every(k=>allowedFields.includes(k)))
 check(typeof v.documentId==='string'&&/^[a-z0-9]+-[a-z0-9]+$/.test(v.documentId))
 check(JSON.stringify(v)===raw.trim(),'请使用未经编辑的应急 JSON 原文件')
 check(v.format==='zx-emergency'&&v.version===1&&v.schema===1,'仅支持 zx-emergency v1。旧整本笔记请从笔记页导入。')
 check(v.course===course,'备份不属于本课')
 check(v.engine===draft.phaseOne||v.engine===engine||v.engine===draft.accepted115||v.engine===draft.published120||v.engine==='18e8615e977cd043ff0c365938cc1432c00e605bd7d53f58a175d879c9fb3213'||v.engine==='6a6c5c25940afdaddfc5e4e4744968331f42d4e248144c654b1fb40fa2a3a752'||v.engine==='64a7fe837ae80faa863e638e6ce8adf7862cb9ba31c069f8c01fd68d46ee42bc'||v.engine==='faf2437219e3a8c279fe836265af564d092b8d49fd2e17b64072cccd729b3b3b'||v.engine===draft.reviewed115||v.engine===draft.trial115,'引擎版本不匹配，仅支持一期、二期验收版、关联导出试用版、复审版、a869、de27 及本版')
 if(v.engine===engine||v.engine===draft.accepted115||v.engine===draft.published120||v.engine==='18e8615e977cd043ff0c365938cc1432c00e605bd7d53f58a175d879c9fb3213'||v.engine==='6a6c5c25940afdaddfc5e4e4744968331f42d4e248144c654b1fb40fa2a3a752'||v.engine==='64a7fe837ae80faa863e638e6ce8adf7862cb9ba31c069f8c01fd68d46ee42bc'||v.engine==='faf2437219e3a8c279fe836265af564d092b8d49fd2e17b64072cccd729b3b3b'||v.engine===draft.reviewed115||v.engine===draft.trial115){
  const {integrity,...body}=v
  check(integrity===await backupDigest(JSON.stringify(body)),'备份校验和不符')
 }
 const l=v.lesson,n=v.notes,b=n.book
 check(/^[a-z0-9]{1,24}-[a-z0-9]{1,24}$/.test(l)&&int(v.created)&&int(v.queue)&&int(v.revision)&&typeof v.isolated==='boolean'&&arr(v.missing,500)&&v.missing.every(x=>typeof x==='string')&&arr(v.sheets,500)&&num(v.dpr,.25,8)&&['dark','paper','sky'].includes(v.theme))
 check(!v.head||v.head.lesson===l&&v.head.schema===1&&int(v.head.rev)&&v.head.rev<=v.revision&&draft.compatible(v.head.engine))
 check(num(b.y,-1e6)&&num(b.x,-1e6)&&num(b.z,.001,16)&&typeof b.grid==='boolean'&&typeof b.only==='boolean'&&arr(b.links,2000)&&arr(n.strokes))
 for(const a of b.links)check(a.course===course&&num(a.y)&&plain(a.view)&&typeof a.branch==='string'&&int(a.number))
 const seen=new Set()
 let seq=0
 for(const s of n.strokes){
  check(typeof s.id==='string'&&s.id.length<=100&&!seen.has(s.id)&&int(s.seq)&&s.seq>seq&&num(s.width,.1,64)&&int(s.slot)&&s.slot<5&&['pen','marker','erase'].includes(s.tool)&&num(s.lo,-8192)&&num(s.hi,s.lo)&&arr(s.points,100000)&&s.points.length)
  seen.add(s.id);seq=s.seq;blocks+=2+(s.hi-s.lo)/512
  for(const a of s.points)check(arr(a,4)&&a.length>=2&&a.every(Number.isFinite)&&num(a[0],-8192,9216)&&num(a[1],s.lo,s.hi))
  points+=s.points.length
 }
 function safeFigure(s){
  check(plain(s)&&[s.w,s.h,s.d].every(x=>num(x,.001,16384))&&arr(s.o,2)&&num(s.o[0],-32768,32768)&&num(s.o[1],-32768,1e6))
  check([s.v,s.origin].flat(2).every(x=>num(x,-32768,32768)))
 }
 check(arr(n.layer.fig,1000));for(const s of n.layer.fig)safeFigure(s)
 check(blocks<50000&&n.layer.fig.length<=1000)
 figures=zxGeometry.decode(n.layer,'notebook').fig.length
 let noteCount=n.strokes.length
 if(b.folios!==undefined){
  const ids=new Set()
  check(arr(b.folios,2000))
  for(const f of b.folios){
   check(f.src.course===course&&plain(f.src.view)&&typeof f.src.branch==='string'&&int(f.at)&&arr(f.pages,5000)&&f.at<f.pages.length)
   for(const q of f.pages){
    check(typeof q.id==='string'&&q.id.length<=100&&!ids.has(q.id)&&arr(q.strokes))
    ids.add(q.id)
    for(const shape of zxGeometry.decode(q.layer,'notebook').fig){safeFigure(shape);figures++}
    for(const s of q.strokes){
     check(num(s.width,.1,64)&&int(s.slot)&&s.slot<5&&['pen','marker','erase'].includes(s.tool)&&num(s.lo,-1e6)&&num(s.hi,s.lo)&&arr(s.points,100000)&&s.points.length)
     for(const a of s.points)check(arr(a,4)&&a.length>=2&&a.every(Number.isFinite)&&num(a[0],-1e6)&&num(a[1],s.lo,s.hi))
     points+=s.points.length;noteCount++
    }
   }
  }
 }
 const changes=[],missing=new Set(v.missing),entries=new Map(),views=new Set()
 const routeInfo=k=>{
  const [root,suffix,...rest]=k.split('~'),[,page,mode]=root.split('/')
  const row=verified.find(r=>String(r[0])===page)
  check(row&&root==='atlas2/'+page+'/'+mode&&['guide','note','black'].includes(mode)&&!rest.length&&
   (suffix===l||suffix?.startsWith(l+'-')&&/^[a-z0-9]{1,32}$/.test(suffix.slice(l.length+1))))
  return {row,mode,number:verified.indexOf(row)+1}
 }
 const layout=x=>check(plain(x)&&typeof x.signature==='string'&&[x.w,x.h,x.vw,x.vh].every(y=>num(y,1,8192))&&x.vw*x.vh*v.dpr*v.dpr<=24000000)
 const confirmView=a=>{
  const {row,mode,number}=routeInfo(a.base)
  check(a.page===row[0]&&a.number===number&&a.mode===mode&&row.includes(mode+'/'+a.branch))
 }
 for(const list of [v.entries,v.boards,v.splits,v.confirmed,v.confirmedSplits]){
  check(arr(list,5000))
  const keys=new Set()
  for(const pair of list){check(arr(pair,2)&&pair.length===2&&typeof pair[0]==='string'&&!keys.has(pair[0]));keys.add(pair[0])}
 }
 for(const [k,x] of v.entries){
  if(/^(copies|selected)\//.test(k))continue
  const [kind]=k.split('/'),key=kind==='atlas2'?k:k.slice(kind.length+1),[base,branch,...extra]=key.split('|')
  const {mode,row}=routeInfo(base)
  check(!extra.length&&(['views2','scene'].includes(kind)?row.includes(mode+'/'+branch):branch===undefined))
  if(kind==='atlas2'){
   check(arr(x));pens+=new Set(x.map(s=>s.id)).size
   for(const s of x){
    check(int(s.id)&&num(s.w,1,8192)&&num(s.h,1,8192)&&arr(s.p,100000)&&s.p.length&&row.includes(mode+'/'+s.branch)&&typeof s.erase==='boolean'&&typeof s.marker==='boolean'&&num(s.diameter,1,256)&&int(s.slot)&&s.slot<10&&arr(s.clip,4)&&s.clip.length===4&&s.clip.every(a=>num(a,0,1))&&['board','right','left','notes'].includes(s.part))
    for(const a of s.p)check(arr(a,4)&&a.length>=2&&a.every(x=>num(x,-32768,32768)))
    points+=s.p.length
    if(s.pose?.viewport)layout(s.pose.viewport)
   }
  }else if(kind==='layout')layout(x)
  else if(kind==='latest')check(row.includes(mode+'/'+x))
  else{
   check(['views2','scene'].includes(kind)&&x.base===base&&x.branch===branch&&!x.source&&!x.variant)
   confirmView(x)
   if(kind==='scene'){
    check(x.lesson===l&&x.course===course&&x.schema===1&&draft.compatible(x.engine)&&plain(x.anchor?.view)&&typeof x.token==='string'&&num(x.dpr,.25,8))
    layout(x.layout);if(x.anchor.viewport)layout(x.anchor.viewport)
    if(x.dpr!==devicePixelRatio)missing.add('显示倍率不同，底图需回原设备重绘')
   }
  }
  entries.set(k,x);changes.push([k,'set',x])
 }
 for(const a of v.sheets){
  confirmView(a)
  check(!views.has(route(a)));views.add(route(a))
  if(!entries.has('scene/'+route(a))||!entries.has('views2/'+route(a)))missing.add('缺快照 第 '+a.number+' 页 '+a.branch)
 }
 for(const [list,split,live] of [[v.boards,false,true],[v.splits,true,true],[v.confirmed,false,false],[v.confirmedSplits,true,false]]){
  for(const [base,state] of list){
   const {mode}=routeInfo(base),c={course,lesson:l,base,mode,scope:'black',branch:'黑板',copy:base}
   const store=split?zxSplitStore:zxGeoStore
   check((mode!=='black')===split&&state.version===1&&state.key===store.key(c)&&int(state.rev))
   const list=split?state.layer.rows:state.layer.fig
   check(arr(list,1200))
   for(const value of list){
    safeFigure(split?value.figure:value)
    if(split&&value.branch!==null)check(routeInfo(base).row.includes(mode+'/'+value.branch))
   }
   const layer=store.snapshot(c,state.layer,state.rev).layer
   if(!live)continue
   if(split&&layer.rows.length)check(zxSplit.same(layer.layout,entries.get('layout/'+base)))
   figures+=split?layer.rows.length:layer.fig.length
   changes.push((split?store.change:store.boardChange)(c,undefined,layer).change)
  }
 }
 if(b.sections!==undefined){
  check(arr(b.sections,2000)&&num(b.legacyEnd))
  let previous=-1
  for(const a of b.sections){
   check(num(a.y)&&a.y>previous&&a.lesson===l&&typeof a.end==='boolean'&&typeof a.id==='string'&&int(a.revision))
   previous=a.y
   if(!a.end){confirmView(a);check(b.links.some(r=>r.id===a.id&&r.y===a.y))}
  }
 }
 for(const [k,x] of entries){
  if(!k.startsWith('atlas2/'))continue
  for(const s of x)if(!s.erase&&s.part!=='left'&&!views.has(k+'|'+s.branch))missing.add('讲义清单缺项 '+k.split('/')[1]+' '+s.branch)
 }
 const roots=new Map()
 for(const [key] of changes){
  const base=key.match(/atlas2\/[^/~]+\/(?:guide|note|black)~[a-z0-9-]+/)?.[0]
  if(!base)continue
  const root=base.split('~')[0]
  if(!roots.has(root))roots.set(root,new Set([root]))
  roots.get(root).add(base)
 }
 for(const [root,bases] of roots){
  const selected=v.entries.find(([k])=>k==='selected/'+root)?.[1]
  changes.push(['copies/'+root,'set',[...bases]],['selected/'+root,'set',bases.has(selected)?selected:[...bases].at(-1)])
 }
 check(points<=200000&&pens<=20000&&figures<=1200)
 if(v.isolated)missing.add('隔离暂存，仅含已载入内容')
 if(v.queue)missing.add('含当时未落盘操作')
 check(v.sheets.length||noteCount||figures||pens,'空备份')
 const summary=v.sheets.length+' 张讲义 · 批注 '+pens+' 笔 · 笔记 '+noteCount+' 笔 · 几何 '+figures+' 个 · 缺项或提示 '+missing.size
 return {v,changes,summary,details:[...missing].join('；')}
}
async function backupDigest(raw){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
function recoveryMenu(){
 const d=document.createElement('dialog')
 d.className='atlasPDF';d.id='zxRecover'
 d.innerHTML='<h3>应急恢复 · 新副本</h3><p>仅同课一期、二期验收版、关联导出试用版、复审版和本版 zx-emergency v1 原文件，最大 16 MiB。旧版无校验和，请仅选本人可信备份。笔记单独备份从笔记页导入。</p><input type="file" accept=".json"><p role="status"></p><button hidden>确认恢复到新副本</button><hr><section></section><button>返回</button>'
 const [run,back]=d.querySelectorAll('button'),input=d.querySelector('input'),status=d.querySelector('[role=status]'),list=d.querySelector('section')
 let plan
 function entry(key,title){
  const b=document.createElement('button');b.textContent=title;b.style.whiteSpace='normal'
  b.onclick=async()=>{
   try{
    window.zxFlush();await draft.settled()
    if(draft.risk)throw Error('本堂尚未保存')
    const u=new URL(location.href)
    if(key)u.searchParams.set('zxCopy',key);else u.searchParams.delete('zxCopy')
    location.replace(u.href)
   }catch(e){status.textContent=e.message}
  }
  list.append(b)
 }
 if(draft.copy)entry('','回原堂')
 draft.copies().then(async keys=>{
  for(const k of keys){
   const x=await draft.copyInfo(k)
   if(x)entry(k,(draft.copy.endsWith(k)?'当前副本 ':'打开副本 ')+new Date(x.time).toLocaleString()+' · '+x.summary)
  }
 }).catch(()=>status.textContent='副本目录不可读')
 input.onchange=async()=>{
  run.hidden=true;plan=null;input.disabled=true
  try{
   await draft.copies()
   plan=await inspectBackup(input.files[0]);status.textContent=plan.summary+'。'+plan.details;run.hidden=false
  }catch(e){status.textContent='无法恢复 · '+e.message.slice(0,120)}
  finally{input.disabled=false}
 }
 run.onclick=async()=>{
  if(!plan||!confirm('新建独立副本？原稿和本堂保持不变。'))return
  input.disabled=run.disabled=back.disabled=true
  try{
   const key=await draft.restore(plan)
   entry(key,'打开新副本 · '+plan.summary)
   run.hidden=true;plan=null;status.textContent='副本已保存，可从本课恢复菜单重开'
  }catch(e){status.textContent=e.message}
  finally{input.disabled=run.disabled=back.disabled=false}
 }
 back.onclick=()=>d.close();d.onclose=()=>d.remove()
 document.body.append(d);d.showModal()
}

 function sync(restore=true){
  initSequence()
  if(busy)return
  const a=describe()
  if(!a)return
  const root=rootOf(a)
  if(draft.ready&&!renderOnly&&!draft.incompatible)resumeRoot(root)
  a.base=preview.get(root)||data.get('selected/'+root)||root
  if(a.mode==='black')a.branch='黑板'
  if(restore!==2&&active?.base===a.base&&active.branch===a.branch){Object.assign(active,a);return}
  busy=true
  try{
   window.zxProjection?.cancel();finishInk();clearTimeout(timer);generation++;detachUI();active={...a,...bounds()}
   window.zxProjection?.queue()
   const old=data.get(views+key())
   if(restore&&old&&!draft.incompatible&&a.mode!=='black')applyView(old.view)
   window.zxExperiment?.mount(active,old?.view?.lab)
   window.zxRestore?.();repaint()
  }finally{busy=false;schedule()}
 }
 function marks(){return list().filter(v=>visible(v)&&v.text!==undefined)}
 function setMarks(items){
  if(frozen())return
  remember()
  const before=snapshotBoard()
  const kept=list().filter(v=>!visible(v)||v.text===undefined)
  for(const item of items)if(!item.part)Object.assign(item,{id:++seq,part:item.fixed?'left':'notes',branch:active.branch})
  data.set(active.base,kept.concat(items));if(before)recordBoard(before);undoClear=null;save()

 }
 function undo(){
  if(frozen())return
  finishInk()
  if(history().past.length)return stepBoard(false)
  if(undoClear?.key===key()){
   for(const [k,v] of undoClear.entries)data.set(k,v)
   restoreBoard(undoClear.geometry)
   undoClear=null
  }else{
   const last=list().filter(visibleItem=>visible(visibleItem)).sort((a,b)=>b.id-a.id)[0]
   if(!last)return
   history().future.push(snapshotBoard())
   data.set(active.base,list().filter(v=>last.round?v.id!==last.id:!visible(v)||(last.group?v.group!==last.group:v.id!==last.id)))
  }
  window.zxRestore();save()
 }
 function clear(all){
  if(frozen())return alert('原版只读，请新建无墨副本。')
  finishInk()
  if(!confirm(all?'清除本题所有模式和选项的批注？':'清除当前图批注？其他选项及共享题干保留。'))return
  if(all&&!confirm('再次确认清除整题？可立即撤销。'))return
  const entries=all?[...data].filter(([k])=>String(k).startsWith(prefix+active.page+'/')&&k===(data.get('selected/'+k.split('~')[0])||k.split('~')[0])):[[active.base,list()]]
  const keys=entries.map(([k])=>k)
  if(all)for(const [k] of [...draft.boards,...draft.splits])if(k.startsWith(prefix+active.page+'/')&&data.get('selected/'+k.split('~')[0])===k&&!keys.includes(k))keys.push(k)
  for(const k of keys)if(!currentLesson({base:k})||pinned.has(k)||preview.has(k.split('~')[0]))return alert('存在只读原版，未清除')
  const before=snapshotBoard(keys)
  undoClear={key:key(),entries,geometry:before}
  for(const k of keys)if(hasBoard(k))draft.putBoard(k,{...draft.boards.get(k).layer,fig:[]})
  for(const [k,v] of entries)if(currentLesson({base:k}))data.set(k,all?[]:v.filter(i=>!visible(i)||i.part==='left'))
  for(const k of keys)if(hasSplit(k)){
   const s=splitAt(k)
   draft.putSplit(k,{...s,rows:all?[]:s.rows.filter(i=>i.branch!==active.branch)})
  }
  if(all)for(const k of keys)histories.delete(k)
  recordBoard(before);undoClear=null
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
 async function bind(){
  await draft.loaded
  if(!renderOnly){while(!window.zxProjection)await sleep(20);detachUI();active=null;sync(2);zxProjection.refresh();main.dispatchEvent(new Event('zxtool'));if(!draft.problem&&!draft.message?.includes('核对')&&(draft.resume||draft.pending))resumeHint();schedule()}
  if(!$('#prints')){
   const target=document.createElement('div')
   target.id='prints';document.body.append(target)
  }
  $('#wipe').textContent='清当前图';$('#wipe').onclick=()=>clear(false)
  // Either the tray or the mounted dock can be ready first.
  const host=$('.zxExtra')||$('#zxTray')
  for(const [id,title,fn] of [['zxClearQuestion','清整题',()=>clear(true)],['zxRecoverOld','找回旧墨',legacy],['zxLesson','当堂设置',()=>lessonMenu()]]){
   const b=$('#'+id)||document.createElement('button')
   b.id=id;b.type='button';b.textContent=title;b.onclick=fn
   if(b.parentNode!==host)host.append(b)
  }
  $('#undoInk').onclick=undo
  $('#exportBtn').onclick=()=>lessonMenu()
  sync()
 }
 if(document.readyState==='complete')setTimeout(bind,0)
 else addEventListener('load',()=>setTimeout(bind,0))
 for(const ev of ['click','keydown','input'])document.addEventListener(ev,e=>{
  if(e.target.closest?.('#zxResume,#zxOldInk,#zxClearOld,#moreInk,#zxDisplay,.zxFloat>button,.zxCorner,.zxTab,#zxOriginal,#splitter,#btn-projector,#zoom,#zxNotes,#zxNotebook,.atlasPDF,#exportBtn,.zxTheme'))return
  if(e.target.closest?.('.zxDock,#pens,#overlay,#paper,#slate')||drawing)return
  if(document.documentElement.hasAttribute('data-zx-live-resize'))window.zxProjection?.cancel()
  persist()
  if(ev!=='input'&&hasVisible()&&!e.target.closest?.('#pens,#overlay,#paper,#slate,#gl,#plot,.zxDemo canvas'))snapshot()
  setTimeout(()=>{sync();schedule()},0)
 },true)
 // A new graph gesture invalidates a pending idle capture as well.
 main.addEventListener('pointerdown',()=>{clearTimeout(timer);generation++},true)
 function hasVisible(){return !!active&&has(active)}
 document.addEventListener('pointerup',e=>{if(!e.target.closest?.('.zxDock,#zxOldInk,#zxClearOld,#moreInk,#zxNotebook,.atlasPDF,#pens,#exportBtn'))schedule()},true)
 function flushPage(){
  finishInk();persist()
  if(hasVisible()&&!frozen())snapshot()
  window.zxFlush()
 }
 addEventListener('pagehide',flushPage)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushPage()})
 zxTheme.listen(()=>{repaint()})
 const cache=new Map()
 const db=new Promise(resolve=>{
  let req
  try{req=indexedDB.open(window.zxPrefix+'frames',1)}catch{return resolve(null)}
  req.onupgradeneeded=()=>req.result.createObjectStore('shots')
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null)
 })
 async function legacyGet(id){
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
  for(const k of new Set([...data.keys(),...draft.boards.keys(),...draft.splits.keys()])){
   const items=list(k)
   if(!String(k).startsWith(prefix)||scope==='question'&&!k.startsWith(prefix+active.page+'/'))continue
   if(!content(k))continue
   const branches=new Set(items.filter(i=>!i.erase&&i.part!=='left').map(i=>i.branch))
   if(hasBoard(k))branches.add("黑板")
   if(hasSplit(k))for(const b of S.branches(splitAt(k),branches,data.get('latest/'+k)))branches.add(b)
   if(!branches.size&&items.some(i=>!i.erase))branches.add(data.get('latest/'+k)||items.find(i=>!i.erase).branch)
   for(const branch of branches){
    const v=data.get(views+k+'|'+branch)
    result.push(v||{base:k,branch,number:k.split("/")[1]})
   }
  }
  return result.sort((a,b)=>a.number-b.number)
 }
 async function sheet(a,include=true){
  const source=a.source,records=source?.data||data
  if(wrongSurface(a.base,records.get('layout/'+a.base)))throw Error('原笔书写层与页面尺寸不符，已保留原稿，请另建副本')
  const shot=a.preset?await fresh(a):a.source||a.variant?await enqueue(()=>obtain(a,true)):await get(route(a))
  if(!a.preset&&shot?.layout?.signature&&records.get('layout/'+a.base)?.signature!==shot.layout.signature)throw Error('底图版式已变化，请重新打开该页后重试')
  if(shot&&(shot.base!==a.base||shot.branch!==a.branch))throw Error('版式与分图不匹配')
  if(shot&&!shot.theme&&zxTheme.light&&shot.frame.ops.some(([,k,v])=>k==='image'&&typeof v[0]==='string'&&v[0].startsWith('data:image/png')&&!v[5]))throw Error('旧版位图仅支持深海夜蓝，请换主题重试')
  if(!shot)throw Error('请重新打开第'+a.number+'页 '+a.branch)
  let split=source?source.splits.get(a.base)?.layer:splitAt(a.base)
  if(split&&a.match)split={...split,rows:split.rows.filter(r=>r.part==='left'||r.branch===a.branch&&poseKey(r.pose)===a.match)}
  const layer=split?S.layer(split,a.branch):(source||draft).boards.get(a.base)?.layer,geo=!!layer?.fig.length
  let mask,area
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
   if(a.preset){frame.trial=true;return live.composite(frame,include,true)}
   const ink=document.createElement('canvas')
   ink.width=Math.round(frame.W*2);ink.height=Math.round(frame.H*2)
   for(const v of (source?records.get(a.base)||[]:list(a.base)))if(v.p&&visible(v,a)&&(!a.match||v.part!=="right"||v.erase||poseKey(v.pose)===a.match))paint(v,ink.getContext('2d'))
   const panels=frame.panels||item.frame.ops.find(o=>o[1]==='handwriting')?.[2][6]||[]
   if(geo){mask=ink;area=frame}
   else frame.ops.push([false,'handwriting',[ink.toDataURL(),frame.left,frame.top,frame.W,frame.H,false,panels]])
   try{return await live.composite(frame,include)}finally{if(!geo)ink.width=0}
  }
  const base=await compose(shot)
  const c=document.createElement('canvas'),g=c.getContext('2d'),w=c.width=base.w,h=base.h
  c.height=h+64;g.fillStyle=zxTheme.p.page;g.fillRect(0,0,w,h+64)
  const image=async b=>{const img=new Image();img.src=URL.createObjectURL(b);try{await img.decode();return img}finally{URL.revokeObjectURL(img.src)}}
  const decoded=await image(base.blob);g.drawImage(decoded,0,64);decoded.removeAttribute('src')
  // Each frame receives the shared strokes directly, never a crop from a different branch.
  g.fillStyle=zxTheme.p.gold;g.font='bold 32px sans-serif'
  g.fillText((a.continued?'续卷 · ':'')+'第 '+a.number+' 页   ·   '+(a.ordinal?'分图 '+a.ordinal+'   ':'')+a.branch+'   '+({guide:'讲解',note:'批注',black:'自由黑板'}[a.mode]||'')+'   '+(a.variant?'指定姿态 · ':sceneFor(a)?.first?'首笔视角 · ':'')+(shot.title||''),28,44,w-56)
  if(geo){
   if(split&&(Math.abs(area.W-layer.frame[0])>.5||Math.abs(area.H-layer.frame[1])>.5||!S.same(split.layout,shot.layout)))throw Error('分栏尺寸不符，已保留原图')
   const ratio=split?Math.min(2.5,3200/Math.max(area.W,area.H)):h/area.H,left=split?(Math.max(area.W,area.H)-area.W)*ratio/2:(w-area.W*ratio)/2
   const T=split?zxGeometry.transform([left,64],[ratio*area.W/layer.frame[0],ratio*area.H/layer.frame[1]]):zxGeometry.black(layer.frame,{left,top:64,width:area.W*ratio,height:h})
   const plan=split?splitPlan(split,a.branch,layer):zxGeoPDF.plan(layer,{zoom:Math.min(T.sx,T.sy)/ratio,clip:[0,0,...layer.frame]})
   const ink=document.createElement('canvas');ink.width=w;ink.height=c.height
   ink.getContext('2d').drawImage(mask,left,64,area.W*ratio,split?area.H*ratio:h);mask.width=0
   return zxGeoOutput.page(c,ink,plan,T,[left,64,w-left,c.height],false)
  }
  try{return {w,h:c.height,blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.94))}}finally{c.width=0}
 }
 // Use the same viewport-aware label placement as an unselected screen layer.
 function splitPlan(state,branch,layer){
  const raw=zxSplitPDF.plan(state,branch)
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  zxGeoDraw.render(svg,layer,zxGeometry.transform([0,0],[1,1]),{clip:S.clip(state),theme:zxTheme.id,controlsVisible:false})
  const groups=new Map([...svg.querySelectorAll('[data-id]')].map(g=>[g.dataset.id,g]))
  const ops=[]
  // Plan emits one figure at a time. Read actual SVG paint order for labels.
  for(const f of layer.fig){
   const group=groups.get(String(f.id))
   if(!group)continue
   const model=zxGeoDraw.model(f,{zoom:1,clip:S.clip(state)})
   ops.push(...model.ops.filter(o=>o.type!=='text'))
   for(const t of group.querySelectorAll('text'))ops.push({type:'text',p:[+t.getAttribute('x'),+t.getAttribute('y')],text:t.textContent,size:+t.getAttribute('font-size'),fill:'text',anchor:'middle',opacity:1})
  }
  return {...raw,paint({emit,T,theme}){for(const op of ops)emit(op,T,theme)}}
 }
 // Freeze the crop recipe from the same isolated frame as the marked slide.
 async function extraPlan(a,measure=false){
  const shot=a.preset?await fresh(a,measure):a.variant?await enqueue(()=>obtain(a,true)):await get(route(a))
  if(!shot?.frame||shot.base!==a.base||shot.branch!==a.branch)throw Error('第 '+a.number+' 页快照缺失或分支不匹配')
  const {frame,theme}=shot,warnings=new Set(),full=[],missing=[]
  const old=(frame.details||[]).map(frame=>({frame,theme,label:'完整详页'}))
  if(!frame.regions)return {full:old,missing:old,warnings:['旧快照缺少视口，保留带墨主图及原有详页']}
  const strokes=list(a.base).filter(s=>s.p?.length&&visible(s,a))
  const layout=(a.variant||sceneFor(a)?.anchor)?.viewport||shot.layout
  if(hasSplit(a.base,a.branch)){
   const split=splitAt(a.base)
   if(!S.same(split.layout,shot.layout))throw Error('第 '+a.number+' 页几何坐标不匹配，保留原稿')
   warnings.add('分栏几何按原坐标保留在主图，不推算屏外位置')
  }
  const width=Math.max(frame.W,frame.H)/1.05
  for(const r of frame.regions){
   if(!r.lines.length||r.sx||r.width-r.visibleWidth>2){
    return {full:old,missing:old,warnings:['正文横向溢出或行界不明，已保留带墨主图和原有完整详页']}
   }
   const spans=r.lines.map(([t,b])=>[t,b]),ink=[]
   // Only a wholly contained, same-layout stroke has a unique scroll owner.
   // A crop replays its erasers on an isolated alpha layer in original order.
   let unsafe=false
   for(const s of strokes){
    const v=s.pose?.viewport,rad=s.erase?s.diameter/2:s.marker?12:1.5
    let l=Infinity,t=Infinity,b=-Infinity,h=-Infinity
    for(const [x,y] of s.p){
     const X=frame.left+x*frame.W/s.w,Y=frame.top+y*frame.H/s.h
     l=Math.min(l,X-rad);h=Math.max(h,X+rad);t=Math.min(t,Y-rad);b=Math.max(b,Y+rad)
    }
    if(h<r.x||l>r.x+r.width||b<r.lo||t>r.hi)continue
    const sy=v?.scroll?.[r.slot]
    if(!Number.isFinite(sy)||v.signature!==layout?.signature||s.w!==v.w||Math.abs(s.h-v.h)>1||
     r.sx||l<r.x||h>r.x+r.width||t<r.lo||b>r.hi||r.slot>=4&&v.scroll[0]!==layout.scroll[0]){
     unsafe=true;continue
    }
    if(sy!==r.sy)warnings.add('滚动前后的墨迹按原笔位置补印，主图保留屏幕原迹')
    const dy=sy-r.sy
    ink.push({s,dy,t:t+dy,b:b+dy})
   }
   if(unsafe){
    warnings.add('跨栏或坐标不明，笔迹与擦除仅保留在带墨主图')
    ink.length=0
   }
   for(const p of ink)if(!p.s.erase)spans.push([p.t,p.b])
   const bands=[]
   for(const [t,b] of spans.sort((a,b)=>a[0]-b[0])){
    const last=bands.at(-1)
    if(last&&t<last[1])last[1]=Math.max(last[1],b)
    else bands.push([t,b])
   }
   const W=Math.max(width,r.width+16),limit=W*.69-60
   if(W>width*1.05)warnings.add('超宽内容按整块适配')
   function paginateRows(rows,label,target){
    for(let i=0;i<rows.length;){
     const top=rows[i][0]
     let end=rows[i++][1]
     while(i<rows.length&&rows[i][1]-top<=limit)end=rows[i++][1]
     if(end-top>limit)warnings.add('超高内容按整块适配')
     const dx=(W-r.width)/2-r.x+r.sx,dy=46-top
     const ops=[[false,'save',[]],[false,'clipBox',[0,45,W,end-top+2]],[false,'translate',[dx,dy]],...r.commands,[false,'restore',[]]]
     const marks=ink.filter(p=>p.b>top&&p.t<end)
     target.push({frame:{W,H:end-top+62,left:0,top:0,ops},theme,label,marks,dx,dy,source:[frame.left,frame.top,frame.W,frame.H],
      title:'第 '+a.number+' 页 · '+(a.ordinal?'分图 '+a.ordinal+' · ':'')+a.branch+' · '+label})
    }
   }
   paginateRows(bands,'完整详页',full)
   paginateRows(bands.filter(([t])=>t<r.lo),'前文',missing)
   paginateRows(bands.filter(([t,b])=>t>=r.lo&&b>r.hi),'续文',missing)
  }
  missing.sort((a,b)=>Number(a.label==='续文')-Number(b.label==='续文'))
  return {full,missing,warnings}
 }
 async function extraImage(recipe){
  const {theme,marks,dx,dy,source,title}=recipe
  const f=zxMedia.frame(recipe.frame,theme)
  if(title)f.ops.push([false,'text',[title,'normal 700 18px sans-serif',zxTheme.p.gold,18,22,f.W-36,false]])
  if(marks?.length){
   const [x,y,w,h]=source,mask=document.createElement('canvas')
   mask.width=Math.round(w*2);mask.height=Math.round(h*2)
   const g=mask.getContext('2d')
   // Use an output-sized transparent layer to also cover negative source y.
   const dest=document.createElement('canvas')
   dest.width=Math.ceil(f.W*2);dest.height=Math.ceil(f.H*2)
   const c=dest.getContext('2d');c.scale(2,2);c.beginPath();c.rect(0,45,f.W,f.H-60);c.clip()
   for(const p of marks){
    g.clearRect(0,0,mask.width,mask.height)
    if(!p.s.erase)paint(p.s,g)
    else{
     // Preserve the exact brush diameter and rounded path from trace().
     g.fillStyle='#000';g.fillRect(0,0,mask.width,mask.height);paint(p.s,g)
     g.globalCompositeOperation='xor';g.fillRect(0,0,mask.width,mask.height);g.globalCompositeOperation='source-over'
    }
    c.globalCompositeOperation=p.s.erase?'destination-out':'source-over'
    c.drawImage(mask,x+dx,y+dy+p.dy,w,h)
   }
   f.ops.push([false,'image',[dest.toDataURL(),0,0,f.W,f.H,false]])
   mask.width=dest.width=0
  }
  f.trial=true;return live.composite(f,true)
 }
 async function details(a,include=true,emit,skip=0,limit=Infinity){
  const shot=a.source||a.variant?await enqueue(()=>obtain(a,true)):await get(route(a)),result=[]
  for(const f of shot?.frame.details||[]){
   if(skip>0){skip--;continue}
   if(!include&&f.optional)continue
   const frame=zxMedia.frame(f,shot.theme)
   const out=await live.composite(frame,include)
   // These pages are rasterized. Diagram strokes are already in the bitmap.
   const image={w:out.w,h:out.h,blob:out.blob}
   if(emit)await emit(image);else result.push(image)
   if(--limit===0)break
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
   if(!has(active)&&!frozen())await snapshot(true)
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
    for(const a of all){status.textContent='合成 '+(imgs.length+1)+' / '+all.length;imgs.push(await sheet(a,steps.checked));imgs.push(...await details(a,steps.checked))}
    const file=await live.makePDF(imgs);checkTheme();link.href=URL.createObjectURL(file);link.download=document.title+'-课堂板书.pdf';link.hidden=false;link.click()
    status.textContent='已生成 '+imgs.length+' 页'
   }catch(e){status.textContent=e.message;console.error(e)}finally{ok.disabled=false}
  }
 }
 return {presets,visiblePage,preset,audit,geometryReason,canGeometry:writable,toggleGeometry(){if(!writable())return alert('几何不可用 · '+geometryReason());refreshUI();boardUI?.toggle()},exitGeometry(){boardUI?.exit()},canRedo:()=>!!active&&!frozen()&&history().future.at(-1)?.branch===active.branch,restoreLast,refreshUI,geometry,commitGeometry,redo:()=>stepBoard(true),replay,captureNow,variants,sceneFor,lessonMenu,begin,discard(){down=null;drawing=false;schedule()},layout,frozen,select,fork,original,finish:finishInk,freeze(){pinned.add(active.base)},describe,readView,applyView,pages,sheet,details,extraPlan,extraImage,async detailCount(a){const shot=await get(route(a));if(!shot?.frame)throw Error("讲义快照不完整");return shot.frame.details?.length||0},makeBookPDF:images=>live.makePDF(images),
  async pause(){finishInk();sync();persist();window.zxFlush();await draft.settled()},sync,commit,render:renderInk,marks,setMarks,persist,save,undo,has:()=>active&&has(active),canUndo:()=>!!active&&!frozen()&&(history().past.length?history().past.at(-1).branch===active.branch:undoClear?.key===key()||list().some(v=>visible(v))),pdf:v=>live=v,snapshot}
}
;(function projection(course,zxDock){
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
  const dialog=document.createElement('dialog'),cover=document.createElement('div')
  const session=new Map(),atlas=window.atlas
  bar.id='splitter';bar.tabIndex=0;bar.setAttribute('role','separator');bar.setAttribute('aria-orientation','vertical')
  bar.title='拖动调宽 · 双击或 Home 复位';bar.setAttribute('aria-label',bar.title)
  if(!bar.isConnected)main.append(bar)
  cover.id='zxOriginal';cover.hidden=true;main.append(cover)
  dialog.id='zxDisplay'
  document.body.append(dialog)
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
   const stack=cols&&(W<322+minRight||solid&&main.clientWidth<840)
   main.toggleAttribute('data-stack',stack)
   cols=cols&&!stack
   main.toggleAttribute('data-columns',cols)
   return {gap,pad}
  }
  function width(x,{pad,gap}){
   main.style.setProperty('--zx-left',x+'px')
   main.style.setProperty('--zx-line',pad+x+gap/2-3+'px')
   const percent=Math.round(x/W*100)
   bar.setAttribute('aria-valuenow',percent)
   bar.setAttribute('aria-valuetext','左栏 '+percent+'%')
  }
  function update(){
   cancelAnimationFrame(raf);raf=0
   if(drag)return
   const {gap,pad}=dimensions(),l=atlas.layout(),saved=l.saved
   shown=saved?.level??level;font(shown)
   btn.textContent='字号 · '+names[shown]
   const natural=solid?(kind==='solution'?Math.min(.52,780/W):Math.min(innerWidth<=1180 ? .42 : .44,680/W)):tri ? .44 : .43
   ratio=saved?.ratio??session.get(page)??(Number(read(pref()))||natural)
   if(cols)width(clamp(W*ratio),{gap,pad})
   // A WebKit grid can resolve an absolute canvas' percentage height
   // against the content area. Use the real padding box for that canvas.
   const ink=$('#overlay')
   if(main.clientWidth&&main.clientHeight){
    const box=main.getBoundingClientRect(),css=getComputedStyle(main)
    for(const [prop,target] of [['width',box.width-parseFloat(css.borderLeftWidth)-parseFloat(css.borderRightWidth)],['height',box.height-parseFloat(css.borderTopWidth)-parseFloat(css.borderBottomWidth)]]){
     if(ink.style.getPropertyPriority(prop)==='important')continue
     const client=prop==='width'?main.clientWidth:main.clientHeight
     if(Math.abs(ink.getBoundingClientRect()[prop]-client)<=.5||Math.abs(target-client)>.5)continue
     const size=target+'px'
     if(ink.style.getPropertyValue(prop)!==size)ink.style.setProperty(prop,size)
    }
   }
   original(l)
   requestAnimationFrame(fit)
  }
  function fit(){
   if(drag||!cover.hidden)return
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
  function queue(){if(!drag&&!raf)raf=requestAnimationFrame(update)}
  function original(l){
   const frozen=atlas.frozen()
   main.toggleAttribute('data-frozen',l.protected)
   if(!frozen){
    token=null;cover.hidden=true;cover.replaceChildren()
    return
   }
   const key=devicePixelRatio+'|'+l.base+'|'+l.branch+'|'+zxTheme.id+'|'+$('#overlay').style.opacity
   if(token?.key===key)return
   const run=token={key,status:'读取中'}
   const deadline=setTimeout(()=>{
    if(token!==run||run.status!=='读取中')return
    run.expired=true
    failed('原版读取超时，请重试或新建无墨副本')
   },20000)
   cover.hidden=false
   const action=document.createElement('button');action.textContent='原版等比查看 · 调整布局';action.onclick=menu
   if(l.resume){
    action.textContent='返回本堂书写'
    action.onclick=()=>{atlas.select(l.resume);update()}
   }
   const retry=document.createElement('button')
   retry.textContent='重试原版';retry.className='zxRetry'
   retry.onclick=()=>{token=null;update()}
   function failed(reason){
    if(token!==run)return
    const panel=document.createElement('div'),leave=document.createElement('button')
    clearTimeout(deadline);run.status=reason
    panel.className='zxRecover'
    leave.textContent='退出只读 · 新建无墨副本'
    leave.disabled=window.zxDraft.incompatible||!window.zxDraft.ready
    leave.onclick=()=>change(()=>{})
    panel.append(reason,document.createElement('br'),'原件已保留。恢复原布局后重试，或在同页副本继续书写。',document.createElement('br'),retry,leave)
    cover.replaceChildren(panel,action)
   }
   if(l.history&&!l.protected){
    clearTimeout(deadline);run.status='历史空页'
    cover.replaceChildren('历史空页 · 只读',action);return
   }
   cover.replaceChildren('正在读取原版…',action)
   atlas.original().then(pic=>{
    if(token!==run||run.expired)return
    const img=new Image();img.alt='原版快照';img.src=URL.createObjectURL(pic.blob)
    img.onload=()=>{clearTimeout(deadline);URL.revokeObjectURL(img.src);if(!run.expired)run.status='已显示'}
    img.onerror=()=>{img.onload();failed('原图读取失败')}
    const status=document.createElement('span')
    status.className='zxReadOnly';status.textContent=l.history?'历史版本 · 只读':'原版只读 · 恢复原布局后重试'
    cover.replaceChildren(img,action,status,retry)
   }).catch(e=>{if(!run.expired)failed(e.message||'原图重建失败')})
  }
  function close(){if(dialog.open)dialog.close()}
  function change(fn){
   atlas.finish()
   if(!atlas.layout().protected){close();fn();update();return}
   dialog.innerHTML='<b>此题已有笔迹</b><p>保留所有分图和共享笔迹的原版布局。重排会新建无墨副本，可从字号菜单查看保留版本。</p><div><button autofocus>保留原版</button><button>新建无墨副本</button></div>'
   const [stay,copy]=dialog.querySelectorAll('button')
   stay.onclick=()=>{close();update()}
   copy.onclick=async()=>{
    copy.disabled=true
    const before=atlas.layout()
    try{
     if(!atlas.frozen()&&!await atlas.snapshot(true))throw Error()
    }catch{copy.disabled=false;alert('原版快照保存失败，已停止重排。');return}
    if(!dialog.open||before.base!==atlas.layout().base||before.branch!==atlas.layout().branch)return
    close();atlas.fork();update();fn();update()}
   if(!dialog.open)dialog.showModal()
   stay.focus()
  }
  function setRatio(v){change(()=>session.set(page,v))}
  function reset(){change(()=>{session.delete(page);try{localStorage.removeItem(pref())}catch{}})}
  function menu(){
   cancel()
   update()
   dialog.innerHTML='<b>字号　'+names[shown]+'</b><div>'+names.map((n,i)=>'<button aria-pressed="'+(i===shown)+'">'+n+'</button>').join('')+'<button>恢复默认</button></div><b>分栏　'+(cols?bar.getAttribute('aria-valuetext'):'当前单栏')+'</b><div><button>恢复比例</button><button>设为本课默认</button></div><small>图形缩放请用图区的缩放控件，字号只调整文字。</small><div><button>完成</button></div><details><summary>扩展显示指引</summary><small>连接外屏后在系统显示设置选择扩展，将课程窗口移到外屏，再开启全屏。镜像模式保持原屏比例，屏幕比例不同时系统可能留黑边，网页无法消除。</small></details>'
   const buttons=dialog.querySelectorAll('button')
   buttons.forEach((b,i)=>{if(i<4)b.onclick=()=>change(()=>{level=i%3;write(sizes,level)})})
   buttons[4].disabled=buttons[5].disabled=!cols
   buttons[4].onclick=reset;buttons[5].onclick=()=>{write(pref(),left.getBoundingClientRect().width/W);close()}
   buttons[6].onclick=close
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
   if(l.history){
    const hint=document.createElement('p')
    hint.textContent='历史版本只读，未计入当堂讲义。原图不可用时，可在当堂设置中备份批注。'
    dialog.append(hint)
   }
   if(l.protected){
    const copy=document.createElement('button')
    copy.textContent='另建无墨副本'
    copy.onclick=()=>change(()=>{})
    dialog.append(copy)
   }
   for(const id of l.versions){
    if(id===l.base)continue
    const b=document.createElement('button');b.textContent=id===l.resume?'返回本堂书写':id===l.root?'历史原版 · 只读':(window.zxDraft.owns(id)?'本堂副本 ':'历史副本 · 只读 ')+id.split('~').pop()
    b.onclick=()=>{close();atlas.select(id);update()};dialog.append(b)
   }
   const panel=document.createElement('details'),summary=document.createElement('summary'),info=document.createElement('small')
   summary.textContent='本机诊断 · 不上传'
   info.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
   const copy=document.createElement('button')
   copy.textContent='复制故障摘要'
   copy.onclick=async()=>{const text=zxDraft.summary();try{await navigator.clipboard.writeText(text);copy.textContent='已复制'}catch{prompt('请复制故障摘要',text)}}
   panel.append(summary,copy,info);dialog.prepend(panel)
   panel.ontoggle=()=>{if(panel.open)info.textContent='尺寸顺序：窗口、页面、书写层、DPR、布局\n'+Object.entries(window.zxAudit()).filter(([,v])=>v!==undefined).map(([k,v])=>k+'  '+(typeof v==='string'?v:JSON.stringify(v))).join('\n')}
   if(!dialog.open)dialog.showModal()
  }
  function redraw(){
   window.zxResizeGraph?.()
   if(tri){
    const fig=$('#fig'),s=fig?.getScreenCTM()?.a
    if(s>0)fig.style.setProperty('--zx-svg',parseFloat(getComputedStyle($('#mode')||btn).fontSize)/s+'px')
   }
  }
  function paintDrag(){
   if(!drag)return
   drag.frame=0
   if(interrupted()||atlas.layout().protected){cancel();return}
   if(drag.next===drag.last)return
   width(drag.next,drag);drag.last=drag.next
   redraw()
  }
  function endDrag(commit){
   const d=drag
   if(!d)return
   drag=null;cancelAnimationFrame(d.frame);bar.removeAttribute('data-zx-dragging')
   if(bar.hasPointerCapture(d.id))bar.releasePointerCapture(d.id)
   if(d.moved){
    if(commit){ratio=d.next/W;session.set(d.page,ratio)}
    width(commit?d.next:d.w,d)
    root.removeAttribute('data-zx-live-resize')
    redraw()
    for(const [el,x,y] of d.scroll){el.scrollLeft=x;el.scrollTop=y}
    if(!commit)lastTap=0
   }
   queue();dock.settle()
  }
  function cancel(){endDrag(false)}
  function identity(){
   const a=atlas.describe()
   return JSON.stringify([atlas.layout().base,a?.page,a?.mode,a?.branch,a?.legacy,arrangement(),main.clientWidth,main.clientHeight])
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
   if(main.hasAttribute('data-geo')||e.target.closest?.('.zgSplit'))return
   if(e.type==='pointerdown'&&drag&&e.pointerId!==drag.id){cancel();e.stopImmediatePropagation();e.preventDefault();return}
   if(drag&&e.pointerId===drag.id&&e.target!==bar&&e.type!=='pointermove'){cancel();return}
   if(e.target!==bar)return
   e.stopImmediatePropagation();e.preventDefault()
   if(e.type==='pointerdown'){
    if(!cols||!e.isPrimary||e.button!==0||main.hasAttribute('data-writing'))return
    bar.focus({preventScroll:true});bar.setPointerCapture(e.pointerId);bar.setAttribute('data-zx-dragging','')
    const css=getComputedStyle(main),pad=parseFloat(css.paddingLeft),gap=solid?6:parseFloat(css.columnGap)||6
    const scroll=Array.from(main.querySelectorAll('#content,#sheet,#board,#triQuestion,.sollist,.q-card,section'),n=>[n,n.scrollLeft,n.scrollTop])
    drag={id:e.pointerId,start:e.clientX,w:clamp(W*ratio),page,origin:identity(),scroll,pad,gap}
   }else if(drag&&drag.id===e.pointerId){
    if(e.type!=='pointermove'&&e.type!=='pointerup'||interrupted()){cancel();return}
    const dx=e.clientX-drag.start
    if(!drag.moved&&Math.abs(dx)>4){
     atlas.finish()
     if(atlas.layout().protected){cancel();lastTap=0;change(()=>{});return}
     drag.moved=true;root.setAttribute('data-zx-live-resize','')
    }
    if(drag.moved){
     drag.next=clamp(drag.w+dx)
     if(e.type==='pointermove'){
      if(!drag.frame)drag.frame=requestAnimationFrame(paintDrag)
     }else{lastTap=0;endDrag(!atlas.layout().protected)}
     return
    }
    if(e.type==='pointerup'){
     endDrag(false)
     if(Date.now()-lastTap<350){lastTap=0;reset()}else lastTap=Date.now()
    }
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
  new ResizeObserver(queue).observe($('#overlay'))
  addEventListener('resize',()=>{cancel();queue()})
  addEventListener('keydown',e=>{if(drag&&e.key==='Escape')cancel()})
  document.fonts.ready.then(queue)
  zxTheme.listen(queue)
  const dock=zxDock({course,main,right,change,queue,menu,atlas})
  // Geometry is relative to the actual ink surface, including dock and padding.
  function bounds(){
   const r=$('#overlay').getBoundingClientRect(),g=right.getBoundingClientRect()
   const notes=$('.steps-card,#board')?.getBoundingClientRect()
   const x=(g.left-r.left)/r.width,split=x>.08&&x<.99?x:.5
   // The triangle board has a short entrance translation. Use its final position.
   const shift=tri&&notes&&getComputedStyle($('#board')).transform
   const top=notes?.top-(shift&&shift!=='none'?new DOMMatrixReadOnly(shift).m42:0)
   const cut=notes?.height&&notes.left<r.left+r.width*split?Math.max(0,Math.min(1,Math.round((top-r.top)*64)/64/r.height)):1
   return {split,cut,origin:[r.x,r.y],rightOrigin:[g.x-r.x,g.y-r.y]}
  }
  // A lesson step can change the explanation's top without resizing either
  // column. Keep that cut in each frame and stroke, separate from dock geometry.
  function signature(includeCut=true){
   const {split,cut,origin,rightOrigin}=bounds()
   const parts=[dock.signature(),kind,shown,...origin,...rightOrigin,split]
   if(includeCut)parts.push(cut)
   return parts.join('/')
  }
  // Always measure against the first frame. Never accumulate small resizes.
  function record(){
   const actual={w:main.clientWidth,h:main.clientHeight,vw:innerWidth,vh:innerHeight}
   const l=atlas.layout(),v=l.protected&&l.saved,geometry=signature(false)
   // A standalone safe-area shift translates both the dock and ink origins.
   // All other fields, including the column boundary, must match exactly.
   const parts=geometry.split('/'),prior=v?.geometry?.split('/')
   if(prior?.length===13&&parts.length===13){
    const dy=Number(parts[4])-Number(prior[4])
    if(Math.abs(dy)<=1&&Number(parts[9])-Number(prior[9])===dy){
     parts[4]=prior[4];parts[9]=prior[9]
    }
   }
   const stable=v&&v.geometry===parts.join('/')&&v.w===actual.w&&v.vw===actual.vw&&
    Math.abs(v.h-actual.h)<=1&&Math.abs(v.vh-actual.vh)<=1
   const box=(main.closest('.shell')||main).getBoundingClientRect()
   return {...bounds(),geometry,signature:signature(),level:shown,ratio,...actual,
    ...(stable?{h:v.h,vh:v.vh,origin:v.origin,geometry:v.geometry,signature:v.geometry+'/'+bounds().cut}:{}),kind,
    insets:stable?v.insets:[box.left,box.top,innerWidth-box.right,innerHeight-box.bottom],
    scroll:['#content','#sheet','#board','#triQuestion','.q-card','.sollist'].map(s=>$(s)?.scrollTop||0)}
  }
  function surface(){
   const r=$('#overlay').getBoundingClientRect()
   return r.width>0&&r.height>0&&Math.abs(r.width-main.clientWidth)<=.5&&Math.abs(r.height-main.clientHeight)<=.5
  }
  window.zxAudit=()=>({服务:window.frameElement?.dataset.shell,目录:window.frameElement?.dataset.catalog,课包:location.pathname.match(/lesson\/[^/]+\/([^/]+)/)?.[1]||$('meta[name=source-build]')?.content||'独立版',引擎:zxDraft.engine.slice(0,16),...atlas.audit(),原图:token?.status||'无需重建'})
  window.zxProjection={surface,restore:dock.restore,cancel,signature,bounds,queue,refresh(){token=null;update()},record}
  update()
 }
})("rev",function zxDock({course,main,right,change,queue,menu,atlas}){
 const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
 const solid=course==='poly'||course==='rev',key=window.zxPrefix+'ui/layout/v2'
 const root=document.documentElement
 const viewer=window.frameElement?.closest('#viewer')
 root.toggleAttribute('data-hosted',!!viewer)
 let pref={},mode,drag,pending=0
 try{pref=JSON.parse(localStorage.getItem(key))||{}}catch{}
 if(typeof pref!=='object'||Array.isArray(pref))pref={}
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(pref))}catch{}}
 function node(tag,parent,cls){
  const n=document.createElement(tag);n.className=cls;parent.append(n);return n
 }
 function box(cls){return node('div',document.body,'zxDock '+cls)}
 function button(host,text,action,id=''){
  const b=node('button',host,'')
  if(id)b.id='zxD'+id
  b.textContent=text;b.type='button';b.onclick=action
  return b
 }
 const click=s=>$(s)?.click()
 const top=box('zxFloat'),bottom=box('zxFloat'),rail=box('zxRail'),other=box('zxRail'),tab=box('zxTab'),corner=box('zxCorner')
 const graph=box('zxGraph'),values=box('zxValues'),extra=box('zxExtra'),nav=box('zxNav')
 window.zxDraft.mount(corner)
 const floats=[top,bottom],bindings=[]
 const bind=(host,label,selector,id)=>{const b=button(host,label,()=>click(selector),id);bindings.push([b,selector]);return b}
 // A release retargeted after a drag must never activate either clear action.
 // Keyboard and assistive activation have no pointer click count.
 let clearStart=null
 window.addEventListener('pointerdown',e=>{
  clearStart=e.isPrimary&&!e.button?e.target.closest?.('#zxClearQuestion,#wipe'):null
 },true)
 window.addEventListener('pointercancel',()=>{clearStart=null},true)
 window.addEventListener('blur',()=>{clearStart=null})
 window.addEventListener('click',e=>{
  const target=e.target.closest?.('#zxClearQuestion,#wipe'),start=clearStart
  clearStart=null
  if(target&&e.detail&&target!==start){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 // Both floating strips can move or be relocated by the collision solver.
 // Fit the open menu in the nearest free vertical interval, scrolling if needed.
 function fitMenu(panel){
  if(panel.hidden)return
  const r=main.getBoundingClientRect(),box=panel.getBoundingClientRect()
  const blocks=[...floats,corner,$('#zxDGraph'),$('#zxDSpin')].filter(Boolean)
   .map(n=>n.getBoundingClientRect()).filter(a=>a.width&&a.right>box.left&&a.left<box.right)
   .sort((a,b)=>a.top-b.top)
  let start=r.top+4,best=0,y=start
  const up=panel===extra
  for(const a of [...blocks,{top:r.bottom,bottom:r.bottom}]){
   const room=Math.floor(a.top-start-5)
   if(room>best||up&&room>=box.height){
    best=room;y=up?a.top-5-Math.min(room,box.height):start
    if(!up&&room>=box.height)break
   }
   start=Math.max(start,a.bottom+5)
  }
  if(best>=64){
   panel.style.top=y+'px';panel.style.bottom='auto'
   panel.style.maxHeight='min(60dvh,'+best+'px)'
  }
 }
 function showMenu(panel){
  if(!panel.hidden)return dismiss()
  dismiss();panel.removeAttribute('style');panel.hidden=false;panel.scrollTop=0;fitMenu(panel)
 }
 function dismiss(){
  picker.hidden=extra.hidden=nav.hidden=true;root.removeAttribute('data-graph');$('#zxDGraph')?.setAttribute('aria-expanded','false')
  if(mode==='C'){rail.hidden=true;tab.hidden=false}
 }
 function reset(){
  atlas.exitGeometry()
  if($('#sidebar.on'))click('#btn-dir-close')
  dismiss();pref.positions={};save()
  for(const f of floats){f.classList.remove('open');place(f)}
 }
 button(corner,'↺',()=>{if(document.fullscreenElement)document.exitFullscreen();else if(viewer?.ownerDocument?.fullscreenElement)viewer.ownerDocument.exitFullscreen();reset()},'Rescue').title='退出全屏 · 恢复工具栏'
 const width=()=>Math.min(innerWidth,visualViewport?.width||innerWidth)-parseFloat(getComputedStyle(corner).left)-parseFloat(getComputedStyle(corner).right)
 const left=()=>pref.hand==='left'
 const choose=fn=>{dismiss();change(()=>{fn();save();layout()})}
 button(tab,'工具',()=>{dismiss();rail.hidden=false;tab.hidden=true},'Tab')
 const close=button(rail,'关闭',dismiss,'Close')
 const tri=course==='tri',questions=all('header nav button'),picker=box('zxNav')
 picker.hidden=true
 if(tri)questions.forEach(q=>button(picker,q.textContent,()=>{picker.hidden=true;q.click()}))
 const directory=()=>{dismiss();if(tri){picker.hidden=false}else click(solid?'#btn-dir':'header button[onclick*="menu.showModal"]')}
 const first=()=>solid?window.__course.go(window.__course.ui.firstVisible()):tri?questions[0].click():window.go(0)
 const pages=solid?['#btn-prev','#btn-next']:['#back','#forward']
 const catalog=button(other,'目录',directory,'Catalog')
 for(const [id,name] of [['pencil','画笔'],['marker','荧光'],['rub','橡皮'],['undoInk','撤销']]){
  const b=bind(rail,name,'#'+id,id)
  b.dataset.icon={pencil:'✎',marker:'▰',rub:'◇',undoInk:'↶'}[id]
  if(id!=='undoInk')b.addEventListener('click',dismiss)
 }
 const geometry=button(rail,'几何',()=>{dismiss();atlas.toggleGeometry()},'Geometry')
 geometry.dataset.icon='△';geometry.hidden=true
 rail.insertBefore(geometry,$('#zxDundoInk'))
 const why=button(rail,'原因',()=>alert('几何不可用 · '+atlas.geometryReason()+'\n字号 → 本机诊断 可核对当前课包和版式。'),'GeoWhy')
 why.hidden=true;geometry.after(why)
 const redo=button(extra,'重做',()=>{atlas.redo();dismiss()},'Redo')
 redo.hidden=true
 const attr=(el,k,v)=>{if(el.getAttribute(k)!==String(v))el.setAttribute(k,v)}
 const names={pencil:'画笔',marker:'荧光',rub:'橡皮'}
 const erasers=box('zxErasers')
 erasers.setAttribute('role','group');erasers.setAttribute('aria-label','橡皮直径')
 const sizes=[...$('#sizes').querySelectorAll('[data-size]')]
 const radiusButtons=sizes.map((source,i)=>{
  const size=source.dataset.size
  const b=button(erasers,['小','中','大'][i],()=>{source.click();syncSizes()})
  b.dataset.size=size;b.setAttribute('aria-label','橡皮'+b.textContent+' '+size+' 像素')
  return b
 })
 function syncSizes(){
  radiusButtons.forEach((b,i)=>{
   const value=sizes[i].getAttribute('aria-pressed')
   if(b.getAttribute('aria-pressed')!==value)b.setAttribute('aria-pressed',value)
   if(value==='true'&&!erasers.hidden&&erasers.scrollHeight>erasers.clientHeight)b.scrollIntoView({block:'nearest'})
  })
 }
 new MutationObserver(syncSizes).observe($('#sizes'),{attributes:true,subtree:true,attributeFilter:['aria-pressed']})
 const end=button(tab,'结束',()=>click('#'+main.dataset.zxTool),'End')
 const notice=box('zxNotice');notice.setAttribute('role','status');notice.hidden=true
 let previous='',hideNotice
 function toolsState(){
  const id=main.dataset.zxTool||'',black=atlas.describe()?.mode==='black'
  geometry.hidden=redo.hidden=!atlas.describe()
  const reason=atlas.geometryReason()
  geometry.disabled=!!reason
  geometry.title=reason||'几何'
  why.hidden=geometry.hidden||!reason
  attr(geometry,'aria-label',reason?'几何不可用 · '+reason:'几何')
  if(geometry.disabled&&notice.dataset.reason!==geometry.title){
   notice.dataset.reason=geometry.title
   notice.textContent='几何不可用 · '+geometry.title+'（字号 → 本机诊断）'
   notice.hidden=false;clearTimeout(hideNotice);hideNotice=setTimeout(()=>notice.hidden=true,4200)
  }else if(!geometry.disabled&&notice.dataset.reason){delete notice.dataset.reason;notice.hidden=true}
  redo.disabled=!atlas.canRedo()
  $('#zxDundoInk').toggleAttribute('disabled',!atlas.canUndo())
  for(const [key,label] of Object.entries(names)){
   const b=$('#zxD'+key),on=id===key
   attr(b,'data-zx-exit',key)
   attr(b,'aria-pressed',on)
   attr(b,'aria-label',on?label+' · 再点'+(black?'结束跨栏':'退出'):label)
  }
  end.toggleAttribute('hidden',!id);attr(end,'data-zx-exit',id)
  erasers.toggleAttribute('hidden',id!=='rub')
  syncSizes()
  const title=id?(black?'结束跨栏':names[id]+' · 结束'):'结束'
  if(end.textContent!==title){
   const caption=document.createElement('span')
   caption.textContent=title;end.replaceChildren(caption)
  }
  attr(end,'aria-label',(names[id]||'')+' · '+(black?'结束跨栏':'退出'))
  if(!geometry.disabled&&previous&&!id&&!main.hasAttribute("data-geo")){
   notice.textContent=black?'已结束跨栏 · 黑板仍可书写':$('#viewLock')?.getAttribute('aria-pressed')==='true'?'视角已锁定 · 请在图控解锁':'已退出书写 · 可操作图形'
   notice.hidden=false;clearTimeout(hideNotice);hideNotice=setTimeout(()=>notice.hidden=true,1900)
  }else if(!geometry.disabled&&(id||main.hasAttribute("data-geo")))notice.hidden=true
  previous=id
 }
 main.addEventListener('zxtool',toolsState)
 new MutationObserver(toolsState).observe(root,{attributes:true,attributeFilter:['data-zx-live-resize']})
 new MutationObserver(toolsState).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
 document.addEventListener('close',()=>requestAnimationFrame(toolsState),true)
 const steps=[-1,1].map((d,i)=>button(rail,'',()=>{sync();if(!steps[i].disabled)click(steps[i].dataset.target)},i?'Next':'Prev'))
 const quick=button(rail,'导出',()=>{atlas.exitGeometry();atlas.lessonMenu(true)},'Quick');quick.title='一键导出当堂';quick.setAttribute('aria-label',quick.title);quick.dataset.icon='⇩'
 const notes=bind(rail,'笔记','#zxNotes','Notes');notes.dataset.icon='▤';notes.addEventListener('click',dismiss)
 for(const [i,f] of floats.entries()){
  const grip=button(f,'⠿',()=>{if(!f.suppress){dismiss();f.classList.toggle('open');place(f)}},i?'Bottom':'Top')
  grip.title='展开或收起 · 拖动调整 · 双击归位'
  let tap
  f.addEventListener('click',e=>{
   if(tap&&e.timeStamp-tap.timeStamp<380&&Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<8){
    tap=null;e.stopImmediatePropagation();reset();return
   }
   tap=e.target===grip&&!f.suppress&&e.detail?e:null
  },true)
  grip.ondblclick=reset
  grip.onpointerdown=e=>{
   if(e.button||!e.isPrimary||drag)return
   f.suppress=false
   const r=f.getBoundingClientRect()
   drag={f,id:e.pointerId,x:e.clientX,y:e.clientY,r}
  }
  grip.onkeydown=e=>{
   const d={ArrowUp:[0,-20],ArrowDown:[0,20],ArrowLeft:[-20,0],ArrowRight:[20,0]}[e.key]
   if(e.key==='Home')reset()
   if(!d)return
   e.preventDefault();e.stopPropagation()
   const r=f.getBoundingClientRect();drop(f,r.x+d[0],r.y+d[1])
  }
  const short=button(f,i?'板式 · 五色笔 · PDF':'导航 · 字号 · 布局',grip.onclick)
  short.className='zxShort'
  f.row=node('div',f,'zxRow')
  f.more=button(f,'›',()=>{
   const r=f.row,end=r.scrollWidth-r.clientWidth
   r.scrollTo({left:r.scrollLeft>=end-1?0:Math.min(end,r.scrollLeft+Math.max(44,r.clientWidth-48)),behavior:'instant'})
  })
  f.more.hidden=true;f.more.className='zxScroll'
 }
 button(top.row,'目录',directory,'Dir')
 button(top.row,tri?'首题':'回课首',first,'First').title='首个可见页'
 const pageKeys=pages.map((s,i)=>tri?button(top.row,i?'下题':'上题',()=>questions[window.zxStepInfo().q+(i?1:-1)]?.click(),i?'PageNext':'PagePrev'):bind(top.row,i?'下页':'上页',s,i?'PageNext':'PagePrev'))
 if(!solid)bind(top.row,'重置',tri?'#reset':'footer button[onclick*="resetPage"]','Restart')
 button(top.row,'字号',menu,'Font').title='字号与分栏'
 zxTheme.menu(top.row)
 if(viewer)button(top.row,'全屏',()=>viewer.ownerDocument.fullscreenElement?viewer.ownerDocument.exitFullscreen():viewer.requestFullscreen?.(),'Full')
 else bind(top.row,'全屏','#btn-full,#screen,header button[onclick*="full("]','Full')
 button(top.row,'布局',()=>showMenu(nav),'Layout')
 button(top.row,'归位',reset,'Reset')
 const choices=['A','B','C'].map(id=>button(nav,id,()=>choose(()=>pref.layout=id),'Mode'+id))
 button(nav,'换手',()=>choose(()=>pref.hand=left()?'right':'left'),'Hand')
 for(const [i,m] of ['guide','black','note'].entries()){
  const label=['板书','黑板','批注'][i]
  if(tri)button(bottom.row,label,()=>{const n=$('#triModes');n.value=m;n.dispatchEvent(new Event('change'))},m)
  else bind(bottom.row,label,solid?'#modes [data-mode="'+m+'"]':['#guide','#freeBtn','#annotate'][i],m)
 }
 const colors=$('#colors')
 bottom.row.append(colors)
 button(bottom.row,'更多',()=>showMenu(extra),'More')
 bind(bottom.row,'PDF','#exportBtn','PDF')
 for(const s of ['#sizes','#penOnly','#btn-hl','#visibilityInk','#wipe','#zxOld','#oldInk']){
  const n=$(s);if(n)extra.append(n)
 }
 for(const n of all('#zxTray > button,#zxTray > label:has(#zxLineToggle)'))extra.append(n)
 button(graph,'图控',()=>{const open=!root.hasAttribute('data-graph');dismiss();root.toggleAttribute('data-graph',open);$('#zxDGraph').setAttribute('aria-expanded',open);settle()},'Graph')
 const spin=solid?button(graph,'',()=>click('#rot-toggle'),'Spin'):null
 const tools=node('div',graph,'zxGeo')
 if(tri){
  tools.append($('#viewLock'))
  for(const d of [-1,0,1])button(tools,d===0?'复位':d>0?'＋':'−',()=>{if(!atlas.layout().protected)window.zxZoom(d?atlas.readView().zoom+d*.1:1)})
 }
 for(const s of ['#btn-labels','#btn-reset','#btn-spin'])if($(s))tools.append($(s))
 function layout(){
  cancel();if(!mode)root.dataset.dock='A';const w=width()
  mode=w<900||pref.layout==='C'?'C':pref.layout==='B'&&w>=1080?'B':'A'
  root.dataset.dock=mode;root.dataset.hand=left()?'left':'right'
  choices.forEach((b,i)=>{b.disabled=i===0&&w<900||i===1&&w<1080;b.setAttribute('aria-pressed',mode===b.textContent)})
  other.hidden=mode!=='B';close.hidden=mode!=='C';rail.hidden=mode==='C'
  if(mode==='B')other.append(...steps)
  else notes.before(...steps)
  tab.hidden=mode!=='C';dismiss()
  floats.forEach(f=>place(f));queue();sync()
 }
 const question=main.querySelector('section')
 const rect=n=>n.getBoundingClientRect()
 const bounds=f=>{
  const r=rect(main)
  return {l:r.left,t:r.top,x:r.right-f.offsetWidth,y:r.bottom-f.offsetHeight}
 }
 const at=(f,x,y)=>f.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
 const slot=f=>(innerWidth>innerHeight?'land':'portrait')+floats.indexOf(f)+(f.classList.contains('open')?'open':'')
 // Clip scrolled-out fragments before testing the actual drop rectangle.
 function obstacles(f){
  const blocks=[],clips=new Map(),screen=rect(main)
  const clip=n=>{
   if(!n||n===main||!main.contains(n))return screen
   if(clips.has(n))return clips.get(n)
   let c=clip(n.parentElement)
   if(getComputedStyle(n).overflow!=='visible'){
    const r=rect(n)
    c={left:Math.max(c.left,r.left),right:Math.min(c.right,r.right),top:Math.max(c.top,r.top),bottom:Math.min(c.bottom,r.bottom)}
   }
   clips.set(n,c);return c
  }
  function add(r,c=screen,pad=2){
   const x=Math.max(r.left,c.left),y=Math.max(r.top,c.top),u=Math.min(r.right,c.right),v=Math.min(r.bottom,c.bottom)
   if(u>x&&v>y)blocks.push([x-pad,y-pad,u+pad,v+pad])
  }
  add(rect(corner.firstChild));if(corner.lastChild.offsetWidth)add(rect(corner.lastChild))
  if(viewer)add({left:0,top:0,right:46,bottom:47})
  for(const n of floats)if(n!==f)add(rect(n))
  for(const n of all('.zxValues,.zxGraph,.zxGeo,#zxDSpin,#main :is(#panelhead,.q-card,.steps-head,.solstepbar,.solstep,#splitter,.vlabel,.solidname,#labels>*,#hud-telemetry,#stagekind,#lens,#rot-ctrl,#anim-bar,#live,#value,#read,#cue,#rulers,#tools,#presets,#control,#top,.bar,#opts,#stem,.opts,.prop,.q-stem,.step,.line,.sliders,.zxDemo,button,input,select,img,#fig text)')){
   const r=rect(n)
   if(!r.width||!r.height||getComputedStyle(n).visibility==='hidden')continue
   add(r,clip(n.parentElement),n.id==='splitter'?15:2)
  }
  // Remaining question text can wrap around formulae or an illustration.
  const range=document.createRange()
  for(const el of all('#sheet,#triQuestion,#board,#content')){
   if(!el.clientHeight)continue
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
   for(let n;n=walker.nextNode();){
    const p=n.parentElement
    if(!n.data.trim()||p.closest('.q-card,.steps-card,.katex-mathml,script,style,[hidden],.opts,.line,#stem,#opts'))continue
    range.selectNodeContents(n)
    for(const r of range.getClientRects())add(r,clip(p))
   }
  }
  // Leave the peripheral grid available around a model, including stacked layouts.
  const surface=$('#gl,#plot,#fig')
  if(surface&&!graph.hidden){
   const r=rect(surface)
   add({left:r.left+r.width*.17,right:r.right-r.width*.17,top:r.top+r.height*.22,bottom:r.bottom-r.height*.22})
  }
  return blocks
 }
 function collides(blocks,f,x,y){
  const w=f.offsetWidth,h=f.offsetHeight
  return blocks.some(([l,t,r,b])=>x<r&&x+w>l&&y<b&&y+h>t)
 }
 function place(f,blocks=obstacles(f)){
  if(drag?.f===f)return
  const topBar=f===top,r=rect(main),q=rect(question),g=rect(right)
  const start=topBar?r.left+(viewer?96:48):solid&&g.width?g.left+18:r.left+8
  const limit=topBar?q.right-start-18:solid&&g.width?g.right-start-(spin?.hidden?8:92):(main.hasAttribute('data-stack')?g.right:q.right)-start-18
  f.firstChild.setAttribute('aria-expanded',f.classList.contains('open'))
  f.style.maxWidth=Math.min(main.clientWidth,Math.max(146,limit))+'px'
  f.more.hidden=!f.classList.contains('open')||f.row.scrollWidth<=f.offsetWidth-48
  const {l,t,x,y}=bounds(f),p=pref.positions?.[slot(f)]
  const fit=(u,v)=>{
   u=Math.round(Math.min(x,Math.max(l,u)));v=Math.round(Math.min(y,Math.max(t,v)))
   if(collides(blocks,f,u,v))return false
   at(f,u,v);return true
  }
  if(Array.isArray(p)&&p.length===2&&p.every(a=>Number.isFinite(a)&&a>=0&&a<=1)&&fit(l+(x-l)*p[0],t+(y-t)*p[1]))return
  if(fit(start,topBar?t:y))return
  // Try the nearest free interval along the upper or lower edge.
  for(let d=0;d<=y-t;d+=12){
   const v=topBar?t+d:y-d
   if(fit(start,v)||fit(l,v)||fit(x,v))return
   for(const [,a,b,c] of blocks)if(a<v+48&&c>v&&b<x&&fit(Math.ceil(b),v))return
  }
  // If both bars compete for the only free slot, compact this one into a scrollable strip.
  f.style.maxWidth='188px';f.more.hidden=!f.classList.contains('open')
  for(const v of [topBar?t:y,topBar?y:t])for(let u=l;u<r.right-f.offsetWidth;u+=6)if(fit(u,v))return
  at(f,l+(viewer?96:48),topBar?t:y)
 }
 function drop(f,a,b){
  const {l,t,x,y}=bounds(f)
  const snap=(v,min,max)=>v<=min+16?min:v>=max-16?max:v
  a=Math.round(snap(a,l,x));b=Math.round(snap(b,t,y))
  // At the upper left the permanent rescue controls form the legal edge.
  const edge=l+(viewer?96:48)
  if(b<t+48&&Math.abs(a-edge)<=16)a=edge
  if(collides(obstacles(f),f,a,b))return place(f)
  if(!pref.positions||typeof pref.positions!=='object')pref.positions={}
  pref.positions[slot(f)]=[(a-l)/(x-l||1),(b-t)/(y-t||1)]
  at(f,a,b);save()
 }
 let settling
 function settle(){
  if(settling||root.hasAttribute('data-zx-live-resize'))return
  settling=setTimeout(()=>{
   settling=0
   if(!drag&&!root.hasAttribute('data-zx-live-resize')){
    for(const f of floats)place(f)
    fitMenu(extra);fitMenu(nav)
   }
  },85)
 }
 new ResizeObserver(settle).observe(corner.lastChild)
 main.addEventListener('scroll',settle,true)
 new ResizeObserver(settle).observe(question)
 for(const f of floats){
  const row=f.row
  const hint=()=>{
   const more=row.scrollLeft+row.clientWidth<row.scrollWidth-1
   row.toggleAttribute('data-overflow',more)
   f.more.textContent=more?'›':'‹'
   f.more.title=more?'显示后面的工具':'返回第一组工具'
  }
  new ResizeObserver(hint).observe(row)
  row.addEventListener('scroll',hint)
  row.addEventListener('wheel',e=>{if(e.deltaY&&row.scrollWidth>row.clientWidth){e.preventDefault();row.scrollLeft+=e.deltaY}},{passive:false})
 }
 function cancel(){
  cancelAnimationFrame(pending)
  if(drag){place(drag.f);drag=null}
 }
 addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const {f,r,x,y}=drag
  if(!f.suppress&&Math.hypot(e.clientX-x,e.clientY-y)<8)return
  if(!f.suppress){f.firstChild.setPointerCapture(e.pointerId);f.suppress=true}
  cancelAnimationFrame(pending)
  pending=requestAnimationFrame(()=>at(f,r.x+e.clientX-x,r.y+e.clientY-y))
 },true)
 addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const {f,r,x,y}=drag;drag=null;cancelAnimationFrame(pending)
  if(f.suppress){drop(f,r.x+e.clientX-x,r.y+e.clientY-y);setTimeout(()=>f.suppress=false,0)}
 },true)
 addEventListener('blur',cancel)
 for(const event of ['pointercancel','lostpointercapture'])addEventListener(event,e=>{if(e.pointerId===drag?.id)cancel()},true)
 addEventListener('pointerdown',e=>{if(drag&&e.pointerId!==drag.id)cancel()},true)
 addEventListener('keydown',e=>{
  if(e.key!=='Escape')return
  cancel();dismiss()
  if(main.hasAttribute('data-geo')&&!window.zxBook?.open&&!document.querySelector('dialog[open]')&&!e.isComposing){
   e.preventDefault();e.stopImmediatePropagation();atlas.exitGeometry()
  }
 },true)
 addEventListener('pointerdown',e=>{
  if(!e.target.closest?.('dialog,.zxDock,#hud-topright,#rot-ctrl,#lens')){
   const modal=!extra.hidden||!nav.hidden||!picker.hidden
   dismiss()
   if(modal){
    e.preventDefault();e.stopImmediatePropagation()
    const stop=ev=>{ev.preventDefault();ev.stopImmediatePropagation()}
    window.addEventListener('click',stop,{capture:true,once:true})
    window.addEventListener('pointerdown',()=>window.removeEventListener('click',stop,true),{capture:true,once:true})
   }
  }
 },true)
 function sync(){
  if(root.hasAttribute('data-zx-live-resize'))return
  $('#zxDGraph').setAttribute('aria-expanded',root.hasAttribute('data-graph'))
  settle()
  const list=all('#content .solstep'),idx=list.findIndex(n=>n.classList.contains('on')||n.classList.contains('active'))
  const numbered=list.length>0&&!!list[0].offsetWidth
  steps.forEach((b,i)=>{
   if(!b.textContent)b.textContent=(i?'下':'上')+'步'
   b.dataset.icon=i?'›':'‹'
   b.dataset.target=numbered?'.sbtn[data-a="'+(i?1:-1)+'"]':''
   b.disabled=numbered?(i?idx>=list.length-1:idx<=0):true
  })
  if(!solid){
   const {idx,end,flat,q}=window.zxStepInfo()
   if(tri){
    pageKeys[0].disabled=q===0;pageKeys[1].disabled=q===2
    for(const m of ['guide','black','note'])$('#zxD'+m).setAttribute('aria-pressed',$('#triModes').value===m)
   }
   if(!flat&&(end||tri))steps.forEach((b,i)=>{
    b.textContent=i?'下步':'上步';b.disabled=i?idx>=end:idx<=0;b.dataset.target=i?'#next':'#prev'
   })
  }
  for(const [b,s] of bindings){
   const n=$(s);b.toggleAttribute('disabled',!n||!!n.disabled)
   if(b.hasAttribute('data-zx-exit'))continue
   attr(b,'aria-pressed',!!n&&(n.getAttribute('aria-pressed')==='true'||n.classList.contains('on')))
  }
  toolsState()
  const r=(solid||tri?right:$('#lab')).getBoundingClientRect()
  if(solid)right.toggleAttribute('data-tight',r.width<428)
  graph.hidden=!r.width||!solid&&!tri&&!$('#lab')?.offsetWidth||main.dataset.mode==='black'||!$('#zxOriginal').hidden
  graph.style.left=r.right-54+'px';graph.style.top=r.top+4+'px'
  if(spin){
   const rot=$('#rot-ctrl'),native=$('#rot-toggle')
   spin.hidden=!native||!rot||rot.hidden||!!$('#content .solstep')||rot.classList.contains('above-anim')||rot.classList.contains('quiz-mode')
   spin.disabled=!!native?.disabled
   const label=native?.getAttribute('aria-pressed')==='true'?'Ⅱ 停转':'▶ 旋转'
   if(spin.textContent!==label)spin.textContent=label
   spin.title='自动旋转 · 速度在图控内调整'
   spin.style.top=Math.max(0,r.height-60)+'px'
   if($('#btn-spin'))$('#btn-spin').hidden=!rot||rot.hidden||!!$('#content .solstep')
  }
  values.hidden=graph.hidden||course!=='poly'||atlas.describe()?.page!=='prism-q5'||list.length!==5
  if(!values.hidden){
   const k=list[idx]?.classList.contains('revealed')?idx:0
   values.style.left=r.left+8+'px';values.style.top=r.top+5+'px';values.style.maxWidth=r.width-70+'px'
   values.textContent='BD = 4√2 · DB₁ = 9'+(k>=1?' · S底 = 16':'')+(k>=2?' · h = 7':'')+(k>=3?' · V = 112':'')
  }
 }
 let tick
 const refresh=()=>{if(!tick&&!root.hasAttribute('data-zx-live-resize'))tick=requestAnimationFrame(()=>{tick=0;sync()})}
 // Animated 3D labels and SVG drawing primitives do not drive toolbar state.
 let checkAt=0
 const observer=new MutationObserver(records=>{
  if(root.hasAttribute('data-zx-live-resize'))return
  if(records.some(({target,attributeName,oldValue})=>!target.closest?.('#labels,#fig,#hud-telemetry,#plot')&&(!attributeName||target.getAttribute(attributeName)!==oldValue)))refresh()
  else if(!drag&&performance.now()>checkAt&&floats.some(f=>pref.positions?.[slot(f)])){
   checkAt=performance.now()+300
   settle()
  }
 })
 for(const n of [main,$('body>header'),$('body>footer')])if(n)observer.observe(n,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['class','disabled','aria-pressed','hidden','data-mode']})
 new ResizeObserver(refresh).observe(right)
 new ResizeObserver(refresh).observe($('#overlay'))
 addEventListener('resize',layout);visualViewport?.addEventListener('resize',layout)
 layout()
 return {settle,restore(signature){
  if(!window.zxDraft.renderOnly)return
  const [,layoutId,hand]=signature.split('/')
  pref={...pref,layout:layoutId,hand}
  layout()
 },signature:()=>[3,mode,root.dataset.hand,main.getBoundingClientRect().x,main.getBoundingClientRect().y,main.hasAttribute('data-stack')].join('/')}
})
;(function installBook(course){if(!window.zxGeometry){addEventListener("DOMContentLoaded",()=>installBook(course),{once:true});return}
const $=s=>document.querySelector(s),W=1024,block=512,uid=()=>crypto.randomUUID?.()||Date.now()+'-'+Math.random()
const S=zxGeoStore,G=zxGeometry
 const context=()=>({scope:'notebook',course,lesson:zxDraft.lesson})
 let queued,confirmed,layer=G.layer('notebook',null)
 let geoUI,previewLine,rawPoints,hideRestore
function docLine(points){
 const T=G.notebook(book,scale,board.getBoundingClientRect())
 return points.map((p,i)=>[...T.toDoc(p),...active.points.at(i?-1:0).slice(2)])
}
const straight=zxGeoUI.straight({tool:()=>tool,enabled:()=>window.zxLineEnabled!==false,
 onHold:(p,ms)=>{if(!hold)hold=zxGeoUI.holdRing(get('#sheet'));hold(p,ms)},
 onPreview:p=>{
  if(p&&active){rawPoints??=active.points.slice();previewLine=docLine(p)}
  else previewLine=null
  refresh()
 }})
let hold
function resizeStroke(s,points){
 const pad=s.width/2+2
 return {...s,points,lo:points.reduce((v,p)=>Math.min(v,p[1]-pad),Infinity),hi:points.reduce((v,p)=>Math.max(v,p[1]+pad),-Infinity)}
}
function up(e){
 sample(e)
 const result=straight.end([e.clientX,e.clientY])
 if(result&&rawPoints){
  const raw=rawPoints
  active=resizeStroke(active,docLine(result.line))
  const s=active
  hideRestore=zxGeoUI.offerRestore(get('#sheet'),()=>{
   if(strokes.at(-1)!==s||past.at(-1)?.stroke!==s||!zxDraft.ready)return
   const restored=resizeStroke(s,raw)
   past.at(-1).stroke=restored;strokes[strokes.length-1]=restored
   rebuild();save(restored);refresh()
  },()=>performance.now()<palm)
 }
 finish()
}
function mountGeo(){
 if(!geoUI&&open()&&scale&&loaded)geoUI=zxGeometryHost(board,'notebook',{
  tool,getLayer:()=>layer,getTransform:()=>G.notebook(book,scale,board.getBoundingClientRect()),
  canEdit:()=>!readonly&&zxDraft.ready&&!get('#actions').disabled,
  setTool(t){finish(true);tool=t;sync()},commit:commitGeometry,undo:()=>step(false),redo:()=>step(true),
  palmBlocked:()=>active?.kind==='pen'||performance.now()<palm
 })
}
for(const name of ['blur','pagehide','zxlinechange'])addEventListener(name,()=>{if(open()){finish();release()}})

 const past=[],future=[]
 function record(op){past.push(op);future.length=0;if(past.length>80)past.shift()}
 function commitGeometry(before,after){
  if(readonly||!loaded||!zxDraft.ready||zxDraft.incompatible||G.encode(before)!==G.encode(layer)||G.encode(before)===G.encode(after))return false
  const next=G.decode(after,'notebook')
  record({before:layer,after:next});layer=next;save();refresh();return true
 }
 function step(redo){if(readonly)return;
  if(!loaded||!zxDraft.ready||zxDraft.incompatible)return
  reset()
  const op=(redo?future:past).pop()||(!redo&&strokes.length?{stroke:strokes.at(-1)}:null)
  if(!op)return
  ;(redo?past:future).push(op)
  if(op.stroke){
   if(redo)strokes.push(op.stroke);else strokes.pop()
   rebuild();save(redo?op.stroke:null,redo?null:op.stroke)
  }else{
   layer=redo?op.after:op.before
   if(op.imported){
    if(redo){strokes=strokes.concat(op.imported);book.links=book.links.concat(op.links)}
    else{strokes.splice(strokes.length-op.imported.length);book.links=book.links.filter(l=>!op.links.includes(l))}
    rebuild();links()
   }
   save(null,null,!!op.imported)
  }
  refresh()
 }
 function extent(value,minimum=0){
  let end=minimum,top=0
  for(const s of value.fig){
   const [l,t,r,b]=zxGeoDraw.model(s,{zoom:1,clip:[0,0,W,Math.max(1,s.o[1]+1)],selected:false}).bounds
   if(r>=0&&l<=W){end=Math.max(end,b,s.o[1]+(s.k===9||s.k===10?256:0));top=Math.min(top,t)}
  }
  if(!Number.isFinite(end)||end>1e7)throw Error('笔记超出导出范围')
  return {end,top}
 }
 function preparePages(map,p,snap={book,layer,strokes}){
  const {book:b,layer:l,strokes:t}=snap
  const end=extent(l,t.reduce((y,s)=>Math.max(y,s.hi),1)).end
  const plan=zxGeoPDF.plan(l,{zoom:1,clip:[0,0,W,end]})
  const bands=plan.bounds.map(v=>v.bounds).filter(([l,t,r,b])=>l<W&&r>0&&b>0&&t<end).map(([,t,,b])=>[Math.max(0,t),Math.min(end,b)])
  const pages=paginate(map,p,bands)
  return {map,p,plan,links:structuredClone(b.links),grid:b.grid,pages,index:plan.pages(pages,factor),theme:zxTheme.id}
 }
const session=uid(),solid=course==='poly'||course==='rev',tri=course==='tri'
let db,loaded=false,queue=Promise.resolve(),rev=0,book={links:[],x:0,y:0,z:1,only:false,grid:true},strokes=[],index=new Map()
let panel,root,board,button,ctx,tool='pen',slot=0,source,active,scale,redraw,space=false,palm=0,saveTimer
const get=s=>root.querySelector(s),clamp=(a,b,c)=>Math.max(b,Math.min(a,c))
const sizeKey='zx:notebook:eraser:v1',sizes=[16,32,64]
let diameter=32,ring
try{const n=Number(localStorage.getItem(sizeKey));if(sizes.includes(n))diameter=n}catch{}
const open=()=>!!panel?.open
const status=s=>{get('output').textContent=zxDraft.problem?'仅本窗口暂存':zxDraft.risk?'保存中…':s}
const connect=()=>zxDraft.copy?zxDraft.openStore(zxDraft.copy,[]):zxDraft.openStore('notebooks/'+zxDraft.lesson,['meta','strokes','journal','checkpoints'])
let loading,savedRev=0,savedWriter
function load(){return loading??=loadBook()}
async function reconnect(){
 if(!loaded)return
 db?.close();db=await connect()
 const tx=db.transaction('meta'),req=tx.objectStore('meta').get(course)
 await complete(tx)
 if(req.result?.writer!==savedWriter||(req.result?.rev||0)!==savedRev||(req.result?.geometryRev??0)!==confirmed.rev||req.result&&req.result.version!==1)throw zxDraft.issue('Conflict')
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
const complete=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||zxDraft.issue('AbortError'))})
async function loadBook(){
 if(loaded)return
 status('正在读取')
 try{
  if(zxDraft.unreadable)throw zxDraft.issue('DataError')
  db=await connect()
  const tx=db.transaction(['meta','strokes','journal','checkpoints']),meta=tx.objectStore('meta').get(course),all=tx.objectStore('strokes').getAll(),logs=tx.objectStore('journal').getAll()
  const sheets=tx.objectStore('meta').getAll(IDBKeyRange.bound('a4/','a4/\uffff'))
  const checkpoints=tx.objectStore('checkpoints').getAll()
  const [state]=await Promise.all([S.load(tx.objectStore('meta'),context()),complete(tx)])
  if((meta.result?.geometryRev??0)!==state.rev)throw Error('图形修订不符')
  queued=confirmed=state;layer=state.layer
  // New books inherit the classroom's pen-only preference. Saved books own theirs.
  if(!meta.result)book.only=document.getElementById('penOnly')?.getAttribute('aria-pressed')==='true'
  if(meta.result){
   if(meta.result.version!==1||!Number.isSafeInteger(meta.result.rev)||meta.result.rev<1||!Array.isArray(meta.result.links))throw Error('笔记格式需要升级')
   book=meta.result
   const pages=new Map(sheets.result.map(q=>[q.id,q]))
   for(const f of book.folios||[])f.pages=f.pages.map(ref=>{
    if(typeof ref!=='string')return ref
    if(!pages.has(ref))throw zxDraft.issue('DataError')
    return pages.get(ref)
   })
   savedWriter=book.writer;savedRev=rev=book.rev
  }
  if(all.result.some(s=>!Number.isSafeInteger(s.seq)||!Array.isArray(s.points)||!Number.isFinite(s.lo)||!Number.isFinite(s.hi)||s.hi-s.lo>1e7))throw zxDraft.issue('DataError')
  strokes=all.result.sort((a,b)=>a.seq-b.seq);rebuild()
  loaded=true;status('已载入')
  for(const checkpoint of checkpoints.result){
   if(!checkpoint.conflict||!confirm('发现其他窗口的冲突副本，下载备份另存？'))continue
   await backup(checkpoint.book,checkpoint.strokes,checkpoint.geometry||G.layer('notebook',null))
  }
  for(const s of logs.result)if(Date.now()-s.time>60000&&!strokes.some(t=>t.id===s.id)&&confirm('检测到中断的书写，恢复这一笔？'))append(s)
 }catch(e){
  book={links:[],x:0,y:0,z:1,only:false,grid:true};layer=G.layer('notebook',null);strokes=[];rebuild()
  rev=savedRev=0;queued=confirmed=S.snapshot(context(),layer,0)
  if(!zxDraft.isolated)zxDraft.isolate(e,'noteRead')
 }
 loaded=true
}
// Stroke paths and geometry are immutable once committed. Only the stroke array changes.
let known=new Set(),inline=true
function save(add,remove,replace=false){
 if(!loaded||!zxDraft.ready||zxDraft.incompatible)return queue
 clearTimeout(saveTimer)
 if(zxDraft.isolated){stashPage();if(group)links();return queue}
 zxDraft.resume=true;zxDraft.write()
 status('保存中…')
 stashPage();if(group)links();const saved=legacy||{layer,strokes};const prior=queued,packet=prior.layer!==saved.layer?S.prepare(context(),prior,saved.layer):null
 if(packet){queued=packet.next;saved.layer=queued.layer}
 const savedLayer=saved.layer;if(page){remove=null}
 // Save only this sheet and the index in the same revision-checked transaction.
 const dirty=[],ids=new Set()
 const folios=(book.folios||[]).map(f=>({...f,pages:f.pages.map(q=>{
   ids.add(q.id)
   if(inline||replace||q===page||!known.has(q.id))dirty.push({id:q.id,layer:q.layer,strokes:q.strokes.slice()})
   return q.id
 })}))
 const deleted=[...known].filter(id=>!ids.has(id))
 known=ids;inline=false
 const next=structuredClone({...book,folios,geometryRev:queued.rev,writer:session,rev:++rev,version:1}),list=replace?saved.strokes.slice():null
 queue=zxDraft.enqueueWrite('note',async()=>{
  await zxDraft.verify()
  let conflict=false
  const tx=db.transaction(['meta','strokes','journal','checkpoints'],'readwrite'),meta=tx.objectStore('meta'),store=tx.objectStore('strokes'),check=meta.get(course)
  check.onsuccess=()=>{
   if(check.result?.writer!==savedWriter||check.result&&check.result.version!==1||(check.result?.rev||0)!==next.rev-1||(check.result?.geometryRev??0)!==prior.rev){
    conflict=true
    tx.objectStore('checkpoints').put({conflict:true,book,strokes:saved.strokes,geometry:saved.layer},'conflict:'+session)
    return
   }
   if(packet)try{S.put(meta,context(),prior,packet.event)}catch{tx.abort();return}
   if(list){store.clear();for(const s of list)store.put(s,s.id)}
   if(remove)store.delete(remove.id)
   if(add){if(!page)store.put(add,add.id);tx.objectStore('journal').delete(add.id)}
   for(const id of deleted)meta.delete('a4/'+id)
   for(const q of dirty)meta.put(q,'a4/'+q.id)
   meta.put(next,course)
   if(next.rev%32===0)tx.objectStore('checkpoints').put({...next,geometry:savedLayer},course)
  }
  await complete(tx)
  if(conflict)throw zxDraft.issue('Conflict')
  savedWriter=session;savedRev=next.rev;confirmed=packet?.next||prior
  if(rev===next.rev)status('保存中…')
 })
 return queue
}
// Each operation owns its original path. Erasing is an ordered alpha mask.
function append(s){
 s.seq=(strokes.at(-1)?.seq||0)+1
 record({stroke:s});strokes.push(s);addIndex(s);save(s)
}
function scrollSave(){}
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
 redraw=0;if(!open()||!page)return
 layout(book.x,book.y,book.z)
 const w=board.clientWidth,h=board.clientHeight,d=Math.min(3,devicePixelRatio),{x,y,z}=book
 if(!scale||!w||!h)return
 if(board.width!==Math.round(w*d)||board.height!==Math.round(h*d)){board.width=Math.round(w*d);board.height=Math.round(h*d)}
 background(d)
 ctx.resetTransform();ctx.clearRect(0,0,board.width,board.height)
 ctx.save();ctx.scale(d*scale,d*scale);ctx.translate(-x,-y)
 if(!readonly){ctx.beginPath();ctx.rect(0,0,W,AH);ctx.clip()}
 for(const s of range(index,y,y+h/scale))ink(ctx,s,zxTheme.p)
 if(active)ink(ctx,previewLine?{...active,points:previewLine}:active,zxTheme.p)
 ctx.restore()
 mountGeo();if(!active)geoUI?.refresh()
 const svg=get('.zxGeoSheet')
 if(svg)svg.style.clipPath=readonly?'none':'inset('+[-y*scale,w-(W-x)*scale,h-(AH-y)*scale,-x*scale].map(v=>Math.max(0,v)+'px').join(' ')+')'
 get('#pos').textContent=Math.round(scale*PW/(w-32)*100)+'%'
 get('#undo').disabled=readonly||!strokes.length&&!past.length;get('#redo').disabled=readonly||!future.length
}

function refresh(){if(!redraw)redraw=requestAnimationFrame(paint)}
function move(x,y,z=book.z){
 ring.hidden=true;if(z!==book.z)fit='free';layout(x,y,z);refresh();scrollSave()
}

const fingers=new Map()
function preview(e){
 if(tool!=='erase'||space||fingers.size>1||active&&active.pointer!==e.pointerId||
    !active&&(e.buttons||e.pointerType==='touch'))return
 const [x,y]=point(e),d=(active?.width??diameter)*scale
 ring.style.width=ring.style.height=d+'px'
 ring.style.transform='translate('+(x-d/2)+'px,'+(y-d/2)+'px)'
 ring.hidden=false
}
function finish(discard=false){
 straight.cancel();rawPoints=previewLine=null
 ring.hidden=true
 if(active){
  if(!discard)append(active)
  else if(db&&!zxDraft.problem)try{db.transaction('journal','readwrite').objectStore('journal').delete(active.id)}catch(e){zxDraft.fail(e,'journal')}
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
 if(!page&&s.points.length%128===0&&db&&zxDraft.ready){
  const frozen=structuredClone(s)
  if(zxDraft.problem)return
  zxDraft.resume=true;zxDraft.write()
  queue=zxDraft.enqueueWrite('journal',async()=>{
   await zxDraft.verify()
   if(active!==s)return
   const tx=db.transaction('journal','readwrite');tx.objectStore('journal').put(frozen,s.id);await complete(tx)
  })
 }
}
function gesture(){
 const [a,b=a]=fingers.values()
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]
}
function input(){
 // Reject palm taps before native button activation, including delayed touch clicks.
 const blocked=new Set(),guard=()=>active?.kind==='pen'||performance.now()<palm
 root.addEventListener('touchstart',e=>{if(guard())e.preventDefault()},{capture:true,passive:false})
 root.addEventListener('pointerdown',e=>{
  blocked.delete(e.pointerId)
  if(e.pointerType==='touch'&&guard()){
   blocked.add(e.pointerId);e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 root.addEventListener('pointercancel',e=>blocked.delete(e.pointerId),true)
 root.addEventListener('pointerup',e=>{
  const id=e.pointerId
  if(blocked.has(id))setTimeout(()=>blocked.delete(id),800)
 },true)
 root.addEventListener('click',e=>{
  if(e.detail&&(blocked.has(e.pointerId)||guard()&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents))){
   blocked.delete(e.pointerId);e.preventDefault();e.stopImmediatePropagation()
  }
 },true)
 board.onpointerleave=e=>{if(!active||active.pointer===e.pointerId)ring.hidden=true}
 board.onpointerdown=e=>{
  board.focus({preventScroll:true})
  if(!zxDraft.ready||!loaded||e.button>1||!scale)return
  const kind=e.pointerType,id=e.pointerId
  ring.hidden=true
  if(kind==='pen'){finish(active?.kind==='touch');release()}
  try{board.setPointerCapture(id)}catch{return}
  fingers.set(id,point(e))
  if(fingers.size>1){finish(true);return}
  const [u,v]=point(e);if(readonly||u/scale+book.x<0||u/scale+book.x>W||v/scale+book.y<0||v/scale+book.y>AH)return; if(tool==="geo"||space||e.button===1||tool==='hand'||book.only&&kind!=='pen')return
  active={id:uid(),pointer:id,kind,tool,slot,width:tool==='pen'?3:tool==='marker'?24:diameter,lo:Infinity,hi:-Infinity,start:performance.now(),time:Date.now(),points:[]}
  hideRestore?.();straight.begin([e.clientX,e.clientY]);sample(e);preview(e);refresh()
 }
 board.onpointermove=e=>{
  if(!fingers.has(e.pointerId)){
   if(!fingers.size&&e.pointerType!=='touch')preview(e)
   return
  }
  const [x,y,d]=gesture();fingers.set(e.pointerId,point(e))
  if(active){
   if(active.pointer!==e.pointerId)return
   const samples=e.getCoalescedEvents?.()
   for(const t of samples?.length?samples:[e]){sample(t);straight.move([t.clientX,t.clientY])}
   preview(e)
   refresh()
  }else{
   const [a,b,r]=gesture(),z=clamp(book.z*r/d,.05,4),next=scale*z/book.z
   move(book.x+x/scale-a/next,book.y+y/scale-b/next,z)
  }
 }
 board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
  if(!fingers.delete(e.pointerId))return
  if(active?.pointer===e.pointerId){if(e.type==='pointerup')up(e);else finish(active.kind==='touch')}
 }
 board.onwheel=e=>{
  e.preventDefault();if(active)return
  const [x,y]=point(e),z=clamp(book.z*Math.exp(-e.deltaY*.002),.05,4),f=(1-book.z/z)/scale
  if(e.ctrlKey)move(book.x+x*f,book.y+y*f,z)
  else move(book.x+e.deltaX/scale,book.y+e.deltaY*(e.deltaMode?20:1)/scale)
 }
}

const px=8,margin=12*px,factor=186*px/W,H=253*px
// All cuts are integer device rows in a single document raster.
function paginate(map,p,bands=[]){
 for(const i of [...map.keys()].sort((a,b)=>a-b)){
  const a=i*block,b=a+block,items=map.get(i)
  if(b<=0)continue
  if(items.length){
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
  if(merged.some(([l,r])=>l<cut&&r>y))pages.push([y,cut]);y=cut
 }
 pages.visible=merged;return pages
}
async function pageImage(snapshot,i,number,total){
 const {map,p,links,grid,pages}=snapshot,[a,b]=pages[i]
 const c=document.createElement('canvas'),g=c.getContext('2d'),w=c.width=210*px,h=c.height=297*px
 g.save();g.translate(margin,margin+10*px);g.beginPath();g.rect(0,0,W*factor,b-a);g.clip()
 g.translate(0,-a);g.scale(factor,factor)
 const slice=snapshot.index?.[i],geo=slice?.ids.length
 if(snapshot.theme&&snapshot.theme!==zxTheme.id)throw Error('主题已变化，请重试')
 let mask
 if(geo){
  mask=document.createElement('canvas');mask.width=w;mask.height=h
  const m=mask.getContext('2d');m.translate(margin,margin+10*px);m.beginPath();m.rect(0,0,W*factor,b-a);m.clip()
  m.translate(0,-a);m.scale(factor,factor)
  for(const s of range(map,a/factor,b/factor))ink(m,s,p)
 }else for(const s of range(map,a/factor,b/factor))ink(g,s,p)
 g.restore()
 g.save();g.translate(margin,margin+10*px);g.scale(factor,factor);paper(g,p,0,0,W,H/factor,true);g.restore()
 paper(g,p,0,0,w,h,false)
 g.fillStyle=p.text||p.pen[3];g.font='bold 32px sans-serif'
 const refs=links.filter(l=>l.y*factor>=a&&l.y*factor<b)
 if(!refs.length){const prior=links.filter(l=>l.y*factor<a).sort((a,b)=>b.y-a.y)[0];if(prior)refs.push(prior)}
 g.fillText(document.title+' · 课堂笔记',margin,margin+34,w-2*margin)
 g.font='26px sans-serif'
 g.fillText(refs.map(l=>'第 '+l.number+' 页 '+l.branch).join(' / '),margin,h-margin-4,w-2*margin-230)
 g.textAlign='right';g.fillText(number+' / '+total,w-margin,h-margin-4)
 if(geo){
  const y=margin+10*px
  return zxGeoOutput.page(c,mask,slice,G.transform([margin,y-a],[factor,factor]),[margin,y,margin+W*factor,y+b-a],true,undefined,p.theme)
 }
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.94));c.width=0
 if(!blob)throw Error('内存不足，请重试')
 return {w,h,blob,a4:true}
}
const urls=[]
function clearLinks(){for(const el of root.querySelectorAll('section>nav,section>fieldset,#sheet'))el.inert=false;get('#results').replaceChildren();while(urls.length)URL.revokeObjectURL(urls.pop())}
function download(blob,name,host){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);urls.push(a.href)
 a.textContent=name;a.download=name;host.append(a);a.click()
}

const M=W/12,AH=W*267/180,PW=W+2*M,PH=AH+2*M
let legacy,group,page,readonly=false,fit='width',paperCanvas
const printInk={page:'#ffffff',grid:'#dce2e7',text:'#334155',marker:'rgba(241,180,35,.52)',pen:['#b45106','#057158','#b52948','#172c44','#184daa']}
const empty=()=>({id:uid(),strokes:[],layer:G.layer('notebook',null)})
const visibility=new WeakMap()
function effective(q){
 if(!q)return false
 const last=visibility.get(q),end=q.strokes.at(-1)
 if(last&&last.end===end&&last.layer===q.layer&&last.n===q.strokes.length)return last.yes
 // A final visible pen segment cannot have been erased. Ambiguous marks use the alpha mask.
 const obvious=end&&end.tool!=='erase'&&end.width>=1&&end.points.some(([x,y],i,a)=>
  x>=1&&x<W-1&&y>=1&&y<AH-1&&(a.length===1||i>0&&Math.hypot(x-a[i-1][0],y-a[i-1][1])>=1))
 const yes=obvious||hasVisible(q)
 visibility.set(q,{end,n:q.strokes.length,layer:q.layer,yes});return yes
}
function hasVisible(q){
 if(!q)return false
 if(q.layer.fig.length&&zxGeoPDF.plan(q.layer,{zoom:1,clip:[0,0,W,AH]}).pages([[0,AH]])[0].ids.length)return true
 if(!q.strokes.some(s=>s.tool!=='erase'))return false
 const c=document.createElement('canvas');c.width=1440;c.height=2136
 const g=c.getContext('2d',{willReadFrequently:true});g.scale(1440/W,1440/W)
 for(const s of q.strokes)ink(g,s,printInk)
 const yes=new Uint32Array(g.getImageData(0,0,c.width,c.height).data.buffer).some(v=>v)
 c.width=0;return yes
}
function ordered(b){
 const catalog=atlas.presets(),out=[]
 for(const f of b.folios||[]){
 const i=catalog.findIndex(a=>a.page===f.src.page&&a.branch===f.src.branch)
 f.pages.forEach((q,j)=>{if(effective(q))out.push({q,src:{...f.src,number:catalog[i]?.number||f.src.number},i:i<0?Infinity:i,j,n:f.pages.length})})
 }
 return out.sort((a,b)=>a.i-b.i||a.j-b.j)
}
function stashPage(){if(page&&!readonly){page.layer=layer;page.strokes=strokes}}
function selectPage(i,old=false){
 reset();geoUI?.destroy();geoUI=null;hideRestore?.();past.length=future.length=0
 if(tool==='geo')tool='pen'
 readonly=old;group.at=clamp(i,0,group.pages.length-1)
 page=old?legacy:group.pages[group.at];layer=page.layer;strokes=page.strokes;rebuild()
 fit='width';book.x=0;book.y=-1000;book.z=1;links();sync();paint();save()
}
function associate(){
 legacy??={layer,strokes}
 const all=book.folios??=[]
 group=all.find(f=>f.src.page===source.page&&f.src.branch===source.branch)
 if(!group){group={src:source,at:0,pages:[empty()]};all.push(group)}
 selectPage(group.at)
}
function links(){
 if(!group)return
 const i=group.at,n=group.pages.length
 get('#counter').textContent=readonly?'旧长卷 · 只读':'第 '+source.number+' 题 · '+source.branch+'　'+(i+1)+' / '+n
 get('#prev').disabled=readonly||!i
 get('#next').disabled=readonly||i===n-1&&!effective(page)
 get('#next').textContent=i===n-1?'＋ 加页':'下一页'
 get('#remove').disabled=readonly||effective(page)||n===1
 get('#old').hidden=!legacy.strokes.length&&!legacy.layer.fig.length
 get('#old').textContent=readonly?'回本题':'旧长卷'
 get('#whole').disabled=readonly;for(const el of root.querySelectorAll('[data-tool]:not([data-tool=hand]),[data-size]'))el.disabled=readonly
}
function layout(x,y,z){
 const w=board.clientWidth,h=board.clientHeight
 if(!w||!h)return
 const width=(w-32)/PW,full=Math.min(width,(h-32)/PH)
 scale=readonly?w/W*z:fit==='width'?width:fit==='full'?full:clamp(w/W*z,full,width*4)
 const axis=(v,len,size)=>len>=size+2*M?(size-len)/2:clamp(v,-M-16/scale,size+M-len+16/scale)
 book.z=scale*W/w
 book.x=readonly?clamp(x,0,W-w/scale):axis(x,w/scale,W)
 book.y=readonly?Math.max(0,y):axis(y,h/scale,AH)
}
function mixedInk(theme){
 const p=zxPalette.themes[theme],dark=theme==='dark'
 return {...p,theme,grid:dark?'#283949':theme==='paper'?'#d9d1c1':'#cadbea',
  text:dark?'#c4d5e7':theme==='paper'?'#725438':'#355473',
  marker:dark?'rgba(255,193,55,.47)':'rgba(216,135,0,.45)',
  pen:dark?p.pen:['#a64a04','#006758','#b42a43','#182c41','#194caf']}
}
function stationery(g,f,print){
 const dark=!print&&zxTheme.id==='dark',warm=!print&&zxTheme.id==='paper'
 g.save()
 g.fillStyle=print?print.page:dark?'#142637':warm?'#fff7e6':'#f5fbff'
 g.fillRect(-M,-M,PW,PH)
 g.strokeStyle=print?print.grid:dark?'#294052':warm?'#e4d9c5':'#d4e3ee'
 g.lineWidth=.84;g.beginPath()
 for(let i=0;i<=36;i++){const x=W*i/36;g.moveTo(x,0);g.lineTo(x,AH)}
 for(let i=0;i<=53;i++){const y=AH*i/53;g.moveTo(0,y);g.lineTo(W,y)}
 g.stroke();g.fillStyle=print?(print===printInk?'#475569':print.text):dark?'#b7cad9':warm?'#866442':'#476786'
 g.font='500 20px "Microsoft YaHei",sans-serif'
 g.fillText(({poly:'多面体',rev:'旋转体',sine:'正弦定理',cosine:'余弦定理',tri:'解三角形'})[course]+'   /   第 '+f.src.number+' 题   ·   '+f.src.title+'   /   '+f.src.branch,0,-30,W-170)
 g.textAlign='right';g.fillText('笔记   '+(f.j+1)+' / '+f.n,W,-30)
 g.restore()
}
function background(d){
 const {x,y}=book,t=d*scale
 paperCanvas.width=board.width;paperCanvas.height=board.height
 const g=paperCanvas.getContext('2d')
 g.fillStyle=zxTheme.id==='dark'?'#060e18':zxTheme.id==='paper'?'#cfc5b4':'#b8ccda'
 g.fillRect(0,0,board.width,board.height);g.scale(t,t);g.translate(-x,-y)
 if(readonly){g.clearRect(x,y,board.width/t,board.height/t);paper(g,zxTheme.p,x,y,board.width/t,board.height/t,true);return}
 g.shadowColor='#0006';g.shadowBlur=10*d;g.fillStyle='#8697a5';g.fillRect(-M-1,-M-1,PW+2,PH+2);g.shadowBlur=0
 stationery(g,{src:source,j:group.at,n:group.pages.length},false)
 const near=y+board.clientHeight/scale>=AH+M-1||active?.points.at(-1)?.[1]>=AH*.9||strokes.at(-1)?.hi>=AH*.9
 get('#next').classList.toggle('hint',!!near);get('#next').title=near?'已到页尾，点击翻页或加页':''
}
async function imageA4(f,p=mixedInk(zxTheme.id)){
 if(p.theme!==zxTheme.id)throw Error('主题已变化，请重新导出')
 const c=document.createElement('canvas'),mask=document.createElement('canvas'),w=c.width=mask.width=1680,h=c.height=mask.height=2376
 const g=c.getContext('2d'),m=mask.getContext('2d'),k=1440/W
 g.fillStyle=p.page;g.fillRect(0,0,w,h)
 g.save();g.translate(120,120);g.scale(k,k);stationery(g,f,p);g.restore()
 m.translate(120,120);m.scale(k,k);m.beginPath();m.rect(0,0,W,AH);m.clip()
 for(const s of f.q.strokes)ink(m,s,p)
 const slice=zxGeoPDF.plan(f.q.layer,{zoom:1,clip:[0,0,W,AH]}).pages([[0,AH]])[0]
 if(slice.ids.length)return zxGeoOutput.page(c,mask,slice,G.transform([120,120],[k,k]),[120,120,1560,2256],true,undefined,p.theme)
 g.drawImage(mask,0,0);mask.width=0
 const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.96));c.width=0
 return {w,h,blob,a4:true}
}
function combined(snap){
 const {book:b,layer:l,strokes:t}=snap||{book,...(legacy||{layer,strokes})}
 const map=new Map();for(const s of t)addIndex(s,map)
 const a=preparePages(map,mixedInk(zxTheme.id),{book:b,layer:l,strokes:t})
 a.grid=true;a.fixed=structuredClone(ordered(b));a.count=a.fixed.length+a.pages.length
 return a
}
const renderAt=(a,i)=>i<a.fixed.length?imageA4(a.fixed[i],a.p):pageImage(a,i-a.fixed.length,i+1,a.count)
function jobsFor(a,sheets,tail){
 const jobs=[],rest=new Set(a.fixed)
 for(const sheet of sheets){
 const title='第 '+sheet.number+' 页 · '+sheet.branch
 jobs.push({sheet,title})
 if(!tail)for(const f of rest)if(sheet.page===f.src.page&&sheet.branch===f.src.branch){
 if(sheet.preset)sheet.linkView??=f.src
 jobs.push({owner:sheet,f,title:title+' · 笔记 '+(f.j+1)});rest.delete(f)
 }
 }
 for(const f of rest)jobs.push({f,title:'笔记 · 第 '+f.src.number+' 题 · '+f.src.branch+' · '+(f.j+1)})
 a.pages.forEach((_,old)=>jobs.push({old,title:'附录 · 旧长卷 '+(old+1)}))
 return jobs
}
let previewId=0

let remeasure=false;function showPreview(selection){
 const attempt=previewId+1
 previewOrder(selection).catch(e=>{
  if(attempt!==previewId||!open())return
  const msg=get('#feedback')||get('#results')
  msg.textContent=e.message+' · 未生成讲义，请下载应急 JSON 或返回课堂重试'
 })
}
async function previewOrder(selection){
 const token=++previewId
 reset();await queue
 if(!open()||token!==previewId)return
 const host=get('#results')
 clearLinks()
 host.innerHTML=`<div id="preview" role="region" aria-label="讲义与笔记导出预览">
 <header><strong>导出预览</strong><button id="closePreview">返回书写</button></header>
 <fieldset id="previewControls">
 <select aria-label="导出范围" id="scope"><option value="all">全课 · 含所有预设分图</option><option value="compact">精简 · 有批注或关联内容</option></select><select aria-label="卷号" id="volume"></select><select aria-label="笔记位置" id="placement"><option value="linked">按题插入关联笔记</option><option value="tail">整本笔记放最后</option></select>
 <select aria-label="正文补印" id="detailMode"><option value="missing">仅补印前文 / 续文</option><option value="full">完整正文详页</option></select>
 </fieldset>
 <strong id="total"></strong><div id="sequence"></div>
 <div id="warnings"></div><div id="feedback" role="status">正在核验课堂快照…</div><div id="files"></div>
 <footer><button id="raw">应急 JSON</button><button id="savePlan" disabled>下载本卷 PDF</button><button id="printPlan" disabled>打印本卷</button><button id="stopPlan" hidden>取消</button></footer></div>`
 const controls=get('#previewControls'),place=get('#placement'),mode=get('#detailMode'),info=get('#feedback')
 controls.disabled=true
 get('#closePreview').onclick=()=>{if(get('#cancel').hidden){previewId++;clearLinks();refresh()}}
 get('#raw').onclick=()=>zxDraft.backup()
 get('#stopPlan').onclick=()=>get('#cancel').click()
 for(const el of root.querySelectorAll('section>nav,section>fieldset,#sheet'))el.inert=true
 get('#closePreview').focus()
 if(zxDraft.problem)throw Error('课堂草稿异常，暂停合成')
 await zxDraft.assertHead()
 const map=new Map();for(const s of strokes)addIndex(s,map)
 const snapshot=combined(),revision=rev
 const sections=[],messages=new Set(),extras=new Map()

 const scope=get('#scope'),volume=get('#volume'),catalog=atlas.presets()
 const marked=(selection||atlas.pages('course')).filter(a=>zxDraft.owns(a.base)&&atlas.visiblePage(a))
 const key=a=>a.base+'|'+a.branch,label=a=>'第 '+a.number+' 页 · '+(a.ordinal?'分图 '+a.ordinal+' · ':'')+a.branch
 const sheets=[],used=new Set()
 for(const p of catalog){
  const matches=marked.filter(a=>a.number===p.number&&a.branch===p.branch&&a.mode!=='black')
  const links=sections.filter(l=>!l.end&&l.number===p.number&&l.branch===p.branch&&l.page===p.page&&zxDraft.owns(l.base))
  if(!matches.length){
   sheets.push({...p,links:links.map(key)})
  }else{
   for(const [i,m] of matches.entries()){
    used.add(m)
    sheets.push({...m,ordinal:p.ordinal,links:i?[]:links.filter(l=>!matches.some(x=>key(x)===key(l))).map(key)})
   }
  }
  if(p.ordinal.split('/')[0]===p.ordinal.split('/')[1]){
   for(const m of marked.filter(x=>x.number===p.number&&!used.has(x))){
    used.add(m);sheets.push({...m})
   }
  }
 }
 if(used.size!==marked.length)throw Error('存在无法核对题号的批注，已保留原稿')
 const linked=jobsFor(snapshot,sheets,false),notes=linked.filter(j=>!j.sheet),tail=jobsFor(snapshot,sheets,true)
 if(!notes.length)messages.add('没有有效笔记，仅导出课件讲义')

 for(const a of sheets){
  if(token!==previewId||!open())return
  let plan
  try{
   if(a.preset&&!a.linkView&&!remeasure){
    const [missing,full]=a.counts
    plan={missing:missing.map(label=>({label})),full:full.map(label=>({label})),warnings:[]}
   }else{
    info.textContent='核对 '+label(a)
    plan=await atlas.extraPlan(a,false)
   }
  }catch(e){throw Error(label(a)+' · '+e.message)}
  extras.set(a,{full:plan.full.map(x=>x.label),missing:plan.missing.map(x=>x.label)})
  for(const msg of plan.warnings)messages.add('第 '+a.number+' 页 · '+msg)
 }
 if(token!==previewId||!open())return
 function update(){
  const jobs=[],seq=get('#sequence'),all=scope.value==='all',which=mode.value
  for(const j of place.value==='linked'?linked:tail){
   if(!j.sheet){jobs.push({...j,group:j.owner?.number??Infinity});continue}
   const a=j.sheet
   if(!all&&a.preset&&!notes.some(n=>n.owner===a))continue
   a.continued=false;const group=a.number,title=label(a),labels=extras.get(a)[which]
   jobs.push({sheet:a,title,group,labels,which})
   const counts=new Map()
   labels.forEach((kind,index)=>{
    counts.set(kind,(counts.get(kind)||0)+1)
    jobs.push({extra:index+1,sourceSheet:a,which,labels,group,title:title+' · '+kind+' '+counts.get(kind)})
   })
  }
  const volumes=[],cap=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium/.test(navigator.userAgent)?16:32
  for(let i=0;i<jobs.length;){
   let end=i+1
   while(end<jobs.length&&jobs[end].group===jobs[i].group)end++
   if(!volumes.length||volumes.at(-1).length+end-i>cap)volumes.push([])
   for(let j=i;j<end;j++){
    if(volumes.at(-1).length===cap){volumes.push([]);jobs[j].title+=' · 续卷';jobs[j].continued=true;if(jobs[j].sheet)jobs[j].sheet.continued=true}
    jobs[j].start=!volumes.at(-1).length
    jobs[j].volume=volumes.length;volumes.at(-1).push(jobs[j])
   }
   i=end
  }
  volume.replaceChildren()
  let offset=0
  volumes.forEach((v,i)=>{
   volume.add(new Option('第 '+(i+1)+' 卷 · '+(offset+1)+'–'+(offset+v.length)+' 页',i));offset+=v.length
  })
  get('#total').textContent=(all?'全课':'精简')+' · '+jobs.filter(j=>j.sheet).length+' 图 · '+jobs.length+' 页 / '+volumes.length+' 卷'
  seq.replaceChildren();get('#files').replaceChildren()
  jobs.forEach((j,i)=>{
   const row=document.createElement('div')
   if(j.start){
    const v=document.createElement('small');v.textContent='第 '+j.volume+' 卷';seq.append(v)
   }
   const number=document.createElement('b'),title=document.createElement('span'),kind=document.createElement('em')
   number.textContent=i+1;title.textContent=j.title
   kind.textContent=j.extra?'正文':j.sheet?j.sheet.preset?j.sheet.linkView?'关联图':'默认图':'已批注':j.f?'A4 笔记':'旧稿'
   row.append(number,title,kind);seq.append(row)
  })
  get('#warnings').textContent=[...messages].join('；')
  info.textContent=jobs.length?'选择卷号后下载或打印，可单独重试本卷':'没有可导出的内容'
  volume.onchange=()=>{seq.querySelectorAll('small')[volume.selectedIndex]?.scrollIntoView({block:'nearest'});info.textContent='已选 '+volume.selectedOptions[0].textContent}
  for(const print of [false,true]){
   const b=get(print?'#printPlan':'#savePlan')
   b.disabled=!jobs.length
   b.onclick=async()=>{
    const index=volume.selectedIndex,v=volumes[index]
    const plan={jobs:v,snapshot,revision,index,offset:jobs.indexOf(v[0]),total:jobs.length,count:volumes.length}

    if(!get('#cancel').hidden||controls.disabled)return
    if(rev!==revision||snapshot.theme!==zxTheme.id||active){info.textContent='内容已变化，请重新预览';return}
    controls.disabled=true
    const buttons=['#savePlan','#printPlan','#raw','#closePreview'].map(get)
    buttons.forEach(el=>el.disabled=true);get('#stopPlan').hidden=false
    try{await zxDraft.assertHead();if(open()&&token===previewId)await output(true,print,plan)}
    catch(e){info.textContent=e.message+' · 请下载应急 JSON'}
    finally{if(open()&&token===previewId){
     controls.disabled=false;buttons.forEach(el=>el.disabled=false);get('#stopPlan').hidden=true
    }}
   }
  }
 }
 controls.disabled=false;scope.onchange=place.onchange=mode.onchange=update;update()
}
async function output(mixed,print=false,plan){
 if(!get('#cancel').hidden||get('#actions').disabled)return
 reset()
 await queue
 const p=zxTheme.p,snapshot=plan?.snapshot||combined()
 const total=plan?.jobs.length??snapshot.count

 if(!total){status('没有可导出的笔迹');return}
 const box=plan?get('#files'):get('#results');if(!plan){previewId++;clearLinks()}
 const cancel=get('#cancel');cancel.hidden=false;cancel.onclick=()=>{cancel.hidden=true;if(plan)get('#feedback').textContent='已取消，重试从未完成卷开始';status('已取消，重试从未完成卷开始')}
 if(plan){
  get('#previewControls').disabled=true
  box.replaceChildren();while(urls.length)URL.revokeObjectURL(urls.pop())
  root.querySelectorAll('iframe').forEach(f=>f.remove())
 }get('#actions').disabled=true;get('nav').querySelectorAll('button:not(#cancel),select,input').forEach(el=>el.disabled=true);board.style.pointerEvents='none'
 try{
  let start=0,imgs=[],recipes=[]
  async function publish(){
   if(!imgs.length||cancel.hidden||!open())return
   if(print){
    const f=document.createElement('iframe');f.style.cssText='position:fixed;left:-200vw;width:210mm;height:297mm';root.append(f)
    const doc=f.contentDocument
    doc.head.innerHTML='<style>@page{size:A4;margin:0}body{margin:0}img{display:block;width:210mm;height:297mm;object-fit:contain;break-after:page}img:last-child{break-after:auto}@page slide{size:A4 landscape;margin:0}img.slide{page:slide;width:297mm;height:209.9mm}</style>'
    for(const img of imgs){
     const el=doc.createElement('img');if(!img.a4)el.className='slide';el.src=URL.createObjectURL(img.blob);urls.push(el.src);doc.body.append(el);await el.decode()
    }
    if(cancel.hidden||!open()){f.remove();throw Error('已取消')}
    f.contentWindow.onafterprint=()=>setTimeout(()=>f.remove(),100)
    f.contentWindow.print()
   }else {
    const pdf=await atlas.makeBookPDF(imgs)
    if(cancel.hidden||!open())return
    download(pdf,plan?document.title+'-第'+(plan.index+1)+'卷共'+plan.count+'卷.pdf':'课堂笔记-'+(start+1)+'至'+(start+imgs.length)+'.pdf',box)
   }
   start+=imgs.length;imgs=[];if(plan)plan.completed=start
  }
  async function add(pic){
   if(cancel.hidden||!open())throw Error('已取消')
   if(p!==zxTheme.p||plan&&rev!==plan.revision)throw Error('内容或主题已变化，请重新预览')
   if(!pic?.blob?.size)throw Error('图片生成失败')
   imgs.push(pic)
   if(!plan&&imgs.length===(/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium/.test(navigator.userAgent)?16:32))await publish()
  }
  for(let j=start;j<total;j++){
   if(cancel.hidden||!open())return
   if(p!==zxTheme.p)throw Error('主题已变化，请重试')
   if(plan){
    const job=plan.current=plan.jobs[j]
    get('#feedback').textContent='第 '+(plan.index+1)+' / '+plan.count+' 卷 · 第 '+(plan.offset+j+1)+' / '+plan.total+' 页 · '+job.title
    if(rev!==plan.revision)throw Error('内容已变化，请重新预览')
    if(job.sheet){
     const planNow=await atlas.extraPlan(job.sheet)
     recipes=planNow[job.which]
     if(JSON.stringify(recipes.map(r=>r.label))!==JSON.stringify(job.labels)){
      remeasure=true
      throw Error('正文排版变化，请返回书写并重新预览以实测分页')
     }
     if(cancel.hidden)return
     await add(await atlas.sheet(job.sheet,true,!print))
    }else if(job.extra){
     if(!recipes.length){
      recipes=(await atlas.extraPlan(job.sourceSheet))[job.which]
      if(JSON.stringify(recipes.map(r=>r.label))!==JSON.stringify(job.labels))throw Error('续卷补印版式冲突，请重新预览')
     }
     const r=recipes[job.extra-1];await add(await atlas.extraImage(job.continued?{...r,title:'续卷 · '+job.title}:r))}
    else await add(await (job.f?imageA4(job.f,snapshot.p):pageImage(snapshot,job.old,job.old+1,snapshot.pages.length)))
   }else await add(await renderAt(snapshot,j))
  }
  if(plan)await zxDraft.assertHead()
  await publish()
  if(cancel.hidden||!open())return
  if(plan)plan.completed=0
  if(plan)get('#feedback').textContent='第 '+(plan.index+1)+' 卷已合成 '+start+' 页 · 共 '+plan.count+' 卷';status('共 '+start+' 页 · '+Math.ceil(start/(/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium/.test(navigator.userAgent)?16:32))+' 卷')
 }catch(e){if(plan)get('#feedback').textContent=(plan.current?.title||'')+' · '+e.message+' · 可重试本卷或下载应急 JSON';status(e.message+(plan?" · 可重试未完成卷或退回完整导出":""));console.warn(e)}
 finally{if(get('#previewControls'))get('#previewControls').disabled=false;cancel.hidden=true;get('nav').querySelectorAll('button,select,input').forEach(el=>el.disabled=false);links();get('#actions').disabled=false;board.style.pointerEvents='';refresh()}
}
function here(){
 const a=atlas.describe(),v=atlas.readView(),i=a.number-1
 const title=solid?window.__course.state.frame.lesson.title:tri?['唯一解','逐项判断','两解条件'][i]:rows[a.page-1][0]
 return {course,lessonId:solid?a.page:tri?['unique','judge','double'][i]:rows[a.page-1].lessonId,title,number:a.number,branch:a.branch,step:v.k??a.stage,view:v,version:1,route:course==='cosine'?mode:tri?useB:null}
}

function sync(){
 ring.hidden=true
 for(const el of root.querySelectorAll('[data-size]'))el.setAttribute('aria-pressed',+el.dataset.size===diameter)
 for(const el of root.querySelectorAll('[data-tool]'))el.setAttribute('aria-pressed',el.dataset.tool===tool&&(tool!=='pen'||+el.dataset.slot===slot))
 get('#only').setAttribute('aria-pressed',book.only)
 get('#grid').setAttribute('aria-pressed',book.grid)
 for(const el of root.querySelectorAll('[data-slot]'))el.style.color=zxTheme.p.pen[el.dataset.slot]
 refresh()
}
async function leave(){
 if(!loaded)return true
 if(open()){reset();clearTimeout(saveTimer);save()}
 const done=await Promise.race([queue.then(()=>true),new Promise(r=>setTimeout(()=>r(false),2500))])
 return done||confirm('笔记尚未保存，离开可能丢失。仍要离开吗？')
}
function close(){
 geoUI?.destroy();geoUI=null;hideRestore?.();if(tool==="geo")tool="pen"
 reset();clearTimeout(saveTimer);save()
 previewId++;clearLinks();panel.close();button.setAttribute('aria-pressed','false');button.focus()
}
async function enter(action){
 atlas.exitGeometry()
 if(!window.atlas?.describe())return
 await zxDraft.loaded
 if(zxDraft.incompatible||!zxDraft.ready)return alert('草稿只读，请用原离线包重开')
 source={...here(),page:atlas.describe().page,mode:atlas.describe().mode,base:atlas.layout().base}
 panel.showModal();button.setAttribute('aria-pressed','true')
 get('#actions').disabled=true
 try{
  await document.fonts.ready
  await atlas.pause()
 }catch(e){console.warn(e);status('课堂快照未就绪')}
 await load()
 if(!open())return
 get('#noteLine').checked=window.zxLineEnabled!==false
 get('#actions').disabled=false
 associate()
 if(action==='book')output(false);else if(action)showPreview(Array.isArray(action)?action:null)
}

const checksum=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))).join('-')
async function backup(book,strokes,geometry=layer){
 const data=JSON.stringify(S.backup({course,version:1,book,strokes},geometry))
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
 body dialog#zxNotebook::backdrop{background:var(--zx-page,#08101a)!important;opacity:1!important}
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
 :host,*{-webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important;-webkit-user-drag:none!important}
 :is(input,textarea,select,option,a[href],[contenteditable]:not([contenteditable=false]),[data-zx-copy],#results),:is(input,textarea,select,option,a[href],[contenteditable]:not([contenteditable=false]),[data-zx-copy],#results) *{-webkit-touch-callout:default!important;-webkit-user-select:text!important;user-select:text!important;-webkit-user-drag:auto!important}
 nav,fieldset{touch-action:pan-x;display:flex;align-items:center;gap:6px;margin:0;padding:6px 9px;border:none;min-width:0;overflow:auto;background:var(--zx-card,#101e2e)}
 fieldset{gap:3px;border-bottom:1px solid var(--zx-edge,#2d4152)}
 button,select,label{background:transparent;border:1px solid var(--zx-edge,#405568);color:inherit;min-height:44px;min-width:44px;justify-content:center;padding:0 11px;border-radius:9px;white-space:nowrap;font:inherit;cursor:pointer;flex:none;display:inline-flex;align-items:center}
 select{background:var(--zx-card,#101e2e);max-width:155px;flex:1;min-width:80px}
 button:hover,button[aria-pressed=true],#back{border-color:var(--zx-main,#75f4c8);background:var(--zx-grid,#183c41)}
 button:disabled{opacity:.42}
 #back{width:72px;height:44px;justify-content:center;padding:0;font-weight:bold;color:var(--zx-main,#75f4c8)}
 [data-slot]{font-size:22px;justify-content:center;padding:0;width:44px;height:44px;touch-action:manipulation}
 button:focus-visible,label:focus-within{outline:2px solid var(--zx-main,#75f4c8);outline-offset:1px}
 #actions{flex-wrap:wrap;flex:none}
 #actions [aria-pressed=true]{box-shadow:inset 0 -3px var(--zx-main,#75f4c8)}
 #noteLine{flex:none;width:18px;height:18px;margin:0 7px 0 0}
 #utilities{display:flex;gap:inherit;flex-wrap:wrap;justify-content:center}
 #erasers{display:flex;align-items:center;gap:2px;border-radius:9px;background:var(--zx-grid,#183141)}
 [data-size]{padding:0;flex-direction:column;width:44px;font-size:14px;line-height:1.2}
 [data-size] small{font-size:12px}
 #sheet{position:relative;overflow:hidden;min-height:0;flex:1}
 .zxGHold{
 position:absolute;z-index:6;width:28px;height:28px;box-sizing:border-box;pointer-events:none;
 border-radius:50%;border:3px solid var(--zx-main,#74ddcf);border-top-color:transparent;
 animation:zxGWait .4s linear forwards
}
@keyframes zxGWait{
 from{transform:translate(-50%,-50%) rotate(0);opacity:.28}
 to{transform:translate(-50%,-50%) rotate(360deg);opacity:1}
}
.zxGUi,.zxGRestore{
 position:absolute;z-index:5;color:var(--zx-text,#eef8ff);font:550 14px/1.25 system-ui,sans-serif;
 --zg-card:var(--zx-card,#152937);--zg-accent:var(--zx-main,#74ddcf);
 --zg-edge:var(--zx-edge,#476374);user-select:none;-webkit-user-select:none
}
.zxGUi{inset:0;pointer-events:none;container-type:size;overflow:hidden}
.zxGUi *,.zxGRestore,.zxGRestore *{box-sizing:border-box}
.zxGUi [hidden]{display:none!important}
.zxGUi .zgPad,.zxGUi .zgDots{position:absolute;inset:0;touch-action:none}
.zxGUi .zgPad{pointer-events:auto;cursor:move}
.zxGUi .zgDots{pointer-events:none}
.zxGUi :is(.zgGold,.zgPoint){
 display:grid;place-items:center;position:absolute;transform:translate(-50%,-50%);
 border-radius:50%;border:2px solid #197c98;background:white;width:16px;height:16px
}
.zxGUi .zgGold{width:32px;height:32px;border:1px solid #ae6200;background:#ffbe58;color:#512e00;font-size:19px}
.zxGUi :is(.zgBar,.zgPalette),.zxGRestore{
 position:absolute;left:50%;transform:translateX(-50%);padding:5px;
 border:1px solid var(--zg-edge);background:var(--zg-card);box-shadow:0 3px 16px #07172635;
 border-radius:15px;pointer-events:auto;overscroll-behavior:contain
}
.zxGUi .zgBar{bottom:4px;max-height:48%;width:max-content;max-width:calc(100% - 6px);overflow:auto}
.zxGUi :is(.zgProps,.zgSides,label),.zxGRestore{
 display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap
}
.zxGUi .zgProps{flex-wrap:wrap;gap:3px}
.zxGUi :is(label,strong){padding:0 5px}
.zxGUi label{min-height:44px}
.zxGUi input{margin:0;accent-color:var(--zg-accent);min-width:0}
.zxGUi input[type=range]{width:92px;touch-action:none;height:36px}
.zxGUi input[type=checkbox]{width:18px;height:18px}
.zxGUi button,.zxGRestore button{
 display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;
 width:auto;height:auto;min-width:44px;min-height:44px;padding:0 9px;margin:0;
 color:inherit;font:inherit;background:transparent;border:0;border-radius:10px;box-shadow:none
}
.zxGUi button:hover{background:color-mix(in srgb,currentColor 11%,transparent)}
.zxGUi button:disabled{opacity:.45;cursor:default}
.zxGUi button:is([aria-pressed=true],[data-cmd=done],[data-cmd=pick]),.zxGUi .zgSides button,.zxGRestore button{
 color:var(--zg-card);background:var(--zg-accent)
}
.zxGUi .zgSides button{font:26px Arial}
.zxGUi output{min-width:24px;text-align:center;font-size:18px}
.zxGUi button[data-cmd=del]{color:var(--zx-red,#ff8585)}
.zxGUi .zgPalette{top:4px;max-height:calc(100% - 8px);width:min(646px,98%);padding:10px;overflow:auto}
.zxGUi .zgTitle{margin:8px 4px 3px;color:var(--zg-accent)}
.zxGUi .zgGrid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:2px}
.zxGUi .zgGrid button{flex-direction:column;padding:0;gap:3px;font-size:13px;min-height:63px}
.zxGUi .zgGrid svg{display:block;position:static;width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.zxGUi [data-cmd=pick]{width:100%}
.zxGUi [data-cmd=exit]{margin:0 auto 4px}
main .zxGUi .zgPalette{top:50px;max-height:calc(100% - 56px)}
.zxGRestore{bottom:var(--zg-restore-bottom,112px);gap:10px;z-index:98;padding-left:14px}
@container (max-width:610px){
 .zxGUi .zgGrid{grid-template-columns:repeat(5,minmax(0,1fr))}
 .zxGUi .zgGrid button{font-size:12px;min-height:54px}
 .zxGUi .zgGrid svg{width:26px;height:26px}
 .zxGUi button{padding:0 4px}
 .zxGUi .zgPalette{padding:6px}
 .zxGUi .zgTitle{margin:4px}
 .zxGUi .zgProps strong{display:none}
 .zxGUi input[type=range]{width:68px}
}
@container (max-width:400px){
 .zxGUi .zgPalette{max-height:calc(100% - 8px)}
 .zxGUi .zgGrid{grid-template-columns:repeat(auto-fit,minmax(min(60px,100%),1fr))}
 .zxGUi :is(.zgProps){font-size:13px}
}
@container (max-height:450px){
 .zxGUi :is(.zgProps){flex-wrap:wrap;justify-content:center;overflow:auto}
 .zxGUi .zgProps strong{display:none}
 .zxGUi .zgPalette{max-height:calc(100% - 8px)}
 .zxGUi input[type=range]{width:60px}
}

/* The host reserves the side rails. Leave the top corner action accessible. */
.zxGUi.zgSplit .zgPalette{top:50px;max-height:calc(100% - 54px);touch-action:pan-y}
.zxGUi.zgSplit .zgBar.zgTop{top:50px;bottom:auto}
.zxGUi.zgSplit .zgBar{scrollbar-width:thin;scrollbar-gutter:stable}
.zxGUi.zgSplit .zgPart{
 position:absolute;top:5px;left:50%;transform:translateX(-50%);pointer-events:none;
 border-radius:12px;background:var(--zg-card);color:var(--zg-accent);padding:7px 10px;
 max-width:calc(100% - 8px);white-space:nowrap;font-size:13px
}
html[data-geo-edit]:has(.zgSplit .zgPad:not([hidden])) :is(.zxFloat,.zxGraph,.zxValues){
 visibility:hidden!important;pointer-events:none!important
}
@container (max-height:260px){
 .zxGUi.zgSplit .zgBar{max-height:36%}
}

 @media(max-height:480px){#actions,#utilities{flex-wrap:nowrap;justify-content:flex-start}#utilities{flex:none}nav{flex:none}}
 #sheet canvas{position:relative;z-index:1;display:block;height:100%}
 #ring{position:absolute;top:0;left:0;border-radius:50%;border:1px solid #152433;box-shadow:inset 0 0 0 1px white;pointer-events:none}
 @media print{#ring,nav,fieldset,#results{display:none!important}}
 @media(max-width:900px){#actions{justify-content:center}#actions button{padding-inline:4px}}
 @media(max-height:480px){#actions{justify-content:flex-start}}
 #printOptions{justify-content:safe flex-end}
 @media(max-width:1060px){button,select,label{padding-inline:8px}#actions{padding-inline:6px}}
 @media(max-width:880px){
  nav,fieldset{gap:3px;padding-inline:5px;font-size:14px}
  button,select,label{padding-inline:6px}
  output{overflow:hidden;text-overflow:ellipsis;min-width:52px}
  #pos{font-size:12px}
 }
 nav,fieldset{padding-left:max(9px,var(--dl,0px));padding-right:max(9px,var(--dr,0px))}
 nav{padding-top:max(6px,var(--dt,0px))}
 output{margin-left:auto;color:var(--zx-main,#75f4c8);white-space:nowrap}
 canvas{width:100%;height:0;min-height:0;flex:1;touch-action:none;cursor:crosshair}
 #pos{font-size:13px;white-space:nowrap}
 a{color:var(--zx-main,#75f4c8);padding:5px 12px;display:inline-block}
 [hidden]{display:none!important}
 #preview{position:fixed;inset:0;z-index:9999;background:var(--zx-card,#101e2e);padding:clamp(10px,3vw,28px) max(10px,calc(50% - 400px));display:flex;flex-direction:column;gap:12px;overflow:auto}
 #preview header,#preview footer,#previewControls{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none;justify-content:space-between;padding:0}
 #preview select{flex:1 1 190px;max-width:100%;font-size:15px}
 #preview strong{color:var(--zx-main,#75f4c8);font-size:19px}
 #sequence{flex:1;min-height:70px;overflow:auto}
 #sequence small{display:block;padding:8px 0;color:var(--zx-main,#75f4c8)}
 #sequence b{font-size:14px;min-width:24px}
 #sequence em{margin-left:auto;white-space:nowrap;font-style:normal;font-size:13px;padding:4px 8px;color:var(--zx-main,#75f4c8);background:var(--zx-grid,#183c41);border-radius:6px}
 #sequence div{display:flex;align-items:center;gap:8px;padding:10px 2px;border-bottom:1px solid var(--zx-edge,#405568)}
 #warnings,#files,#feedback{max-height:14vh;overflow:auto}
 #preview footer{justify-content:flex-end}
 #raw{margin-right:auto}
 #savePlan{background:var(--zx-main,#75f4c8);color:var(--zx-card,#101e2e);font-weight:bold}
 #results{max-height:18vh;overflow:auto;overflow-wrap:anywhere}
 #results:not(:empty){padding:8px 14px}
 #lines{position:absolute;inset:0;pointer-events:none;z-index:6}
 #lines button{position:absolute;left:0;width:100%;min-height:0;height:26px;transform:translateY(-50%);border:0;border-radius:0;color:var(--zx-main,#75f4c8);pointer-events:auto;touch-action:none;cursor:ns-resize;font-size:13px;justify-content:flex-start}
 #lines button:after{content:'';flex:1;border-top:2px dashed currentColor;margin-left:10px}
 #counter{white-space:nowrap;font-size:14px;color:var(--zx-main)} #next.hint{box-shadow:inset 0 0 0 2px var(--zx-main);color:var(--zx-main)} #grid{display:none} #sheet #paper{position:absolute;inset:0;z-index:auto;pointer-events:none} #ring{z-index:4} nav{flex-shrink:0} </style>
 <section><nav><button id="back">返回题目</button><button id="link">关联本页</button><button id="prev">上一页</button><strong id="counter"></strong><button id="next"></button><button id="width">适宽</button><button id="whole">整页</button><button id="remove">删空页</button><button id="order">导出预览</button><button id="old" hidden>旧长卷</button><button id="backup">下载备份</button><label>导入<input type="file" accept=".json" hidden></label><output role="status"></output><button hidden id="cancel">取消</button></nav>
 <fieldset id="actions">${['橙','绿','红','墨','蓝'].map((n,i)=>'<button data-tool="pen" aria-label="'+n+'笔" data-slot="'+i+'">●</button>').join('')}
 <button data-tool="marker">荧光</button><button id="noteGeometry" data-tool="geo">几何</button><span id="erasers" role="group" aria-label="橡皮直径（文档单位）"><button data-tool="erase">橡皮</button>${sizes.map((n,i)=>'<button data-size="'+n+'" aria-label="橡皮'+['小','中','大'][i]+'，直径 '+n+' 文档单位">'+['小','中','大'][i]+'<small>'+n+'</small></button>').join('')}</span><button data-tool="hand">拖动</button><span id="utilities"><label><input id="noteLine" type="checkbox" checked>按住拉直</label><button id="only">仅笔</button><button id="undo">撤销</button><button id="redo">重做</button><button id="grid">网格</button><button id="pdf">仅笔记 PDF</button><button id="mixed">讲义＋笔记 PDF</button><button id="morePrint" aria-expanded="false" aria-controls="printOptions" hidden>更多</button><button id="print">打印仅笔记</button><button id="printAll">打印讲义＋笔记</button><button id="pos" title="恢复原比例"></button></span></fieldset>
 <fieldset id="printOptions" hidden></fieldset>
 <div id="results"></div><div id="sheet"><div id="lines"></div><canvas tabindex="0" aria-label="纵向笔记书写区"></canvas><span id="ring" aria-hidden="true" hidden></span></div></section>`
 window.zxGuardInput(root)
 const options=get('#printOptions'),more=get('#morePrint'),media=matchMedia('(max-width:1270px)')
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
 ring=get('#ring');board=get('canvas');ctx=board.getContext('2d');paperCanvas=document.createElement('canvas');paperCanvas.id='paper';board.before(paperCanvas)
 new ResizeObserver(()=>{reset();refresh()}).observe(board)
 button.onclick=()=>enter()
 get('#noteLine').onchange=e=>zxLineToggle(e.target.checked)
 get('#back').onclick=close;panel.oncancel=e=>{e.preventDefault();if(get('#preview')){get(get('#cancel').hidden?'#closePreview':'#stopPlan').click();return}if(tool==='geo'){geoUI?.exit();return}if(!options.hidden){togglePrint(false);more.focus()}else if(get('#cancel').hidden) close();else get('#cancel').click()}
 get('#order').onclick=()=>showPreview()
 get('#link').onclick=()=>selectPage(group.at)
 get('#prev').onclick=()=>selectPage(group.at-1)
 get('#next').onclick=()=>{
 if(readonly)return
 if(group.at===group.pages.length-1){if(!effective(page))return;group.pages.push(empty())}
 selectPage(group.at+1)
 }
 get('#remove').onclick=()=>{
 if(readonly||effective(page))return
 group.pages.splice(group.at,1)
 if(!group.pages.length)group.pages.push(empty())
 selectPage(group.at)
 }
 get('#old').onclick=()=>selectPage(group.at,!readonly)
 get('#whole').onclick=()=>{fit='full';paint()}
 get('#width').onclick=get('#pos').onclick=()=>{fit='width';book.y=-1000;paint()}

 get('#undo').onclick=()=>step(false);get('#redo').onclick=()=>step(true)
 for(const el of root.querySelectorAll('[data-tool]'))el.onclick=()=>{
  if(el.dataset.tool==="geo"){geoUI?.toggle();return}
  finish(true);tool=el.getAttribute('aria-pressed')==='true'?'hand':el.dataset.tool
  slot=+(el.dataset.slot||0);geoUI?.refresh(tool==="hand"?"pen":tool);sync()
 }
 for(const el of root.querySelectorAll('[data-size]'))el.onclick=()=>{
  diameter=+el.dataset.size
  try{localStorage.setItem(sizeKey,String(diameter))}catch{}
  tool='erase';geoUI?.refresh(tool);sync()
 }
 for(const id of ['only','grid'])get('#'+id).onclick=()=>{book[id]=!book[id];sync();save()}
 get('#pdf').onclick=()=>output(false);get('#mixed').onclick=()=>showPreview();get('#print').onclick=()=>output(false,true);get('#printAll').onclick=()=>showPreview()
 get('#backup').onclick=()=>backup(book,legacy.strokes,legacy.layer)
 get('input').onchange=async e=>{
  try{
   if(!e.target.files[0]||e.target.files[0].size>16*1024*1024)throw Error()
   const file=JSON.parse(await e.target.files[0].text())
   if(await checksum(file.data)!==file.checksum)throw Error()
   const v=JSON.parse(file.data)
   const validStroke=s=>['pen','marker','erase'].includes(s.tool)&&Number.isInteger(s.slot)&&s.slot>=0&&s.slot<zxPalette.themes.dark.pen.length&&
    Number.isFinite(s.width)&&s.width>0&&s.width<=64&&Number.isFinite(s.lo)&&Number.isFinite(s.hi)&&s.lo>=-1e7&&s.hi>=s.lo&&s.hi<1e7&&
    Array.isArray(s.points)&&s.points.length&&s.points.every(a=>Array.isArray(a)&&a.length>=2&&a.length<=4&&Number.isFinite(a[0])&&Number.isFinite(a[1]))
   if(v.course!==course||![1,2].includes(v.version)||!Array.isArray(v.strokes)||!v.strokes.every(validStroke)||
      !Array.isArray(v.book?.links)||v.book.links.some(l=>typeof l.lessonId!=='string'||!Number.isFinite(l.y)||!l.view))throw Error()
   if(zxDraft.risk||!zxDraft.ready)throw Error()
   if(!confirm('将备份追加至本课笔记末尾，保留原有内容？'))return
   const incoming=S.restore(v,course),low=v.strokes.reduce((y,s)=>Math.min(y,s.lo),extent(incoming).top)
   const incomingPages=structuredClone(v.book.folios||[])
   for(const f of incomingPages){
    if(!atlas.presets().some(a=>a.page===f.src.page&&a.branch===f.src.branch)||!f.pages.length)throw Error()
    for(const q of f.pages){q.id=uid();if(!q.strokes.every(validStroke))throw Error();q.layer=G.decode(q.layer,'notebook')}
   }
   const offset=(legacy.strokes.length||legacy.layer.fig.length?Math.ceil(extent(legacy.layer,legacy.strokes.reduce((y,s)=>Math.max(y,s.hi),0)).end)+64-low:0)
   legacy.layer=S.append(legacy.layer,incoming,offset,uid)
   for(const s of v.strokes)legacy.strokes.push({...s,id:uid(),seq:(legacy.strokes.at(-1)?.seq||0)+1,lo:s.lo+offset,hi:s.hi+offset,points:s.points.map(([x,y,...rest])=>[x,y+offset,...rest])})
   for(const f of incomingPages){
    const dest=book.folios.find(t=>t.src.page===f.src.page&&t.src.branch===f.src.branch)
    if(!dest)book.folios.push(f)
    else{if(!effective(dest.pages.at(-1)))dest.pages.pop();dest.pages.push(...f.pages)}
   }
   selectPage(group.at);save(null,null,true)
  }catch{status('备份校验失败或课程不符')}finally{get('input').value=''}

 }
 input();zxTheme.listen(sync)
 zxDraft.mount(get('section'),true)
 window.addEventListener('zxstorage',()=>status(zxDraft.message||''))
 window.zxBook={reconnect,fromSnapshot(snap){
  const a=combined(snap);return Array.from({length:a.count},(_,i)=>()=>renderAt(a,i))

 },freeze:async()=>{if(open())reset();await load();return {book,...(legacy||{strokes,layer}),rev,savedRev,confirmed,session,savedWriter}},geometry:()=>G.decode(layer),commitGeometry,undo:()=>step(false),redo:()=>step(true),async drain(){
  clearTimeout(saveTimer);if(!loaded)await load();await queue
  if(zxDraft.risk)throw Error('笔记尚未保存，请先备份')
 },disconnect(){db?.close()},async previous(){
  // Never upgrade, replace or clear the original notebook.
  const old=await new Promise((resolve,reject)=>{
   const req=indexedDB.open(window.zxPrefix+'notebooks')
   req.onupgradeneeded=()=>req.transaction.abort()
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(Error('未发现旧笔记，或原库不可读'))
  })
  try{
   const tx=old.transaction(['meta','strokes']),meta=tx.objectStore('meta').get(course),all=tx.objectStore('strokes').getAll()
   await complete(tx)
   const value=meta.result
   if(value?.version!==1||!all.result.length)throw Error('旧笔记为空或格式不匹配')
   const map=new Map(),p=mixedInk(zxTheme.id)
   for(const s of all.result)addIndex(s,map)
   const snapshot={map,p,theme:p.theme,grid:true,links:value.links,pages:paginate(map,p)}
   if(!snapshot.pages.length)throw Error('没有可导出的旧笔记')
   return snapshot.pages.map((_,i)=>()=>pageImage(snapshot,i,i+1,snapshot.pages.length))
  }finally{old.close()}
 },async prepare(){
  await load();await queue
  if(zxDraft.problem)throw Error('请从顶栏导出应急副本')
  const a=combined();return Array.from({length:a.count},(_,i)=>()=>renderAt(a,i))

 },get open(){return open()},leave,preview:sheets=>enter(sheets),exports(dlg){
  for(const [key,title] of [['book','整本笔记'],['mixed','有迹讲义＋笔记']]){
   const b=document.createElement('button');b.textContent=title;b.onclick=()=>{dlg.close();enter(key)};dlg.append(b)
  }
 }}
}
for(const ev of ['keydown','keyup'])addEventListener(ev,e=>{
 if(!open())return
 if(e.key==='Escape'&&tool==='geo'){if(ev==='keydown')geoUI?.exit();e.preventDefault();e.stopImmediatePropagation();return}
 if(e.code==='Space'&&e.composedPath()[0]===board){space=ev==='keydown';e.preventDefault()}
 if(ev==='keydown'&&!e.defaultPrevented&&(e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();get(e.shiftKey||e.key==='y'?'#redo':'#undo').click()}
 e.stopImmediatePropagation()
},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&open()){finish();release();save()}})
for(const ev of ['blur','pagehide'])addEventListener(ev,()=>{if(open()){reset();save()}})
addEventListener('load',setup)
}
)("rev")
;(function installExam(sections){
 if(!document.getElementById('main')){
  document.addEventListener('DOMContentLoaded',()=>installExam(sections),{once:true})
  return
 }
 if(window.zxDraft?.renderOnly)return
 const main=document.getElementById('main'),content=document.getElementById('content')
 const layer=document.createElement('div'),screen=document.createElement('dialog')
 layer.id='revExam'
 screen.id='revScreen'
 screen.setAttribute('aria-label','四板块考情总览')
 main.append(layer)
 document.body.append(screen)
 let current=-1,expanded=false,anchor
 const title=i=>'第 '+(i+1)+' 节 · '+sections[i].name
 const bars=()=>`<div class="rxBars"><div class="rxLine"><strong>四板块分值占比（据所给资料）</strong><small>共用 0%—8% 刻度</small></div>
 ${sections.map(({page,ratio},i)=>`<button type="button" data-section="${i}">
 <span>${title(i)} <small>第 ${page} 页</small></span><b>${ratio}${i===3?'（最高）':''}</b>
 <i><em style="width:${parseFloat(ratio)*12.5}%"></em></i></button>`).join('')}
 <div class="rxScale">${[0,2,4,6,8].map(x=>'<span>'+x+'%</span>').join('')}</div></div>`
 function details(i){
  const {ratio,rows,forms}=sections[i]
  return `<div class="rxBody"><div class="rxIntro"><div class="rxNumber"><strong>${ratio}</strong><b>分值占比</b><small>据所给资料</small></div>
   <div class="rxForms">${forms.map(([k,v])=>`<p><b>${k}</b> ${v}</p>`).join('')}</div></div>
   <div class="rxList"><div class="rxLine"><strong>近三年考情与历年例题</strong><small>原稿第 ${i+1} 页</small></div>
   <div class="rxRow rxHead"><span>试卷类型</span><span>题目序号</span><span>所占分值</span></div>
   ${['2024—2026（近三年）','更早例题'].map((label,g)=>`<div class="rxGroup g${g}">${label}</div>`+
    rows.filter(([a])=>Number(+a.slice(0,4)<2024)===g).map(([a,b,c])=>`<div class="rxRow"><span>${a}</span><span>${b}</span><b>${c}</b></div>`).join('')).join('')}</div></div>`
 }
 function project(i){
  screen.innerHTML=`<div class="rxWrap"><header class="rxLine"><strong>几何体中的旋转体 · 四板块考情总览</strong><button data-close>× 关闭投屏 · 返回课堂</button></header>
   <div class="rxTabs">${sections.map(({page,ratio},j)=>`<button data-section="${j}" aria-pressed="${j===i}"><b>${ratio}</b>${title(j)}<small>第 ${page} 页 · 定义与计算</small></button>`).join('')}</div>
   ${details(i)}${bars()}<small>分值占比据所给资料，不代表命题概率或官方考纲。切换板块不改变课堂页。</small></div>`
  if(!screen.open)screen.showModal()
  screen.scrollTop=0
  screen.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 function position(){
  if(!anchor?.isConnected)return
  const rect=content.getBoundingClientRect(),a=anchor.getBoundingClientRect(),m=main.getBoundingClientRect()
  layer.hidden=!rect.width||!a.height
  if(layer.hidden)return
  const host=expanded&&innerWidth<=600?document.body:main
  if(layer.parentElement!==host)host.append(layer)
  let y=current<0?a.top:a.bottom+10
  if(current<0)y=Math.min(y,rect.bottom-145)
  else y=Math.min(y,rect.bottom-90)
  if(expanded)y=Math.max(rect.top,Math.min(y,rect.bottom-455))
  Object.assign(layer.style,{left:a.left-m.left+'px',width:a.width+'px',top:Math.max(y,rect.top)-m.top+'px',maxHeight:Math.max(0,rect.bottom-Math.max(y,rect.top)-6)+'px'})
 }
 function render(){
  layer.className=current<0?'rxMap':expanded?'rxPanel':'rxFold'
  layer.innerHTML=current<0?bars()+'<button data-project>查看四板块考情总览（投屏大字）　↗</button><small>占比据所给资料，不代表命题概率或官方考纲。</small>':
   expanded?`<header class="rxLine"><strong>本节考情速览 · ${sections[current].name}</strong><button data-project>↗ 投屏大字</button><button data-close>× 关闭</button></header>${details(current)}`:
   `<button data-open aria-expanded="false"><strong>本节考情 · ${sections[current].name}的定义与计算</strong> <b>${sections[current].ratio}（据所给资料）</b> <span>展开 ▾</span></button>`
  position()
  layer.scrollTop=0
 }
 window.addEventListener('resize',position)
 const resize=new ResizeObserver(position)
 content.addEventListener('scroll',position,{passive:true})
 window.zxExamPage=(n,review)=>{
  resize.disconnect()
  if(layer.parentElement!==main)main.append(layer)
  screen.close()
  expanded=false
  current=sections.findIndex(s=>s.page===n)
  anchor=review||n!==2&&current<0?null:content.querySelector(n===2?'.props':'.defbox')
  layer.hidden=true
  layer.replaceChildren()
  if(!anchor)return
  resize.observe(content)
  resize.observe(anchor)
  render()
 }
 function fold(){
  expanded=false
  render()
  layer.querySelector('button').focus({preventScroll:true})
 }
 layer.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-open')){expanded=true;render();layer.querySelector('[data-close]').focus({preventScroll:true})}
  else if(b.hasAttribute('data-close'))fold()
  else if(b.hasAttribute('data-project'))project(Math.max(0,current))
  else window.__course.go(sections[+b.dataset.section].page-1)
 }
 screen.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-close'))screen.close()
  else project(+b.dataset.section)
 }
 window.addEventListener('keydown',e=>{
  if(screen.open){
   e.stopImmediatePropagation()
   if(e.key==='Escape'){e.preventDefault();screen.close()}
   if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault()
    project((+screen.querySelector('[aria-pressed=true]').dataset.section+(e.key==='ArrowRight'?1:3))%4)
   }
  }else if(expanded&&e.key==='Escape'){e.stopImmediatePropagation();fold()}
 },true)
}
)([
  {
    "name": "圆柱",
    "page": 3,
    "ratio": "1.1%",
    "rows": [
      [
        "2026 山西大学附中高一下 5 月月考",
        "T13",
        "5 分"
      ],
      [
        "2026 太原五中高一下期中",
        "T4",
        "5 分"
      ],
      [
        "2025 太原五中高一下 5 月月考",
        "T15",
        "15 分"
      ],
      [
        "2025 全国Ⅱ卷",
        "T14",
        "5 分"
      ],
      [
        "2018 全国Ⅰ卷文（课件附题）",
        "T5",
        "5 分"
      ]
    ],
    "forms": [
      [
        "选择",
        "多为单选题，直接代入公式，常以轴截面正方形、圆柱容球、水平放置水面截面为背景"
      ],
      [
        "解答",
        "多为旋转体组合题的主体（圆柱挖/加圆锥），求所形成几何体的表面积与体积"
      ]
    ]
  },
  {
    "name": "圆锥",
    "page": 20,
    "ratio": "4.0%",
    "rows": [
      [
        "2026 山西大学附中高一下 5 月月考",
        "T15",
        "13 分"
      ],
      [
        "2026 太原五中高一下期中",
        "T10",
        "6 分"
      ],
      [
        "2025 太原五中高一下 5 月月考",
        "T6",
        "5 分"
      ],
      [
        "2024 新高考Ⅰ卷",
        "T5",
        "5 分"
      ],
      [
        "2023 新高考Ⅱ卷",
        "T9",
        "5 分"
      ]
    ],
    "forms": [
      [
        "选择",
        "多为单选题，考侧面展开扇形，蚂蚁爬行最短距离、等底等高"
      ],
      [
        "填空/解答",
        "常考圆锥内切球、母线与轴的夹角，或与圆柱组成组合体求表面积、体积"
      ]
    ]
  },
  {
    "name": "圆台",
    "page": 34,
    "ratio": "3.6%",
    "rows": [
      [
        "2026 山西大学附中高一下 5 月月考",
        "T10",
        "6 分"
      ],
      [
        "2025 山西大学附中高一下期中",
        "T7",
        "5 分"
      ],
      [
        "2024 太原五中高一下 5 月月考",
        "T7",
        "5 分"
      ],
      [
        "2024 全国甲卷理 / 文",
        "T14",
        "5 分"
      ],
      [
        "2016 山东卷理",
        "T17",
        "12 分"
      ]
    ],
    "forms": [
      [
        "选择",
        "几乎全为单选题，直接套公式"
      ],
      [
        "解答",
        "月考中多以旋转体组合题的一问出现；高考曾以圆台为载体考线面平行证明与二面角"
      ]
    ]
  },
  {
    "name": "球",
    "page": 49,
    "ratio": "6.7%",
    "rows": [
      [
        "2026 山西大学附中高一下 5 月月考",
        "T12",
        "5 分"
      ],
      [
        "2026 太原五中高一下期中",
        "T19(3)",
        "6 分"
      ],
      [
        "2025 太原五中高一下 5 月月考",
        "T11",
        "6 分"
      ],
      [
        "2023 新课标Ⅰ卷",
        "T12",
        "6 分"
      ],
      [
        "2021 新高考Ⅰ卷（北斗三号）",
        "T4",
        "5 分"
      ]
    ],
    "forms": [
      [
        "选择/填空",
        "多为单选、填空，直接套公式，高频出现外接球/内切球与“圆柱容球”模型"
      ],
      [
        "解答",
        "常作为多面体、旋转体综合题的最后一问，或与圆柱、圆锥并考三者表面积/体积比的多选题"
      ]
    ]
  }
]
)