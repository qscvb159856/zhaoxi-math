(() => {
 const [,base,id]=location.pathname.match(/^(.*\/)lesson\/([^/]+)\//)
 const prefix=window.zxPrefix='zx:'+base+':'+id+':'
 const notify=type=>parent.postMessage({type,id,dock:true},location.origin)

// Loaded in bridge before any course code. Legacy maps are immutable inputs.
const renderOnly=window.name==='zx-local-render'&&parent!==window
const schema=1,engine='b8d09dafb6716f7e29f2c81a53119c8f0ee7d62520ca330a2c1f87161b18c558',uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
// Only the reviewed v1 pilot uses this same event/scene schema.
const pilotEngine={
 "poly": "3ce4527e7149c31288a5ccce8e3867256ede9907eb75c7c0768208cd18d3e704",
 "rev": "54d74fe94bbb2aa517dbd6678a41adf8a60ff5bf4b297d9044bc2ea8469d1b59",
 "sine": "c2a781b7c2e6af8b96da7bcf07f85798e697715a7e26a2d7602a37db0dae1f88",
 "tri": "6e6652b9359b81d35b3e5c86ad8b59d11199d57f6fef5bea1d370c78da5fa792",
 "cosine": "d417b2f36c1db73dd13a0eb6c35c3743e55927942596500c7bc4b73d0cebcdc9"
}[id]
const compatible=value=>value===engine||value===pilotEngine
const ink=window.zxInk=new Map(),legacy=new Set(),dirty=new Map(),sizes=new Map()
const lastValues=new Map()
let lesson=uid(),db,revision=0,closing=false,ready=renderOnly,problem='',tail=Promise.resolve(),held=false
const option=new URLSearchParams(location.search).get('zxPilot')||'B'
const draft=window.zxDraft={schema,engine,compatible,course:id,renderOnly,legacy,option,
 get lesson(){return lesson},get ready(){return ready&&!closing&&!problem},get problem(){return problem},
 get revision(){return revision},get held(){return held},set held(v){held=v},
 async settled(){await tail;if(problem)throw Error(problem)},write,read,reset,backup,reserve,assertHead,retryCleanup}
function backup(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({lesson,engine,entries:[...ink]},(k,v)=>v instanceof Element?undefined:v)]));a.download=id+'-批注备份.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function fail(e){
 problem='批注未保存 · '+(e?.name==='QuotaExceededError'?'设备空间不足':e?.message||'存储不可用')+'。请保留窗口并备份。'
 notify('storage')
 const show=()=>{
  if(document.getElementById('draftWarning'))return
  const el=document.createElement('button');el.id='draftWarning';el.style.cssText='position:fixed;z-index:2147483647;left:6px;bottom:6px;background:#922;color:white;padding:10px'
  el.textContent=problem+' 下载备份'
  el.onclick=backup
  document.body.append(el)
 }
 if(document.body)show();else addEventListener('load',show)
}
const completed=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('其他窗口已提交，请重新打开'))})
async function read(store,key){
 const tx=db.transaction(store),r=tx.objectStore(store).get(key)
 await completed(tx);return r.result
}
function write(changes=[],image){
 if(renderOnly||!ready||closing||problem||draft.incompatible)return tail
 const rev=++revision
 tail=tail.then(async()=>{
  if(problem)return
  const tx=db.transaction(['meta','events','frames'],'readwrite',{durability:'strict'})
  const meta=tx.objectStore('meta'),check=meta.get('head')
  check.onsuccess=()=>{
   const h=check.result
   if((h?.rev||0)!==rev-1||h&&(h.lesson!==lesson||h.schema!==schema||h.active&&!compatible(h.engine))){tx.abort();return}
   if(changes.length)tx.objectStore('events').add(changes,[lesson,rev])
   if(image)tx.objectStore('frames').put(image.item,[lesson,image.token])
   meta.put({schema,lesson,rev,engine,active:true},'head')
  }
  await completed(tx)
 }).catch(fail)
 return tail
}
// A shared lock protects open notebooks, including pages which have not written
// yet. Destructive transitions require sole access and an exact head match.
const lockName='zx-classroom/'+prefix
let release,holding
async function share(){
 if(!navigator.locks?.request)return
 await new Promise((resolve,reject)=>{
  holding=navigator.locks.request(lockName,{mode:'shared'},()=>new Promise(end=>{release=end;resolve()}))
  holding.catch(reject)
 })
}
function sameHead(h){
 return h?.schema===schema&&h.active===true&&h.lesson===lesson&&compatible(h.engine)&&h.rev===revision
}
async function assertHead(){
 while(draft.resume){
  await draft.settled()
  const expected=revision,h=await read('meta','head')
  if(expected!==revision)continue
  if(!sameHead(h))throw Error('其他窗口已修改本堂，请重开核对')
  return
 }
}
async function reserve(){
 if(!draft.ready||draft.incompatible)throw Error('本堂只读，未提交笔记')
 // Reserve a head revision even for note-only edits. A stale classroom must
 // not clear a recently closed writer's notebook.
 draft.resume=true;write()
 await assertHead()
}
const validId=s=>typeof s==='string'&&/^[a-z0-9]+-[a-z0-9]+$/.test(s)
function removeBook(target){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.deleteDatabase(prefix+'notebooks/'+target)
  r.onsuccess=resolve
  r.onerror=()=>reject(r.error)
  r.onblocked=()=>reject(Error('旧笔记库仍打开'))
 })
}
async function retryCleanup(){
 const tx=db.transaction('meta'),keys=tx.objectStore('meta').getAllKeys()
 await completed(tx)
 let count=0
 for(const k of keys.result){
  if(typeof k!=='string'||!k.startsWith('purge/'))continue
  const proof=await read('meta',k),h=await read('meta','head')
  if(!proof)continue
  if(!validId(proof.target)||k!=='purge/'+proof.target||proof.prefix!==prefix||
    h?.schema!==schema||h.lesson===proof.target||!(h.rev>=proof.rev)){count++;continue}
  try{
   await removeBook(proof.target)
   const done=db.transaction('meta','readwrite')
   done.objectStore('meta').delete(k)
   await completed(done)
  }catch{count++}
 }
 draft.pending=count
 return count
}
async function reset(){
 if(!draft.ready||draft.incompatible||!draft.resume||!validId(lesson)||!release||window.zxBook?.open)
  throw Error('本堂不可清空。请检查版本、笔记窗口与浏览器独占锁支持')
 if(!confirm('已保存需要的所有分卷吗？清空只回收本堂批注、底图与笔记。')||
    !confirm('再次确认永久清空本堂并开始新课？旧版原件及其他课次保留。'))return
 // No await before closing the write gate. Drain only already accepted writes.
 flush();closing=true
 let switched=false
 try{
  await window.zxBook?.drain()
  await draft.settled()
  release();release=null;await holding
  await navigator.locks.request(lockName,{ifAvailable:true},async lock=>{
   if(!lock)throw Error('仍有其他窗口打开本课，未清空。请关闭后重试')
   const tx=db.transaction(['meta','events','frames'],'readwrite',{durability:'strict'})
   const meta=tx.objectStore('meta'),check=meta.get('head'),next=uid()
   check.onsuccess=()=>{
    if(!sameHead(check.result)||next===lesson){tx.abort();return}
    // Scalar second keys sort before the nested-array upper bound.
    const range=IDBKeyRange.bound([lesson],[lesson,[]],false,true)
    for(const name of ['events','frames'])tx.objectStore(name).delete(range)
    meta.put({prefix,target:lesson,rev:revision+1},'purge/'+lesson)
    meta.put({schema,lesson:next,rev:revision+1,engine,active:false},'head')
   }
   await completed(tx)
   switched=true
   window.zxBook?.disconnect()
   await retryCleanup().catch(()=>{draft.pending=1})
  })
  location.reload()
 }finally{
  if(!switched){
   if(!release)await share()
   closing=false
  }
 }
}
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function flush(append=false){
 if(!ready||problem||renderOnly||closing||!dirty.size)return !problem
 const changes=[]
 for(const [k,v] of dirty){
  if(typeof k!=='string'||! /^(atlas2|copies|selected|layout|views2|latest|scene|ssa3)\//.test(k))continue
  const add=append&&k.startsWith('atlas2/')&&v?.length>=(sizes.get(k)||0)
  const value=add?v.slice(sizes.get(k)||0):v
  if(k.startsWith('atlas2/'))sizes.set(k,v?.length||0)
  const json=JSON.stringify(value,(k,x)=>x instanceof Element?undefined:x)
  if(!k.startsWith('atlas2/')){
   if(lastValues.has(k)&&lastValues.get(k)===json)continue
   lastValues.set(k,json)
  }
  changes.push([k,value===undefined?'delete':add?'append':'set',json===undefined?null:JSON.parse(json)])
 }
 dirty.clear()
 if(changes.length&&(draft.resume||changes.some(([k])=>k.startsWith('atlas2/')))){draft.resume=true;write(changes)}
 // Idle navigation was never committed. First ink must persist the selected copy.
 else if(!draft.resume){lastValues.clear();sizes.clear()}
 return true
}
window.zxSave=()=>queueMicrotask(()=>flush())
window.zxFlush=flush
draft.loaded=(async()=>{
 if(renderOnly)return
 try{
  for(const [k,v] of JSON.parse(localStorage.getItem(prefix+'ink')||'[]')){
   if(ink.has(k))throw Error('旧记录重复')
   ink.set(k,v);legacy.add(k)
  }
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open(prefix+'draftB',1)
   req.onupgradeneeded=()=>{for(const s of ['meta','events','frames'])req.result.createObjectStore(s)}
   req.onerror=req.onblocked=()=>reject(req.error||Error('数据库被占用'))
   req.onsuccess=()=>resolve(req.result)
  })
  db.onversionchange=()=>{db.close();fail(Error('版本变化'))}
  await share()
  const h=await read('meta','head')
  if(h){
   if(h.schema!==schema||!validId(h.lesson)||!Number.isSafeInteger(h.rev))throw Error('草稿版本不支持')
   lesson=h.lesson;revision=h.rev;draft.resume=h.active
   const tx=db.transaction('events'),rows=tx.objectStore('events').getAll(IDBKeyRange.bound([lesson,0],[lesson,revision]))
   await completed(tx)
   for(const row of rows.result)for(const [k,op,v] of row){
    if(op==='delete')ink.delete(k)
    else if(op==='append'){const arr=ink.get(k)||[];arr.push(...v);ink.set(k,arr)}
    else ink.set(k,v)
    if(k.startsWith('atlas2/'))sizes.set(k,ink.get(k)?.length||0)
   }
   if(h.active&&!compatible(h.engine))draft.incompatible=true
  }
  ink.set=function(k,v){dirty.set(k,v);return Map.prototype.set.call(this,k,v)}
  ink.delete=function(k){dirty.set(k,undefined);return Map.prototype.delete.call(this,k)}
  await retryCleanup().catch(()=>{draft.pending=1})
  ready=true
 }catch(e){fail(e)}
})(); let failed=false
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
