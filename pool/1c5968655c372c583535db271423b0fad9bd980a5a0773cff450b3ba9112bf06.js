(() => {
 const [,base,id]=location.pathname.match(/^(.*\/)lesson\/([^/]+)\//)
 const prefix=window.zxPrefix='zx:'+base+':'+id+':'
 const notify=type=>parent.postMessage({type,id,dock:true},location.origin)

 const inkKey=prefix+'ink',readInk=()=>localStorage.getItem(inkKey)
 const encode=map=>JSON.stringify([...map],(k,v)=>k==='el'&&v instanceof Element?undefined:v)
 const conflict='批注已变化，请先导出未保存的内容，再重新打开本课。'
 const storageError='批注存储不可用，请检查权限和空间。'
 const ink=window.zxInk=new Map()
 let version,dirty=false,timer,blocked=false
 try{
  version=readInk()
  const entries=JSON.parse(version??'[]')
  if(!Array.isArray(entries))throw Error()
  for(const entry of entries){
   if(!Array.isArray(entry)||entry.length!==2||ink.has(entry[0])||
      !(typeof entry[0]==='string'||Number.isSafeInteger(entry[0])))throw Error()
   ink.set(...entry)
  }
 }catch{ink.clear();blocked=true;notify('storage')}

 // Normal writers share the lock while the lesson is open. Destructive edits
 // require sole access. Never queue a stale deletion behind another tab.
 const lockName='zx-ink/'+inkKey
 let release,holding,changing=false,locks
 try{locks=navigator.locks}catch{}
 let coordinated=!!locks?.request
 function share(){
  if(!coordinated)return
  holding=Promise.resolve().then(()=>locks.request(lockName,{mode:'shared'},()=>new Promise(resolve=>{
   release=resolve
   if(dirty)flush()
  }))).catch(()=>{coordinated=false;if(dirty)flush()})
 }
 share()
 function check(){
  if(blocked)throw Error(storageError)
  let current
  try{current=readInk()}catch{throw Error(storageError)}
  if(current!==version)throw Error(conflict)
 }
 function write(next){
  check()
  if(next===version)return
  const prior=version
  let wrote=false
  try{
   localStorage.setItem(inkKey,next);wrote=true
   if(readInk()!==next)throw Error()
   version=next
  }catch{
   if(wrote){
    try{
     const current=readInk()
     if(current===next){
      if(prior===null)localStorage.removeItem(inkKey)
      else localStorage.setItem(inkKey,prior)
     }
     if(readInk()!==prior)throw Error()
    }catch{
     blocked=true;notify('storage')
     throw Error('无法核实回滚，已停止写入。请保留页面并导出批注。')
    }
   }
   throw Error(storageError)
  }
 }
 function flush(){
  if(!dirty)return true
  if(changing||coordinated&&!release)return false
  try{write(encode(ink));dirty=false;return true}
  catch{notify('storage');return false}
 }
 window.zxSave=()=>{dirty=true;clearTimeout(timer);timer=setTimeout(flush,200)}
 window.zxFlush=flush
 addEventListener('pagehide',flush)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})

 // Both the preview and the commit enumerate actual lesson data. Numeric
 // sine keys must never become strings. No prefix scan or inferred page IDs.
 function catalog(){
  const modes=['引导','批注','黑板']
  if(id==='tri')return items.map(([title,,,steps],page)=>({page,title,keys:steps.map((_,k)=>[page+'-'+k,'第 '+(k+1)+' 步 · 三模式共用'])}))
  const pages=id==='poly'||id==='rev'?window.__course.LESSONS.map(l=>[l.id,l.nav]):
   (id==='sine'?order:rows.map((_,i)=>i+1)).map(page=>[page,rows[page-1][0]])
  return pages.map(([page,title])=>({page,title,keys:['guide','note','black'].map((mode,i)=>[
   id==='sine'?(i?mode+page:page):page+(id==='cosine'?'/':'-')+mode,modes[i]
  ])}))
 }
 const natural=n=>Number.isSafeInteger(n)&&n>=0
 const fields=(s,allowed)=>s&&typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).every(k=>allowed.includes(k))
 function stroke(s){
  if(s?.clear===true)return fields(s,['clear'])
  return fields(s,['p','w','h','erase','marker','id','c','diameter'])&&
   natural(s.w)&&s.w>0&&natural(s.h)&&s.h>0&&Number.isSafeInteger(s.id)&&
   typeof s.erase==='boolean'&&(!('marker' in s)||typeof s.marker==='boolean')&&
   typeof s.c==='string'&&/^#[0-9a-f]{6}$/i.test(s.c)&&Number.isFinite(s.diameter)&&s.diameter>0&&
   Array.isArray(s.p)&&s.p.length>0&&s.p.every(p=>Array.isArray(p)&&p.length===2&&
    p.every(Number.isFinite)&&p[0]>=0&&p[0]<=s.w&&p[1]>=0&&p[1]<=s.h)
 }
 function highlight(s){
  return fields(s,['text','i','start','end','group','fixed'])&&typeof s.text==='string'&&
   natural(s.i)&&natural(s.start)&&natural(s.end)&&s.start<s.end&&s.end<=s.text.length&&
   typeof s.group==='string'&&!!s.group&&(!('fixed' in s)||typeof s.fixed==='boolean')
 }
 function preview(page,all,triStillProtected){
  const targets=[],lines=[],skipped=[]
  let pens=0,marks=0,unlock=0
  for(const [index,item] of catalog().entries()){
   if(!all&&item.page!==page)continue
   const name=(index+1)+' · '+item.title
   let affected=false,remaining=false
   for(const [i,[key,mode]] of item.keys.entries()){
    let count=0,gold=0,hit=false
    for(const k of [key,'highlight:'+key]){
     if(!ink.has(k))continue
     const value=ink.get(k),text=k!==key
     if(!Array.isArray(value)||!value.length||!value.every(text?highlight:stroke)){
      skipped.push(name+' · '+mode+(text?' 高亮':' 笔迹'));remaining||=!!value?.length;continue
     }
     targets.push(k);hit=true
     if(text)gold=value.length
     else count=value.filter(s=>!s.clear).length
    }
    if(hit){
     lines.push(name+' · '+mode+'　旧笔 '+count+' / 高亮 '+gold)
     pens+=count;marks+=gold;affected=true
     if(id!=='tri'&&!remaining&&!ink.get('atlas2/'+item.page+'/'+['guide','note','black'][i])?.length)unlock++
    }
    if(id!=='tri')remaining=false
   }
   if(id==='tri'&&affected&&!remaining){
    if(!triStillProtected||triStillProtected(item.page,new Set(targets)))continue
    for(const mode of ['guide','note','black'])if(!ink.get('atlas2/'+item.page+'/'+mode)?.length)unlock++
   }
  }
  return {page,all,targets,lines,skipped,pens,marks,unlock,version}
 }
 let undo
 async function edit(plan,valid){
  if(!coordinated||!release||changing)throw Error('无法独占批注存储，暂不支持清除或撤销。')
  changing=true;clearTimeout(timer)
  try{
   release();release=null;await holding
   await locks.request(lockName,{ifAvailable:true},lock=>{
    if(!lock)throw Error('请关闭本课其他标签页或窗口，再重试。')
    if(!valid()||document.hidden)throw Error('页面已变化，请重新预览。')
    check()
    if(dirty){write(encode(ink));dirty=false}
    let next,history
    if(plan){
     const fresh=preview(plan.page,plan.all)
     if(plan.version!==version||!fresh.targets.length||JSON.stringify(fresh.targets)!==JSON.stringify(plan.targets))throw Error(conflict)
     const saved=new Map(JSON.parse(version??'[]'))
     if(encode(ink)!==encode(saved))throw Error(conflict)
     const keys=new Set(fresh.targets)
     history={order:[...ink.keys()],removed:new Map([...saved].filter(([k])=>keys.has(k)))}
     next=new Map(ink)
     for(const k of keys)next.delete(k)
    }else{
     if(!undo||[...undo.removed.keys()].some(k=>ink.has(k)))throw Error(conflict)
     next=new Map()
     for(const k of undo.order){
      if(undo.removed.has(k))next.set(k,undo.removed.get(k))
      else if(ink.has(k))next.set(k,ink.get(k))
     }
     for(const [k,v] of ink)next.set(k,v)
    }
    write(encode(next))
    // Keep existing Map and all live object references.
    if(plan)for(const k of history.removed.keys())ink.delete(k)
    else{ink.clear();for(const [k,v] of next)ink.set(k,v)}
    undo=history
   })
  }finally{changing=false;share()}
 }
 window.zxOldInk={preview,edit,canUndo:()=>!!undo,unavailable(){
  if(blocked)return '存储不可用或批注库结构异常，已停用清除与撤销。请保留页面并导出批注。'
  if(!coordinated)return '当前浏览器或打开方式不支持 Web Locks，无法安全协调多个窗口。清除和撤销已停用，原件保留。'
  return ''
 }}
 let failed=false
 addEventListener('error',e=>{
  if(e.message||['LINK','SCRIPT','IMG'].includes(e.target?.tagName)){failed=true;notify('error')}
 },true)
 addEventListener('load',()=>{
  let tries=0
  function check(){
   if(failed)return
   if(id==='poly'||id==='rev'){
    if(!window.__course?.desk){
     if(++tries<100)return setTimeout(check,80)
     return notify('error')
    }
   }
   if(!window.zxProjection){
    if(++tries<120)return setTimeout(check,80)
    return notify('error')
   }
   notify('ready')
  }
  check()
 })
})()
