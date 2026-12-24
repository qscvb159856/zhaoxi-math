const SHELL={"apple-touch-icon.png":"2e308672580e0136b326127847b8f15dffdd3b96019d276aae273cc7a1e77067","icon-192.png":"ce4e68f5515a8f76d77a4f4eecc746bd7ea1feb046b8c980d2ad23b99fbd7965","icon-512.png":"b9086966e2ae8e639cf7db05bc4828e257685514b268ca4443faef41f6e5021d","manifest.webmanifest":"c7381e05d162e63a42d2b97148d5c89210b0193310391d323476ee8352397dc4","index.html":"0a3451e8ee9a95594666f87712e6ed8970c5fb2f5ab58426920dc3b20c5c4988","catalog.json":"379ae66e3c54ae64d6bd75a4aa15f5471b7baf4f7ec71114b66ce9099434d4c1"}, BUILD="5199db513bd2f1a5"
const root=self.registration.scope, url=p=>new URL(p,root).href
const ns='zx:'+root, shellName=ns+'shell:'+BUILD, dataName=ns+'data'
const openData=()=>caches.open(dataName)
const keyOf=k=>url('pool/'+k)
async function digest(buffer){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
}
async function checked(path,expected){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),60000)
 try{
  const r=await fetch(url(path),{cache:'no-store',signal:ac.signal})
  if(!r.ok)throw Error('下载失败 '+r.status)
  const bytes=await r.arrayBuffer()
  if(await digest(bytes)!==expected)throw Error('文件校验失败')
  return new Response(bytes,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}})
 }finally{clearTimeout(timer)}
}
const essential=['index.html','catalog.json']
async function fill(paths){
 const cache=await caches.open(shellName)
 await Promise.all(paths.map(async p=>{
  if(await cache.match(url(p)))return
  for(let attempt=0;attempt<2;attempt++){
   try{return await cache.put(url(p),await checked(p,SHELL[p]))}
   catch(e){if(attempt||!essential.includes(p))throw e}
  }
 }))
}
// Icons should not block the first visit on slow networks.
self.addEventListener('install',e=>e.waitUntil(fill(essential)))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 for(const k of await caches.keys())if(k.startsWith(ns+'shell:')&&k!==shellName)await caches.delete(k)
})()))
const stateURL=url('installed.json')
let currentMap
async function state(cache){
 const r=await cache.match(stateURL)
 currentMap=r?await r.json():{}
 return {...currentMap}
}
const unique=c=>new Set(Object.values(c.files))
const objects=async cache=>new Set((await cache.keys()).filter(r=>r.url.startsWith(url('pool/'))).map(r=>r.url.split('/').pop()))
async function collect(cache,installed){
 const used=new Set(Object.values(installed).flatMap(c=>Object.values(c.files)))
 for(const k of await objects(cache))if(!used.has(k))await cache.delete(keyOf(k))
}
let directory
async function catalog(){
 if(directory)return directory
 const r=await (await caches.open(shellName)).match(url('catalog.json'))
 if(!r)throw Error('目录缺失，请联网刷新')
 directory=await r.json()
 return directory
}
async function snapshot(cache,installed){
 const stored=await objects(cache)
 const valid={},used=new Set()
 for(const [id,c] of Object.entries(installed)){
  const keys=[...unique(c)]
  if(keys.every(k=>stored.has(k)))valid[id]=c.version
  for(const k of keys)if(stored.has(k))used.add(k)
 }
 let bytes=0
 const sizes=Object.assign({},...Object.values(installed).map(c=>c.sizes))
 for(const k of used)bytes+=sizes[k]
 return {valid,bytes,stored:[...stored],installed:Object.keys(installed),build:BUILD}
}
// Only commit a complete map. Failed staging never replaces the installed map.
async function transact({op,id},port){
 const cache=await openData(),installed=await state(cache)
 if(op==='status')return snapshot(cache,installed)
 if(op==='remove')delete installed[id]
 else if(op==='save'){
  const {courses,sizes}=await catalog(),course=courses.find(c=>c.id===id)
  if(!course)throw Error('课件已变更，请刷新')
  const keys=[...unique(course)],total=keys.reduce((a,k)=>a+sizes[k],0)
  let done=0,error
  const pending=keys.slice()
  async function run(){
   while(!error&&pending.length){
    const k=pending.shift(),expected=k.split('.')[0]
    try{
     const hit=await cache.match(keyOf(k))
     if(!hit||await digest(await hit.arrayBuffer())!==expected){
      for(let attempt=0;attempt<3;attempt++){
       try{
        await cache.put(keyOf(k),await checked('pool/'+k,expected))
        break
       }catch(e){
        if(attempt===2||e.name==='QuotaExceededError')throw e
        await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)))
       }
      }
     }
     done+=sizes[k]
     port.postMessage({progress:done,total})
    }catch(e){error=e}
   }
  }
  const heartbeat=setInterval(()=>port.postMessage({progress:Math.max(1,done),total}),15000)
  try{await Promise.all(Array.from({length:5},run))}
  finally{clearInterval(heartbeat)}
  if(error){await collect(cache,installed);throw error}
  installed[id]={version:course.version,files:course.files,sizes:Object.fromEntries(keys.map(k=>[k,sizes[k]]))}
 }else throw Error('无效操作')
 try{await cache.put(stateURL,new Response(JSON.stringify(installed)))}
 catch(err){await collect(cache,await state(cache));throw err}
 currentMap=installed
 await collect(cache,installed)
 return snapshot(cache,installed)
}
let queue=Promise.resolve()
self.addEventListener('message',e=>{
 if(e.data.op==='activate'){e.waitUntil(self.skipWaiting());return}
 if(e.data.op==='status')e.waitUntil(Promise.allSettled(Object.keys(SHELL).filter(p=>!essential.includes(p)).map(p=>fill([p]))))
 const port=e.ports[0]
 queue=queue.then(()=>transact(e.data,port)).then(result=>port.postMessage({result})).catch(err=>port.postMessage({error:err.name==='QuotaExceededError'?'设备空间不足':err.message}))
 e.waitUntil(queue)
})
async function lesson(p){
 const [,id,v,...rest]=p.split('/'),cache=await openData()
 const course=(currentMap||await state(cache))[id]
 if(course?.version===v){
  const k=course.files[rest.join('/')]
  if(k){
   const r=await cache.match(keyOf(k))
   if(r)return r
  }
 }
 return new Response('课件缺失，请返回首页重新下载',{status:404,headers:{'Content-Type':'text/plain;charset=utf-8'}})
}
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
 const path=e.request.url.slice(root.length).split('?')[0]||'index.html'
 if(path.startsWith('lesson/'))e.respondWith(lesson(path))
 else if(Object.hasOwn(SHELL,path))e.respondWith(caches.open(shellName).then(async c=>{
  const stored=await c.match(url(path))
  if(stored)return stored
  const r=await checked(path,SHELL[path])
  await c.put(url(path),r.clone())
  return r
 }))
})
